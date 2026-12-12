(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const AUTO_EXPAND_KEY = 'ytAutoExpandDesc';
  const THEME_KEY = 'ytPopupTheme';

  const MODES = ['suggestions', 'comments', 'ask'];
  const THEMES = ['auto', 'dark', 'light'];

  const powerBtn = document.getElementById('power-btn');
  const extStatusSub = document.getElementById('ext-status-sub');
  const settingsGroup = document.getElementById('settings-group');
  const modeButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const themeButtons = Array.from(document.querySelectorAll('.theme-btn'));
  const autoExpandCheckbox = document.getElementById('auto-expand-checkbox');
  const applyBanner = document.getElementById('apply-banner');
  const bannerText = document.getElementById('banner-text');
  const bannerActions = document.getElementById('banner-actions');
  const reloadBtn = document.getElementById('reload-btn');
  const dismissBtn = document.getElementById('dismiss-btn');

  let savedExtEnabled = true;
  let savedMode = 'suggestions';
  let savedAutoExpand = true;
  let savedTheme = 'auto';
  let activeYouTubeTabId = null;

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

  function normalizeTheme(theme) {
    return THEMES.includes(theme) ? theme : 'auto';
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

  function updateExtEnabledUI(enabled) {
    powerBtn.classList.toggle('active', enabled);
    powerBtn.setAttribute('aria-pressed', String(enabled));
    powerBtn.title = enabled ? 'Disable YT Sidebar' : 'Enable YT Sidebar';
    extStatusSub.textContent = enabled ? 'Active on youtube.com' : 'Disabled on youtube.com';
    settingsGroup.classList.toggle('disabled', !enabled);
  }

  function updateModeUI(mode) {
    const activeMode = normalizeMode(mode);
    for (const btn of modeButtons) {
      btn.classList.toggle('active', btn.dataset.mode === activeMode);
    }
  }

  function updateThemeUI(theme) {
    const activeTheme = normalizeTheme(theme);
    document.documentElement.dataset.theme = activeTheme;
    for (const btn of themeButtons) {
      btn.classList.toggle('active', btn.dataset.theme === activeTheme);
    }
  }

  function showBanner() {
    if (activeYouTubeTabId !== null) {
      bannerText.textContent = 'Settings saved. Reload this tab now or apply on next reload.';
      bannerActions.hidden = false;
    } else {
      bannerText.textContent = 'Settings saved. They will apply on your next youtube.com load.';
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

  chrome.storage.sync.get([EXT_ENABLED_KEY, MODE_KEY, LEGACY_ENABLED_KEY, AUTO_EXPAND_KEY, THEME_KEY], (result) => {
    savedExtEnabled = Object.prototype.hasOwnProperty.call(result, EXT_ENABLED_KEY)
      ? Boolean(result[EXT_ENABLED_KEY])
      : true;

    if (result[MODE_KEY]) {
      savedMode = normalizeMode(result[MODE_KEY]);
    } else if (Object.prototype.hasOwnProperty.call(result, LEGACY_ENABLED_KEY)) {
      savedMode = result[LEGACY_ENABLED_KEY] ? 'comments' : 'suggestions';
    } else {
      savedMode = 'suggestions';
    }

    savedAutoExpand = Object.prototype.hasOwnProperty.call(result, AUTO_EXPAND_KEY)
      ? Boolean(result[AUTO_EXPAND_KEY])
      : true;

    savedTheme = normalizeTheme(result[THEME_KEY]);

    updateExtEnabledUI(savedExtEnabled);
    updateModeUI(savedMode);
    autoExpandCheckbox.checked = savedAutoExpand;
    updateThemeUI(savedTheme);
  });

  powerBtn.addEventListener('click', () => {
    const nextEnabled = !savedExtEnabled;
    savedExtEnabled = nextEnabled;
    updateExtEnabledUI(nextEnabled);
    chrome.storage.sync.set({ [EXT_ENABLED_KEY]: nextEnabled }, () => {
      showBanner();
    });
  });

  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const nextMode = normalizeMode(btn.dataset.mode);
      updateModeUI(nextMode);

      if (nextMode !== savedMode) {
        savedMode = nextMode;
        chrome.storage.sync.set({ [MODE_KEY]: nextMode }, () => {
          showBanner();
        });
      }
    });
  }

  autoExpandCheckbox.addEventListener('change', () => {
    const nextAutoExpand = autoExpandCheckbox.checked;
    if (nextAutoExpand !== savedAutoExpand) {
      savedAutoExpand = nextAutoExpand;
      chrome.storage.sync.set({ [AUTO_EXPAND_KEY]: nextAutoExpand }, () => {
        showBanner();
      });
    }
  });

  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      const nextTheme = normalizeTheme(btn.dataset.theme);
      updateThemeUI(nextTheme);
      if (nextTheme !== savedTheme) {
        savedTheme = nextTheme;
        chrome.storage.sync.set({ [THEME_KEY]: nextTheme });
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
