const defaultTitle = "框选网页截图";
const capturePixelRatio = 2;
const capturing = new Set();
const shortcutMenuId = "configure-capture-shortcut";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: shortcutMenuId,
    title: "设置截图快捷键",
    contexts: ["action"]
  });
});

chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === shortcutMenuId) {
    return chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  }
});

async function showStatus(tabId, text, title, color) {
  await Promise.allSettled([
    chrome.action.setBadgeText({ tabId, text }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setTitle({ tabId, title })
  ]);
}

chrome.action.onClicked.addListener(async tab => {
  if (!tab.id || capturing.has(tab.id)) return;
  try {
    await showStatus(tab.id, "", defaultTitle, "#353535");
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["selection.js"]
    });
  } catch {
    await showStatus(tab.id, "!", "此标签页不允许框选截图", "#a62424");
  }
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "capture-region" && sender.frameId === 0 &&
      sender.tab?.id && sender.documentId) {
    void saveCapture(sender.tab.id, sender.documentId, message);
  }
});

async function saveCapture(tabId, documentId, { region, viewport }) {
  if (capturing.has(tabId)) return;
  capturing.add(tabId);
  const target = { tabId };
  let attached = false;
  let metricsChanged = false;

  try {
    await showStatus(tabId, "…", "正在保存截图", "#353535");
    const [current] = await chrome.scripting.executeScript({
      target: { tabId, documentIds: [documentId] },
      func: () => ({
        width: innerWidth,
        height: innerHeight,
        pageLeft: visualViewport?.pageLeft ?? scrollX,
        pageTop: visualViewport?.pageTop ?? scrollY
      })
    });
    if (current.result.width !== viewport.width || current.result.height !== viewport.height) {
      throw new Error("网页窗口大小已改变，请重新框选");
    }

    const zoom = await chrome.tabs.getZoom(tabId);
    const deviceScaleFactor = capturePixelRatio / zoom;
    await chrome.debugger.attach(target, "1.3");
    attached = true;
    await chrome.debugger.sendCommand(target, "Emulation.setDeviceMetricsOverride", {
      width: Math.round(viewport.width * zoom),
      height: Math.round(viewport.height * zoom),
      deviceScaleFactor,
      mobile: false
    });
    metricsChanged = true;

    // Large captures can tile the old frame if the compositor has not resized yet.
    await chrome.scripting.executeScript({
      target: { tabId, documentIds: [documentId] },
      func: () => new Promise(resolve => setTimeout(resolve, 500))
    });

    const { data } = await chrome.debugger.sendCommand(target, "Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: true,
      clip: {
        x: (current.result.pageLeft + region.x) * zoom,
        y: (current.result.pageTop + region.y) * zoom,
        width: Math.ceil(region.width * zoom),
        height: Math.ceil(region.height * zoom),
        scale: 1
      }
    });
    await chrome.debugger.sendCommand(target, "Emulation.clearDeviceMetricsOverride");
    metricsChanged = false;
    await chrome.debugger.detach(target);
    attached = false;

    const width = region.width * capturePixelRatio;
    const height = region.height * capturePixelRatio;
    const maxExtraPixels = zoom === 1 ? 0 : Math.ceil(deviceScaleFactor);
    const png = await trimZoomRounding(data, width, height, maxExtraPixels);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    await chrome.downloads.download({
      url: "data:image/png;base64," + png,
      filename: "网页截图-" + timestamp + ".png",
      conflictAction: "uniquify",
      saveAs: false
    });
    await showStatus(tabId, "✓", "截图已交给 Chrome 下载", "#087348");
  } catch (error) {
    await showStatus(tabId, "!", "截图失败：" + error.message, "#a62424");
  } finally {
    if (metricsChanged) {
      await chrome.debugger.sendCommand(target, "Emulation.clearDeviceMetricsOverride").catch(() => {});
    }
    if (attached) await chrome.debugger.detach(target).catch(() => {});
    capturing.delete(tabId);
  }
}

async function trimZoomRounding(data, width, height, maxExtraPixels) {
  const header = new DataView(Uint8Array.fromBase64(data.slice(0, 32)).buffer);
  const actualWidth = header.getUint32(16);
  const actualHeight = header.getUint32(20);
  if (actualWidth === width && actualHeight === height) return data;

  if (actualWidth < width || actualWidth > width + maxExtraPixels ||
      actualHeight < height || actualHeight > height + maxExtraPixels) {
    throw new Error("浏览器未生成 2 倍像素截图，请退出设备模拟后重试");
  }

  const blob = new Blob([Uint8Array.fromBase64(data)], { type: "image/png" });
  const bitmap = await createImageBitmap(blob, 0, 0, width, height);
  try {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    const png = await canvas.convertToBlob({ type: "image/png" });
    return new Uint8Array(await png.arrayBuffer()).toBase64();
  } finally {
    bitmap.close();
  }
}

