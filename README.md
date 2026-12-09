# 网页高清框选截图

在 Chrome 打开网页，按 **Alt + Q**，拖动鼠标框选，松开就把选区保存为 **2 倍像素的 PNG**。比如，网页上 800 × 450 的选区会输出为 1600 × 900 的图片。网页文字和图标会以更高像素密度绘制，图片或视频里的文字清晰度取决于原素材。

## 安装

1. 下载 ZIP 并解压。
2. 在 Chrome 地址栏输入 `chrome://extensions/`，开启右上角的「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择解压后包含 `manifest.json` 的 `chrome-region-capture` 文件夹。
4. 看到「网页高清框选截图」的卡片后，就可以打开一个普通网页试用。

扩展可直接在 Chrome 里使用，无需安装 Playwright 或 Node.js。[Chrome 官方安装说明](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)

## 使用

- **开始框选**：在网页上按截图快捷键（默认 **Alt + Q**），也可以点击 Chrome 扩展菜单里的「网页高清框选截图」。
- **保存图片**：拖动鼠标选中区域，松开后 Chrome 会保存 PNG。打开下载目录，或按 **Ctrl + J** 查看下载记录。
- **取消截图**：按 **Esc**。
- **设置截图快捷键**：右键点击工具栏上的「网页高清框选截图」图标，选择「设置截图快捷键」。在打开的页面中找到本扩展，点击快捷键旁的铅笔图标，按下你想用的组合键。如果图标还没固定到工具栏，也可以直接在地址栏输入 `chrome://extensions/shortcuts`。

## 权限和隐私

扩展接到截图操作后，才会在当前标签页显示选框、调用 Chrome 的截图功能并保存图片。图片保存在本地，扩展没有上传服务。

高清截图使用 Chrome 的调试接口，所以安装时的权限提示范围较广，截图时也可能短暂显示调试提示。「管理下载」权限用于把 PNG 存到 Chrome 的下载位置。[Chrome 权限说明](https://developer.chrome.com/docs/extensions/reference/permissions-list)

## 更新与卸载

更新后，在 `chrome://extensions/` 找到扩展卡片，点击「重新加载」。如果把新版解压到新文件夹，可以从新文件夹加载。要停用或卸载，使用同一页面的开关或「移除」按钮。
