// 监听快捷键命令
chrome.commands.onCommand.addListener((command) => {
  if (command === "screenshot") {
    // 获取当前活动标签页
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      
      // 向content script发送截图指令
      chrome.tabs.sendMessage(tab.id, { action: "takeScreenshot" });
    });
  }
});

// 监听来自 content script 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "copyToClipboard") {
    // 在 background 中处理剪贴板操作
    copyImageToClipboard(request.imageData)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('background复制失败:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // 异步响应
  }
  
  if (request.action === "screenshotTaken") {
    console.log("截图已复制到剪贴板");
  }
  return true;
});

// 在 background 中复制图片到剪贴板
async function copyImageToClipboard(imageData) {
  try {
    // 将 base64 转换为 blob
    const response = await fetch(imageData);
    const blob = await response.blob();
    
    // 使用 Clipboard API
    await navigator.clipboard.write([
      new ClipboardItem({
        [blob.type]: blob
      })
    ]);
    
    console.log('✅ 截图已通过 background 复制到剪贴板');
  } catch (error) {
    console.error('background 复制失败:', error);
    throw error;
  }
}