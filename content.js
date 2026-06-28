// 监听来自background的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "takeScreenshot") {
    takeScreenshot();
  } else if (request.action === "showNotification") {
    showNotification(request.message);
  }
  return true;
});

// ============ 检查是否在顶层窗口 ============
function isTopWindow() {
  return window === window.top;
}

// 截图功能
function takeScreenshot() {
  const video = document.querySelector('video');
  
  if (!video) {
    // 如果在顶层窗口且没找到视频，显示提示
    if (isTopWindow()) {
      showNotification('❌ 未找到视频，请确保视频正在播放');
    }
    // 如果在 iframe 中没找到，静默失败（可能这个 iframe 不包含视频）
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  // 在主窗口中
  if (isTopWindow()) {
    canvas.toBlob((blob) => {
      if (!blob) {
        showNotification('❌ 截图失败，请重试');
        return;
      }

      navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]).then(() => {
        showNotification('✅ 截图已复制到剪贴板！');
        chrome.runtime.sendMessage({ action: "screenshotTaken" });
      }).catch((err) => {
        console.error('复制失败:', err);
        showNotification('❌ 复制失败，请检查权限');
      });
    }, 'image/png');
  } else {
    // 在 iframe 中：将截图数据发送到主页面
    const imageData = canvas.toDataURL('image/png');
    console.log('📤 在 iframe 中，发送截图数据到主页面');
    
    // 方式1：通过 postMessage 发送到顶层窗口
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'screenshotData',
        imageData: imageData,
        source: 'screenshot-plugin'
      }, '*');
    }
  }
}

// 只在顶层窗口监听
if (isTopWindow()) {
  window.addEventListener('message', (event) => {
    // 验证消息来源和类型
    if (event.data && event.data.type === 'screenshotData' && event.data.source === 'screenshot-plugin') {
      console.log('📥 收到来自 iframe 的截图数据');
      const imageData = event.data.imageData;
      
      // 将 base64 转为 blob 并复制到剪贴板
      fetch(imageData)
        .then(res => res.blob())
        .then(blob => {
          return navigator.clipboard.write([
            new ClipboardItem({
              [blob.type]: blob
            })
          ]);
        })
        .then(() => {
          showNotification('✅ 截图已复制到剪贴板！');
          chrome.runtime.sendMessage({ action: "screenshotTaken" });
        })
        .catch((error) => {
          console.error('主页面复制失败:', error);
          showNotification('❌ 复制失败，请重试');
        });
    }
  });
}

// 显示提示信息（保持简洁）
function showNotification(message) {
  const existing = document.getElementById('screenshot-notification');
  if (existing) {
    existing.remove();
  }

  const notification = document.createElement('div');
  notification.id = 'screenshot-notification';
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.85);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 16px;
    z-index: 99999;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    animation: fadeInOut 2s ease-in-out forwards;
    pointer-events: none;
  `;

  if (!document.getElementById('notification-style')) {
    const style = document.createElement('style');
    style.id = 'notification-style';
    style.textContent = `
      @keyframes fadeInOut {
        0% { opacity: 0; transform: translateX(-50%) translateY(20px); }
        15% { opacity: 1; transform: translateX(-50%) translateY(0); }
        85% { opacity: 1; transform: translateX(-50%) translateY(0); }
        100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(notification);

  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 2500);
}

// 键盘监听
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'S' || e.key === 's')) {
    e.preventDefault();
    takeScreenshot();
  }
});

console.log('截图插件已加载，使用 Ctrl+Shift+S 截图');