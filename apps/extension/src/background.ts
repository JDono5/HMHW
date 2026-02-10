// Background service worker for Chrome Extension
// Opens side panel when extension icon is clicked

chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

console.log('HMHW Coach background service worker loaded');

