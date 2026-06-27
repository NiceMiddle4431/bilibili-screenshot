// 监听快捷键命令
chrome.commands.onCommand.addListener((command) => {
  if (command === "screenshot") {
    // 获取当前活动标签页
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      
      // 检查是否在B站页面
      if (tab.url && tab.url.includes('www.bilibili.com')) {
        // 向content script发送截图指令
        chrome.tabs.sendMessage(tab.id, { action: "takeScreenshot" });
      } else {
        // 不在B站页面时，使用chrome.tabs.sendMessage发送通知（不需要executeScript）
        chrome.tabs.sendMessage(tab.id, { 
          action: "showNotification", 
          message: "请在B站视频页面使用此功能" 
        }).catch(() => {
          // 如果页面没有content script，就静默失败
          console.log('当前页面不是B站页面');
        });
      }
    });
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "screenshotTaken") {
    console.log("截图已复制到剪贴板");
  }
  return true;
});