(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const AUTO_EXPAND_KEY = 'ytAutoExpandDesc';
  const THEME_KEY = 'ytPopupTheme';

  const HOURLY_USAGE_KEY = 'ytHourlyUsage';
  const LEGACY_USAGE_DAYS_KEY = 'ytUsageDays';
  const CURRENT_SESSION_KEY = 'ytCurrentSession';
  const TRACKING_SINCE_KEY = 'ytTrackingSince';
  const DAY_START_HOUR_KEY = 'ytDayStartHour';
  const OVERLAY_MODE_KEY = 'ytOverlayMode';
  const BREAK_MINUTES_KEY = 'ytBreakReminderMinutes';
  const BREAK_STATE_KEY = 'ytBreakState';
  const LAST_TICK_AT_KEY = 'ytLastGlobalTickAt';
  const LAST_RESET_AT_KEY = 'ytLastResetAt';

  const MODES = ['suggestions', 'comments', 'ask'];
  const OVERLAY_MODES = ['masthead', 'floating', 'off'];
  const THEMES = ['auto', 'dark', 'light'];

  const powerBtn = document.getElementById('power-btn');
  const extStatusSub = document.getElementById('ext-status-sub');
  const settingsGroup = document.getElementById('settings-group');
  const modeButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const overlayButtons = Array.from(document.querySelectorAll('.overlay-btn'));
  const themeButtons = Array.from(document.querySelectorAll('.theme-btn'));
  const autoExpandCheckbox = document.getElementById('auto-expand-checkbox');
  const dayStartSelect = document.getElementById('day-start-select');
  const breakSelect = document.getElementById('break-select');
  const popTodayTotal = document.getElementById('pop-today-total');
  const popTodayVideos = document.getElementById('pop-today-videos');
  const popTodayVideosCount = document.getElementById('pop-today-videos-count');
  const popTodayShorts = document.getElementById('pop-today-shorts');
  const popTodayShortsCount = document.getElementById('pop-today-shorts-count');
  const exportBtn = document.getElementById('export-btn');
  const resetBtn = document.getElementById('reset-btn');

  const resetBox = document.getElementById('reset-confirm-box');
  const resetPromptText = document.getElementById('reset-prompt-text');
  const resetConfirmInput = document.getElementById('reset-confirm-input');
  const resetNextBtn = document.getElementById('reset-next-btn');
  const resetCancelBtn = document.getElementById('reset-cancel-btn');

  const applyBanner = document.getElementById('apply-banner');
  const bannerText = document.getElementById('banner-text');
  const bannerActions = document.getElementById('banner-actions');
  const reloadBtn = document.getElementById('reload-btn');
  const dismissBtn = document.getElementById('dismiss-btn');

  let savedExtEnabled = true;
  let savedMode = 'suggestions';
  let savedAutoExpand = true;
  let savedOverlayMode = 'masthead';
  let savedDayStartHour = 9;
  let savedBreakMinutes = 60;
  let savedTheme = 'auto';
  let activeYouTubeTabId = null;
  let resetStep = 0;

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

  function normalizeOverlayMode(mode) {
    return OVERLAY_MODES.includes(mode) ? mode : 'masthead';
  }

  function normalizeTheme(theme) {
    return THEMES.includes(theme) ? theme : 'auto';
  }

  function formatHourLabel(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:00 ${suffix}`;
  }

  function formatShortDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    if (mins > 0) {
      return `${mins}m`;
    }
    return `${secs}s`;
  }

  function formatDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getHourKey(timestampMs) {
    const d = new Date(timestampMs);
    const hh = String(d.getHours()).padStart(2, '0');
    return `${formatDateKey(d)}T${hh}`;
  }

  function getYouTubeDayStartDate(timestampMs, startHour) {
    const d = new Date(timestampMs);
    if (d.getHours() < startHour) {
      d.setDate(d.getDate() - 1);
    }
    d.setHours(startHour, 0, 0, 0);
    return d;
  }

  function getYouTubeDayKey(timestampMs, startHour) {
    return formatDateKey(getYouTubeDayStartDate(timestampMs, startHour));
  }

  function populateDayStartOptions() {
    for (let h = 0; h < 24; h += 1) {
      const opt = document.createElement('option');
      opt.value = String(h);
      opt.textContent = formatHourLabel(h);
      dayStartSelect.appendChild(opt);
    }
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
    powerBtn.title = enabled ? 'Disable YT Assistant' : 'Enable YT Assistant';
    extStatusSub.textContent = enabled ? 'Active on youtube.com' : 'Disabled on youtube.com';
    settingsGroup.classList.toggle('disabled', !enabled);
  }

  function updateModeUI(mode) {
    const activeMode = normalizeMode(mode);
    for (const btn of modeButtons) {
      btn.classList.toggle('active', btn.dataset.mode === activeMode);
    }
  }

  function updateOverlayUI(mode) {
    const activeOverlay = normalizeOverlayMode(mode);
    for (const btn of overlayButtons) {
      btn.classList.toggle('active', btn.dataset.overlay === activeOverlay);
    }
  }

  function updateThemeUI(theme) {
    const activeTheme = normalizeTheme(theme);
    document.documentElement.dataset.theme = activeTheme;
    for (const btn of themeButtons) {
      btn.classList.toggle('active', btn.dataset.theme === activeTheme);
    }
  }

  function updateTodaySummary(hourlyUsage, startHour) {
    const dayStart = getYouTubeDayStartDate(Date.now(), startHour);
    let totalMs = 0;
    let videoMs = 0;
    let videosCount = 0;
    let shortsMs = 0;
    let shortsCount = 0;
    for (let i = 0; i < 24; i += 1) {
      const hk = getHourKey(dayStart.getTime() + i * 3600 * 1000);
      const bucket = hourlyUsage && hourlyUsage[hk];
      if (bucket) {
        totalMs += bucket.totalMs || 0;
        videoMs += bucket.videoMs || 0;
        videosCount += bucket.videosCount || 0;
        shortsMs += bucket.shortsMs || 0;
        shortsCount += bucket.shortsCount || 0;
      }
    }
    popTodayTotal.textContent = formatShortDuration(totalMs);
    popTodayVideos.textContent = formatShortDuration(videoMs);
    popTodayVideosCount.textContent = `${videosCount} watched`;
    popTodayShorts.textContent = formatShortDuration(shortsMs);
    popTodayShortsCount.textContent = `${shortsCount} watched`;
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

  function closeResetBox() {
    resetStep = 0;
    resetBox.hidden = true;
    resetConfirmInput.hidden = true;
    resetConfirmInput.value = '';
    resetNextBtn.disabled = false;
  }

  populateDayStartOptions();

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

  chrome.storage.local.get(
    [HOURLY_USAGE_KEY, DAY_START_HOUR_KEY, OVERLAY_MODE_KEY, BREAK_MINUTES_KEY],
    (localRes) => {
      if (Object.prototype.hasOwnProperty.call(localRes, DAY_START_HOUR_KEY)) {
        savedDayStartHour = Number(localRes[DAY_START_HOUR_KEY]);
      }
      if (localRes[OVERLAY_MODE_KEY]) {
        savedOverlayMode = normalizeOverlayMode(localRes[OVERLAY_MODE_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, BREAK_MINUTES_KEY)) {
        savedBreakMinutes = Number(localRes[BREAK_MINUTES_KEY]);
      }

      dayStartSelect.value = String(savedDayStartHour);
      breakSelect.value = String(savedBreakMinutes);
      updateOverlayUI(savedOverlayMode);
      updateTodaySummary(localRes[HOURLY_USAGE_KEY], savedDayStartHour);
    }
  );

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

  for (const btn of overlayButtons) {
    btn.addEventListener('click', () => {
      const nextOverlay = normalizeOverlayMode(btn.dataset.overlay);
      updateOverlayUI(nextOverlay);

      if (nextOverlay !== savedOverlayMode) {
        savedOverlayMode = nextOverlay;
        chrome.storage.local.set({ [OVERLAY_MODE_KEY]: nextOverlay }, () => {
          showBanner();
        });
      }
    });
  }

  dayStartSelect.addEventListener('change', () => {
    const nextHour = Number(dayStartSelect.value);
    if (nextHour !== savedDayStartHour) {
      savedDayStartHour = nextHour;
      chrome.storage.local.set({ [DAY_START_HOUR_KEY]: nextHour }, () => {
        chrome.storage.local.get([HOURLY_USAGE_KEY], (res) => {
          updateTodaySummary(res[HOURLY_USAGE_KEY], savedDayStartHour);
        });
        showBanner();
      });
    }
  });

  breakSelect.addEventListener('change', () => {
    const nextMin = Number(breakSelect.value);
    if (nextMin !== savedBreakMinutes) {
      savedBreakMinutes = nextMin;
      chrome.storage.local.set({ [BREAK_MINUTES_KEY]: nextMin }, () => {
        showBanner();
      });
    }
  });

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

  exportBtn.addEventListener('click', () => {
    chrome.storage.local.get([HOURLY_USAGE_KEY, DAY_START_HOUR_KEY, TRACKING_SINCE_KEY], (res) => {
      const payload = {
        exportedAt: new Date().toISOString(),
        dayStartHour: Object.prototype.hasOwnProperty.call(res, DAY_START_HOUR_KEY)
          ? Number(res[DAY_START_HOUR_KEY])
          : 9,
        trackingSince: res[TRACKING_SINCE_KEY] || getYouTubeDayKey(Date.now(), savedDayStartHour),
        hourlyUsage: res[HOURLY_USAGE_KEY] || {},
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yt-assistant-trends-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  });

  resetBtn.addEventListener('click', () => {
    resetStep = 1;
    resetPromptText.textContent = 'Purge all usage history and start fresh from today? This cannot be undone.';
    resetConfirmInput.hidden = true;
    resetConfirmInput.value = '';
    resetNextBtn.textContent = 'Continue';
    resetNextBtn.disabled = false;
    resetBox.hidden = false;
  });

  resetConfirmInput.addEventListener('input', () => {
    if (resetStep === 2) {
      resetNextBtn.disabled = resetConfirmInput.value.trim().toUpperCase() !== 'RESET';
    }
  });

  resetNextBtn.addEventListener('click', () => {
    if (resetStep === 1) {
      resetStep = 2;
      resetPromptText.textContent = 'Second confirmation: type RESET to permanently purge all local usage data.';
      resetConfirmInput.hidden = false;
      resetConfirmInput.value = '';
      resetNextBtn.textContent = 'Confirm Reset';
      resetNextBtn.disabled = true;
      resetConfirmInput.focus();
      return;
    }

    if (resetStep === 2 && resetConfirmInput.value.trim().toUpperCase() === 'RESET') {
      const todayKey = getYouTubeDayKey(Date.now(), savedDayStartHour);
      chrome.storage.local.set(
        {
          [HOURLY_USAGE_KEY]: {},
          [LEGACY_USAGE_DAYS_KEY]: {},
          [CURRENT_SESSION_KEY]: null,
          [BREAK_STATE_KEY]: { elapsedMs: 0, lastTickAt: Date.now() },
          [LAST_TICK_AT_KEY]: 0,
          [LAST_RESET_AT_KEY]: Date.now(),
          [TRACKING_SINCE_KEY]: todayKey,
        },
        () => {
          updateTodaySummary({}, savedDayStartHour);
          closeResetBox();
          showBanner();
        }
      );
    }
  });

  resetCancelBtn.addEventListener('click', closeResetBox);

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
