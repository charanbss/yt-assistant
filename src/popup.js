(() => {
  'use strict';

  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const MODES = ['suggestions', 'comments', 'ask'];

  const buttons = Array.from(document.querySelectorAll('.seg-btn'));
  const applyBanner = document.getElementById('apply-banner');
  const bannerText = document.getElementById('banner-text');
  const bannerActions = document.getElementById('banner-actions');
  const reloadBtn = document.getElementById('reload-btn');
  const dismissBtn = document.getElementById('dismiss-btn');

  let savedMode = 'suggestions';
  let activeYouTubeTabId = null;

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

  function isYouTubeUrl(url) {
    if (!url) {
      return false;
    }
    try {
      const parsed = new URL(url);
      return parsed.hostname === 'www.youtube.com' || parsed.hostname === 'youtube.com';
    } catch {
      return false;
    }
  }

  function updateUI(mode) {
    const activeMode = normalizeMode(mode);
    for (const btn of buttons) {
      const isActive = btn.dataset.mode === activeMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    }
  }

  function showBanner() {
    if (activeYouTubeTabId !== null) {
      bannerText.textContent = 'Default saved. Reload this tab now or apply on next reload.';
      bannerActions.hidden = false;
    } else {
      bannerText.textContent = 'Default saved. It will apply on your next youtube.com load.';
      bannerActions.hidden = true;
    }
    applyBanner.hidden = false;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && isYouTubeUrl(tab.url)) {
      activeYouTubeTabId = tab.id;
    }
  });

  chrome.storage.sync.get([MODE_KEY, LEGACY_ENABLED_KEY], (result) => {
    if (result[MODE_KEY]) {
      savedMode = normalizeMode(result[MODE_KEY]);
    } else if (Object.prototype.hasOwnProperty.call(result, LEGACY_ENABLED_KEY)) {
      savedMode = result[LEGACY_ENABLED_KEY] ? 'comments' : 'suggestions';
    } else {
      savedMode = 'suggestions';
    }
    updateUI(savedMode);
  });

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const nextMode = normalizeMode(btn.dataset.mode);
      updateUI(nextMode);

      if (nextMode !== savedMode) {
        savedMode = nextMode;
        chrome.storage.sync.set({ [MODE_KEY]: nextMode }, () => {
          showBanner();
        });
      }
    });
  }

  reloadBtn.addEventListener('click', () => {
    if (activeYouTubeTabId !== null) {
      chrome.tabs.reload(activeYouTubeTabId, () => {
        window.close();
      });
    }
  });

  dismissBtn.addEventListener('click', () => {
    applyBanner.hidden = true;
  });
})();
