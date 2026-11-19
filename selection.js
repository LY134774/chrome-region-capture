(() => {
  const overlayId = "web-region-capture-overlay";
  if (document.getElementById(overlayId)) return;

  const overlay = document.createElement("div");
  overlay.id = overlayId;
  overlay.popover = "manual";
  overlay.tabIndex = -1;
  overlay.setAttribute("aria-label", "拖动选择截图范围，按 Esc 取消");
  overlay.style.cssText = [
    "all: initial !important",
    "position: fixed !important",
    "inset: 0 !important",
    "width: auto !important",
    "height: auto !important",
    "max-width: none !important",
    "max-height: none !important",
    "margin: 0 !important",
    "border: 0 !important",
    "padding: 0 !important",
    "overflow: hidden !important",
    "background: transparent !important",
    "cursor: crosshair !important",
    "touch-action: none !important",
    "user-select: none !important"
  ].join(";");

  const shadow = overlay.attachShadow({ mode: "closed" });
  const selection = document.createElement("div");
  selection.style.cssText =
    "position:absolute;pointer-events:none;box-sizing:border-box;" +
    "outline:1px solid white;box-shadow:0 0 0 200vmax rgba(0,0,0,.55)";
  shadow.append(selection);

  const hint = document.createElement("div");
  hint.textContent = "拖动选择截图范围 · Esc 取消";
  hint.style.cssText =
    "position:absolute;top:16px;left:50%;transform:translateX(-50%);" +
    "padding:8px 14px;border-radius:8px;background:#171717;color:white;" +
    "font:14px system-ui;white-space:nowrap;pointer-events:none";
  shadow.append(hint);

  const previousFocus = document.activeElement;
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let start;

  function close() {
    listeners.abort();
    overlay.remove();
    previousFocus?.focus({ preventScroll: true });
  }

  function rectangle(event) {
    const x = Math.min(innerWidth, Math.max(0, Math.round(event.clientX)));
    const y = Math.min(innerHeight, Math.max(0, Math.round(event.clientY)));
    return {
      x: Math.min(x, start.x),
      y: Math.min(y, start.y),
      width: Math.abs(x - start.x),
      height: Math.abs(y - start.y)
    };
  }

  overlay.addEventListener("pointerdown", event => {
    event.preventDefault();
    event.stopPropagation();
    if (event.button !== 0 || start) return;
    start = { x: Math.round(event.clientX), y: Math.round(event.clientY), id: event.pointerId };
    overlay.setPointerCapture(event.pointerId);
    hint.hidden = true;
  }, options);

  overlay.addEventListener("pointermove", event => {
    if (event.pointerId !== start?.id) return;
    const { x, y, width, height } = rectangle(event);
    Object.assign(selection.style, {
      left: x + "px", top: y + "px", width: width + "px", height: height + "px"
    });
  }, options);

  overlay.addEventListener("pointerup", event => {
    if (event.pointerId !== start?.id) return;
    event.preventDefault();
    event.stopPropagation();
    const region = rectangle(event);
    const viewport = { width: innerWidth, height: innerHeight };
    close();
    if (region.width < 2 || region.height < 2) return;
    chrome.runtime.sendMessage({ type: "capture-region", region, viewport }).catch(() => {});
  }, options);

  overlay.addEventListener("pointercancel", close, options);
  window.addEventListener("resize", close, options);
  overlay.addEventListener("wheel", event => event.preventDefault(), {
    ...options, passive: false
  });
  window.addEventListener("keydown", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === "Escape") close();
  }, options);

  document.documentElement.append(overlay);
  overlay.showPopover();
  overlay.focus({ preventScroll: true });
})();
