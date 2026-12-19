(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const AUTO_EXPAND_KEY = 'ytAutoExpandDesc';
  const HIDE_SHORTS_KEY = 'ytHideShorts';
  const HIDE_FUNDRAISER_KEY = 'ytHideFundraiser';
  const THEME_KEY = 'ytPopupTheme';

  const HOURLY_USAGE_KEY = 'ytHourlyUsage';
  const LEGACY_USAGE_DAYS_KEY = 'ytUsageDays';
  const CURRENT_SESSION_KEY = 'ytCurrentSession';
  const TRACKING_SINCE_KEY = 'ytTrackingSince';
  const DAY_START_HOUR_KEY = 'ytDayStartHour';
  const OVERLAY_MODE_KEY = 'ytOverlayMode';
  const BREAK_MINUTES_KEY = 'ytBreakReminderMinutes';
  const CUSTOM_BREAK_TASKS_KEY = 'ytCustomBreakTasks';
  const SPEED_VIDEO_KEY = 'ytSpeedVideo';
  const SPEED_MUSIC_KEY = 'ytSpeedMusic';
  const SPEED_SHORTS_KEY = 'ytSpeedShorts';
  const MAX_CUSTOM_BREAK_TASKS = 5;
  const TOTAL_BUDGET_KEY = 'ytTotalBudgetMinutes';
  const SHORTS_BUDGET_KEY = 'ytShortsBudgetMinutes';
  const SHORTS_COUNT_BUDGET_KEY = 'ytShortsCountBudget';
  const SHORTS_GATE_KEY = 'ytShortsGateEnabled';
  const SHORTS_GATE_SECONDS_KEY = 'ytShortsGateSeconds';
  const KEEP_AUTOPLAY_OFF_KEY = 'ytKeepAutoplayOff';
  const WIND_DOWN_ENABLED_KEY = 'ytWindDownEnabled';
  const WIND_DOWN_START_KEY = 'ytWindDownStartHour';
  const WIND_DOWN_END_KEY = 'ytWindDownEndHour';
  const WIND_DOWN_GRAYSCALE_KEY = 'ytWindDownGrayscale';
  const BREAK_STATE_KEY = 'ytBreakState';
  const LAST_TICK_AT_KEY = 'ytLastGlobalTickAt';
  const LAST_RESET_AT_KEY = 'ytLastResetAt';

  const MODES = ['suggestions', 'comments', 'ask'];
  const OVERLAY_MODES = ['masthead', 'floating', 'off'];
  const THEMES = ['auto', 'dark', 'light'];

  const BUILTIN_BREAK_TASKS = [
    'Stand up, walk to another room, and grab a full glass of water.',
    'Step away from your desk and do 15 bodyweight squats or calf raises.',
    'Walk around your space for 2 minutes and roll your shoulders back 10 times.',
    'Stand up and look out a window at something far away for 30 seconds.',
    'Stand up, reach both arms overhead for 20 seconds, then stretch your hamstrings.',
    'Walk to the kitchen or hallway and back while taking 5 slow deep breaths.',
    'Do 10 wall or desk push-ups and shake out your hands and legs.',
    'Stand up and march in place or pace around the room for 60 seconds.',
    'Step away from the screen, stretch your neck gently side-to-side, and refill your bottle.',
    'Take a brisk 2-minute walk around your room or stairs before sitting back down.',
  ];

  const powerBtn = document.getElementById('power-btn');
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = {
    layout: document.getElementById('tab-layout'),
    focus: document.getElementById('tab-focus'),
    limits: document.getElementById('tab-limits'),
    tasks: document.getElementById('tab-tasks'),
  };
  const builtinTasksList = document.getElementById('builtin-tasks-list');
  const speedVideoInput = document.getElementById('speed-video-input');
  const speedMusicInput = document.getElementById('speed-music-input');
  const speedShortsInput = document.getElementById('speed-shorts-input');
  const customTasksCount = document.getElementById('custom-tasks-count');
  const customTaskInput = document.getElementById('custom-task-input');
  const customTaskAddBtn = document.getElementById('custom-task-add-btn');
  const customTasksList = document.getElementById('custom-tasks-list');
  const extStatusSub = document.getElementById('ext-status-sub');
  const settingsGroup = document.getElementById('settings-group');
  const modeButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const overlayButtons = Array.from(document.querySelectorAll('.overlay-btn'));
  const themeButtons = Array.from(document.querySelectorAll('.theme-btn'));
  const autoExpandCheckbox = document.getElementById('auto-expand-checkbox');
  const hideShortsCheckbox = document.getElementById('hide-shorts-checkbox');
  const hideFundraiserCheckbox = document.getElementById('hide-fundraiser-checkbox');
  const shortsGateCheckbox = document.getElementById('shorts-gate-checkbox');
  const shortsGateSecondsInput = document.getElementById('shorts-gate-seconds-input');
  const keepAutoplayOffCheckbox = document.getElementById('keep-autoplay-off-checkbox');
  const windDownCheckbox = document.getElementById('wind-down-checkbox');
  const windDownGrayscaleCheckbox = document.getElementById('wind-down-grayscale-checkbox');
  const windDownStartSelect = document.getElementById('wind-down-start-select');
  const windDownEndSelect = document.getElementById('wind-down-end-select');
  const streakBadge = document.getElementById('streak-badge');
  const dayStartSelect = document.getElementById('day-start-select');
  const breakSelect = document.getElementById('break-select');
  const totalBudgetSelect = document.getElementById('total-budget-select');
  const shortsBudgetSelect = document.getElementById('shorts-budget-select');
  const shortsCountBudgetSelect = document.getElementById('shorts-count-budget-select');
  const heroTotalCircle = document.getElementById('hero-total-circle');
  const heroShortsCircle = document.getElementById('hero-shorts-circle');
  const popTodayTotal = document.getElementById('pop-today-total');
  const popTodayTotalSub = document.getElementById('pop-today-total-sub');
  const popTodayVideos = document.getElementById('pop-today-videos');
  const popTodayVideosCount = document.getElementById('pop-today-videos-count');
  const popTodayMusic = document.getElementById('pop-today-music');
  const popTodayMusicCount = document.getElementById('pop-today-music-count');
  const popTodayShorts = document.getElementById('pop-today-shorts');
  const popTodayShortsCount = document.getElementById('pop-today-shorts-count');
  const importBtn = document.getElementById('import-btn');
  const importFileInput = document.getElementById('import-file-input');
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
  let savedHideShorts = false;
  let savedHideFundraiser = false;
  let savedOverlayMode = 'masthead';
  let savedDayStartHour = 9;
  let savedBreakMinutes = 60;
  let savedCustomBreakTasks = [];
  let savedSpeedVideo = 1;
  let savedSpeedMusic = 1;
  let savedSpeedShorts = 1;
  let savedTotalBudgetMinutes = 0;
  let savedShortsBudgetMinutes = 0;
  let savedShortsCountBudget = 0;
  let savedShortsGateEnabled = false;
  let savedShortsGateSeconds = 4;
  let savedKeepAutoplayOff = false;
  let savedWindDownEnabled = false;
  let savedWindDownGrayscale = false;
  let savedWindDownStartHour = 23;
  let savedWindDownEndHour = 7;
  let savedTheme = 'auto';
  let cachedHourlyUsage = {};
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
    if (extStatusSub) {
      extStatusSub.hidden = true;
    }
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
    let musicMs = 0;
    let musicCount = 0;
    let shortsMs = 0;
    let shortsCount = 0;
    for (let i = 0; i < 24; i += 1) {
      const hk = getHourKey(dayStart.getTime() + i * 3600 * 1000);
      const bucket = hourlyUsage && hourlyUsage[hk];
      if (bucket) {
        totalMs += bucket.totalMs || 0;
        videoMs += bucket.videoMs || 0;
        videosCount += bucket.videosCount || 0;
        musicMs += bucket.musicMs || 0;
        musicCount += bucket.musicCount || 0;
        shortsMs += bucket.shortsMs || 0;
        shortsCount += bucket.shortsCount || 0;
      }
    }
    popTodayTotal.textContent = formatShortDuration(totalMs);
    popTodayTotalSub.textContent =
      savedTotalBudgetMinutes > 0 ? `/ ${formatShortDuration(savedTotalBudgetMinutes * 60 * 1000)}` : 'Total';
    popTodayVideos.textContent = formatShortDuration(videoMs);
    popTodayVideosCount.textContent = `${videosCount} watched`;
    popTodayMusic.textContent = formatShortDuration(musicMs);
    popTodayMusicCount.textContent = `${musicCount} watched`;
    popTodayShorts.textContent = formatShortDuration(shortsMs);
    if (savedShortsCountBudget > 0) {
      popTodayShortsCount.textContent = `${shortsCount} / ${savedShortsCountBudget}`;
    } else if (savedShortsBudgetMinutes > 0) {
      popTodayShortsCount.textContent = `${shortsCount} · /${formatShortDuration(savedShortsBudgetMinutes * 60 * 1000)}`;
    } else {
      popTodayShortsCount.textContent = `${shortsCount} watched`;
    }

    const totalBudgetMs = savedTotalBudgetMinutes * 60 * 1000;
    const totalRatio = totalBudgetMs > 0 ? totalMs / totalBudgetMs : 0;
    heroTotalCircle.classList.toggle('budget-warn', totalBudgetMs > 0 && totalRatio >= 0.8 && totalRatio < 1);
    heroTotalCircle.classList.toggle('budget-over', totalBudgetMs > 0 && totalRatio >= 1);

    const shortsBudgetMs = savedShortsBudgetMinutes * 60 * 1000;
    const shortsTimeRatio = shortsBudgetMs > 0 ? shortsMs / shortsBudgetMs : 0;
    const shortsCountRatio = savedShortsCountBudget > 0 ? shortsCount / savedShortsCountBudget : 0;
    const shortsRatio = Math.max(shortsTimeRatio, shortsCountRatio);
    heroShortsCircle.classList.toggle('budget-warn', shortsRatio >= 0.8 && shortsRatio < 1);
    heroShortsCircle.classList.toggle('budget-over', shortsRatio >= 1);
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

  function normalizeCustomTasks(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    const out = [];
    for (const item of raw) {
      if (typeof item !== 'string') {
        continue;
      }
      const trimmed = item.trim().slice(0, 120);
      if (trimmed) {
        out.push(trimmed);
      }
      if (out.length >= MAX_CUSTOM_BREAK_TASKS) {
        break;
      }
    }
    return out;
  }

  function normalizeSpeed(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) {
      return 1;
    }
    return Math.round(Math.min(4, Math.max(0.25, num)) * 100) / 100;
  }

  function normalizeGateSeconds(val) {
    const num = Number(val);
    return Number.isFinite(num) ? Math.min(60, Math.max(1, Math.round(num))) : 4;
  }

  function setActiveTab(tabName) {
    const target = Object.prototype.hasOwnProperty.call(tabPanels, tabName) ? tabName : 'layout';
    for (const btn of tabButtons) {
      const isSelected = btn.dataset.tab === target;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    }
    for (const [name, panel] of Object.entries(tabPanels)) {
      if (panel) {
        panel.hidden = name !== target;
      }
    }
  }

  function renderBuiltinTasks() {
    if (!builtinTasksList) {
      return;
    }
    builtinTasksList.textContent = '';
    for (const task of BUILTIN_BREAK_TASKS) {
      const li = document.createElement('li');
      li.textContent = task;
      builtinTasksList.appendChild(li);
    }
  }

  function updateTaskAddButtonState() {
    if (!customTaskAddBtn || !customTaskInput) {
      return;
    }
    const atLimit = savedCustomBreakTasks.length >= MAX_CUSTOM_BREAK_TASKS;
    customTaskInput.disabled = atLimit;
    customTaskInput.placeholder = atLimit ? 'Limit reached (5 / 5)' : 'Add a movement task...';
    customTaskAddBtn.disabled = atLimit || !customTaskInput.value.trim();
  }

  function renderCustomTasks() {
    if (!customTasksList || !customTasksCount) {
      return;
    }
    customTasksCount.textContent = `${savedCustomBreakTasks.length} / ${MAX_CUSTOM_BREAK_TASKS}`;
    customTasksList.textContent = '';
    savedCustomBreakTasks.forEach((task, idx) => {
      const li = document.createElement('li');
      li.className = 'task-item';

      const span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = task;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'task-remove-btn';
      btn.setAttribute('aria-label', `Remove task: ${task}`);
      btn.textContent = '×';
      btn.addEventListener('click', () => {
        savedCustomBreakTasks = savedCustomBreakTasks.filter((_, i) => i !== idx);
        chrome.storage.local.set({ [CUSTOM_BREAK_TASKS_KEY]: savedCustomBreakTasks });
        renderCustomTasks();
      });

      li.appendChild(span);
      li.appendChild(btn);
      customTasksList.appendChild(li);
    });
    updateTaskAddButtonState();
  }

  function populateHourSelect(selectEl) {
    if (!selectEl) {
      return;
    }
    selectEl.textContent = '';
    for (let h = 0; h < 24; h += 1) {
      const opt = document.createElement('option');
      opt.value = String(h);
      const period = h < 12 ? 'AM' : 'PM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      opt.textContent = `${displayHour}:00 ${period}`;
      selectEl.appendChild(opt);
    }
  }

  function sumDayTotalMs(hourlyUsage, dayKey, startHour) {
    if (!hourlyUsage || typeof hourlyUsage !== 'object') {
      return 0;
    }
    const [y, m, d] = dayKey.split('-').map(Number);
    const startDate = new Date(y, m - 1, d, startHour, 0, 0, 0);
    let total = 0;
    for (let i = 0; i < 24; i += 1) {
      const slot = new Date(startDate.getTime() + i * 3600 * 1000);
      const hh = String(slot.getHours()).padStart(2, '0');
      const hk = `${formatDateKey(slot)}T${hh}`;
      const bucket = hourlyUsage[hk];
      if (bucket && Number.isFinite(Number(bucket.totalMs))) {
        total += Number(bucket.totalMs);
      }
    }
    return total;
  }

  function updateStreakBadge(hourlyUsage, startHour) {
    if (!streakBadge) {
      return;
    }
    if (savedTotalBudgetMinutes <= 0) {
      streakBadge.hidden = true;
      return;
    }
    const limitMs = savedTotalBudgetMinutes * 60 * 1000;
    const todayStart = getYouTubeDayStartDate(Date.now(), startHour);
    let streak = 0;
    for (let i = 1; i <= 365; i += 1) {
      const dayDate = new Date(todayStart.getTime());
      dayDate.setDate(dayDate.getDate() - i);
      const dayKey = formatDateKey(dayDate);
      const totalMs = sumDayTotalMs(hourlyUsage, dayKey, startHour);
      if (totalMs > 0 && totalMs <= limitMs) {
        streak += 1;
      } else {
        break;
      }
    }
    if (streak > 0) {
      streakBadge.textContent = `🔥 ${streak}d`;
      streakBadge.title = `${streak} consecutive day(s) under your total daily budget`;
      streakBadge.hidden = false;
    } else {
      streakBadge.hidden = true;
    }
  }

  function closeResetBox() {
    resetStep = 0;
    resetBox.hidden = true;
    resetConfirmInput.hidden = true;
    resetConfirmInput.value = '';
    resetNextBtn.disabled = false;
  }

  populateDayStartOptions();
  populateHourSelect(windDownStartSelect);
  populateHourSelect(windDownEndSelect);

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && isYouTubeUrl(tab.url)) {
      activeYouTubeTabId = tab.id;
    }
  });

  chrome.storage.sync.get([EXT_ENABLED_KEY, MODE_KEY, LEGACY_ENABLED_KEY, AUTO_EXPAND_KEY, HIDE_SHORTS_KEY, HIDE_FUNDRAISER_KEY, THEME_KEY], (result) => {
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

    savedHideShorts = Object.prototype.hasOwnProperty.call(result, HIDE_SHORTS_KEY)
      ? Boolean(result[HIDE_SHORTS_KEY])
      : false;

    savedHideFundraiser = Object.prototype.hasOwnProperty.call(result, HIDE_FUNDRAISER_KEY)
      ? Boolean(result[HIDE_FUNDRAISER_KEY])
      : false;

    savedTheme = normalizeTheme(result[THEME_KEY]);

    updateExtEnabledUI(savedExtEnabled);
    updateModeUI(savedMode);
    autoExpandCheckbox.checked = savedAutoExpand;
    hideShortsCheckbox.checked = savedHideShorts;
    if (hideFundraiserCheckbox) {
      hideFundraiserCheckbox.checked = savedHideFundraiser;
    }
    updateThemeUI(savedTheme);
  });

  chrome.storage.local.get(
    [
      HOURLY_USAGE_KEY,
      DAY_START_HOUR_KEY,
      OVERLAY_MODE_KEY,
      BREAK_MINUTES_KEY,
      CUSTOM_BREAK_TASKS_KEY,
      SPEED_VIDEO_KEY,
      SPEED_MUSIC_KEY,
      SPEED_SHORTS_KEY,
      TOTAL_BUDGET_KEY,
      SHORTS_BUDGET_KEY,
      SHORTS_COUNT_BUDGET_KEY,
      SHORTS_GATE_KEY,
      SHORTS_GATE_SECONDS_KEY,
      KEEP_AUTOPLAY_OFF_KEY,
      WIND_DOWN_ENABLED_KEY,
      WIND_DOWN_START_KEY,
      WIND_DOWN_END_KEY,
      WIND_DOWN_GRAYSCALE_KEY,
    ],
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
      if (Object.prototype.hasOwnProperty.call(localRes, CUSTOM_BREAK_TASKS_KEY)) {
        savedCustomBreakTasks = normalizeCustomTasks(localRes[CUSTOM_BREAK_TASKS_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SPEED_VIDEO_KEY)) {
        savedSpeedVideo = normalizeSpeed(localRes[SPEED_VIDEO_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SPEED_MUSIC_KEY)) {
        savedSpeedMusic = normalizeSpeed(localRes[SPEED_MUSIC_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SPEED_SHORTS_KEY)) {
        savedSpeedShorts = normalizeSpeed(localRes[SPEED_SHORTS_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, TOTAL_BUDGET_KEY)) {
        savedTotalBudgetMinutes = Number(localRes[TOTAL_BUDGET_KEY]) || 0;
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_BUDGET_KEY)) {
        savedShortsBudgetMinutes = Number(localRes[SHORTS_BUDGET_KEY]) || 0;
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_COUNT_BUDGET_KEY)) {
        savedShortsCountBudget = Number(localRes[SHORTS_COUNT_BUDGET_KEY]) || 0;
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_KEY)) {
        savedShortsGateEnabled = Boolean(localRes[SHORTS_GATE_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_SECONDS_KEY)) {
        savedShortsGateSeconds = normalizeGateSeconds(localRes[SHORTS_GATE_SECONDS_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, KEEP_AUTOPLAY_OFF_KEY)) {
        savedKeepAutoplayOff = Boolean(localRes[KEEP_AUTOPLAY_OFF_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_ENABLED_KEY)) {
        savedWindDownEnabled = Boolean(localRes[WIND_DOWN_ENABLED_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_GRAYSCALE_KEY)) {
        savedWindDownGrayscale = Boolean(localRes[WIND_DOWN_GRAYSCALE_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_START_KEY)) {
        savedWindDownStartHour = Number(localRes[WIND_DOWN_START_KEY]);
      }
      if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_END_KEY)) {
        savedWindDownEndHour = Number(localRes[WIND_DOWN_END_KEY]);
      }
      cachedHourlyUsage = localRes[HOURLY_USAGE_KEY] || {};

      dayStartSelect.value = String(savedDayStartHour);
      breakSelect.value = String(savedBreakMinutes);
      if (shortsGateCheckbox) {
        shortsGateCheckbox.checked = savedShortsGateEnabled;
      }
      if (shortsGateSecondsInput) {
        shortsGateSecondsInput.value = String(savedShortsGateSeconds);
      }
      if (keepAutoplayOffCheckbox) {
        keepAutoplayOffCheckbox.checked = savedKeepAutoplayOff;
      }
      if (keepAutoplayOffCheckbox) {
    keepAutoplayOffCheckbox.addEventListener('change', () => {
      savedKeepAutoplayOff = keepAutoplayOffCheckbox.checked;
      chrome.storage.local.set({ [KEEP_AUTOPLAY_OFF_KEY]: savedKeepAutoplayOff });
    });
  }

  if (windDownCheckbox) {
        windDownCheckbox.checked = savedWindDownEnabled;
      }
      if (windDownGrayscaleCheckbox) {
        windDownGrayscaleCheckbox.checked = savedWindDownGrayscale;
      }
      if (windDownStartSelect) {
        windDownStartSelect.value = String(savedWindDownStartHour);
      }
      if (windDownEndSelect) {
        windDownEndSelect.value = String(savedWindDownEndHour);
      }
      if (speedVideoInput) {
        speedVideoInput.value = String(savedSpeedVideo);
      }
      if (speedMusicInput) {
        speedMusicInput.value = String(savedSpeedMusic);
      }
      if (speedShortsInput) {
        speedShortsInput.value = String(savedSpeedShorts);
      }
      renderCustomTasks();
      totalBudgetSelect.value = String(savedTotalBudgetMinutes);
      shortsBudgetSelect.value = String(savedShortsBudgetMinutes);
      shortsCountBudgetSelect.value = String(savedShortsCountBudget);
      updateOverlayUI(savedOverlayMode);
      updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
      updateStreakBadge(cachedHourlyUsage, savedDayStartHour);
    }
  );

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes[HOURLY_USAGE_KEY]) {
          cachedHourlyUsage = changes[HOURLY_USAGE_KEY].newValue || {};
          updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
          updateStreakBadge(cachedHourlyUsage, savedDayStartHour);
        }
        if (changes[DAY_START_HOUR_KEY]) {
          savedDayStartHour = Number(changes[DAY_START_HOUR_KEY].newValue ?? 9);
          dayStartSelect.value = String(savedDayStartHour);
          updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
          updateStreakBadge(cachedHourlyUsage, savedDayStartHour);
        }
        if (changes[OVERLAY_MODE_KEY]) {
          savedOverlayMode = normalizeOverlayMode(changes[OVERLAY_MODE_KEY].newValue);
          updateOverlayUI(savedOverlayMode);
        }
        if (changes[BREAK_MINUTES_KEY]) {
          savedBreakMinutes = Number(changes[BREAK_MINUTES_KEY].newValue ?? 60);
          breakSelect.value = String(savedBreakMinutes);
        }
        if (changes[CUSTOM_BREAK_TASKS_KEY]) {
          savedCustomBreakTasks = normalizeCustomTasks(changes[CUSTOM_BREAK_TASKS_KEY].newValue);
          renderCustomTasks();
        }
        if (changes[SPEED_VIDEO_KEY]) {
          savedSpeedVideo = normalizeSpeed(changes[SPEED_VIDEO_KEY].newValue);
          if (speedVideoInput) {
            speedVideoInput.value = String(savedSpeedVideo);
          }
        }
        if (changes[SPEED_MUSIC_KEY]) {
          savedSpeedMusic = normalizeSpeed(changes[SPEED_MUSIC_KEY].newValue);
          if (speedMusicInput) {
            speedMusicInput.value = String(savedSpeedMusic);
          }
        }
        if (changes[SPEED_SHORTS_KEY]) {
          savedSpeedShorts = normalizeSpeed(changes[SPEED_SHORTS_KEY].newValue);
          if (speedShortsInput) {
            speedShortsInput.value = String(savedSpeedShorts);
          }
        }
        if (changes[TOTAL_BUDGET_KEY]) {
          savedTotalBudgetMinutes = Number(changes[TOTAL_BUDGET_KEY].newValue ?? 0);
          totalBudgetSelect.value = String(savedTotalBudgetMinutes);
          updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
          updateStreakBadge(cachedHourlyUsage, savedDayStartHour);
        }
        if (changes[SHORTS_GATE_KEY]) {
          savedShortsGateEnabled = Boolean(changes[SHORTS_GATE_KEY].newValue);
          if (shortsGateCheckbox) {
            shortsGateCheckbox.checked = savedShortsGateEnabled;
          }
        }
        if (changes[SHORTS_GATE_SECONDS_KEY]) {
          savedShortsGateSeconds = normalizeGateSeconds(changes[SHORTS_GATE_SECONDS_KEY].newValue);
          if (shortsGateSecondsInput) {
            shortsGateSecondsInput.value = String(savedShortsGateSeconds);
          }
        }
        if (changes[KEEP_AUTOPLAY_OFF_KEY]) {
          savedKeepAutoplayOff = Boolean(changes[KEEP_AUTOPLAY_OFF_KEY].newValue);
          if (keepAutoplayOffCheckbox) {
            keepAutoplayOffCheckbox.checked = savedKeepAutoplayOff;
          }
        }
        if (changes[WIND_DOWN_ENABLED_KEY]) {
          savedWindDownEnabled = Boolean(changes[WIND_DOWN_ENABLED_KEY].newValue);
          if (keepAutoplayOffCheckbox) {
    keepAutoplayOffCheckbox.addEventListener('change', () => {
      savedKeepAutoplayOff = keepAutoplayOffCheckbox.checked;
      chrome.storage.local.set({ [KEEP_AUTOPLAY_OFF_KEY]: savedKeepAutoplayOff });
    });
  }

  if (windDownCheckbox) {
            windDownCheckbox.checked = savedWindDownEnabled;
          }
        }
        if (changes[WIND_DOWN_GRAYSCALE_KEY]) {
          savedWindDownGrayscale = Boolean(changes[WIND_DOWN_GRAYSCALE_KEY].newValue);
          if (windDownGrayscaleCheckbox) {
            windDownGrayscaleCheckbox.checked = savedWindDownGrayscale;
          }
        }
        if (changes[WIND_DOWN_START_KEY]) {
          savedWindDownStartHour = Number(changes[WIND_DOWN_START_KEY].newValue ?? 23);
          if (windDownStartSelect) {
            windDownStartSelect.value = String(savedWindDownStartHour);
          }
        }
        if (changes[WIND_DOWN_END_KEY]) {
          savedWindDownEndHour = Number(changes[WIND_DOWN_END_KEY].newValue ?? 7);
          if (windDownEndSelect) {
            windDownEndSelect.value = String(savedWindDownEndHour);
          }
        }
        if (changes[SHORTS_BUDGET_KEY]) {
          savedShortsBudgetMinutes = Number(changes[SHORTS_BUDGET_KEY].newValue ?? 0);
          shortsBudgetSelect.value = String(savedShortsBudgetMinutes);
          updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
        }
        if (changes[SHORTS_COUNT_BUDGET_KEY]) {
          savedShortsCountBudget = Number(changes[SHORTS_COUNT_BUDGET_KEY].newValue ?? 0);
          shortsCountBudgetSelect.value = String(savedShortsCountBudget);
          updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
        }
      } else if (area === 'sync') {
        if (changes[HIDE_SHORTS_KEY]) {
          savedHideShorts = Boolean(changes[HIDE_SHORTS_KEY].newValue);
          hideShortsCheckbox.checked = savedHideShorts;
        }
        if (changes[HIDE_FUNDRAISER_KEY]) {
          savedHideFundraiser = Boolean(changes[HIDE_FUNDRAISER_KEY].newValue);
          if (hideFundraiserCheckbox) {
            hideFundraiserCheckbox.checked = savedHideFundraiser;
          }
        }
        if (changes[AUTO_EXPAND_KEY]) {
          savedAutoExpand = Boolean(changes[AUTO_EXPAND_KEY].newValue);
          autoExpandCheckbox.checked = savedAutoExpand;
        }
        if (changes[THEME_KEY]) {
          savedTheme = normalizeTheme(changes[THEME_KEY].newValue);
          updateThemeUI(savedTheme);
        }
      }
    });
  }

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
        chrome.storage.local.set({ [OVERLAY_MODE_KEY]: nextOverlay });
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
      });
    }
  });

  breakSelect.addEventListener('change', () => {
    const nextMin = Number(breakSelect.value);
    if (nextMin !== savedBreakMinutes) {
      savedBreakMinutes = nextMin;
      chrome.storage.local.set({ [BREAK_MINUTES_KEY]: nextMin });
    }
  });

  totalBudgetSelect.addEventListener('change', () => {
    const nextMin = Number(totalBudgetSelect.value);
    if (nextMin !== savedTotalBudgetMinutes) {
      savedTotalBudgetMinutes = nextMin;
      updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
      chrome.storage.local.set({ [TOTAL_BUDGET_KEY]: nextMin });
    }
  });

  shortsBudgetSelect.addEventListener('change', () => {
    const nextMin = Number(shortsBudgetSelect.value);
    if (nextMin !== savedShortsBudgetMinutes) {
      savedShortsBudgetMinutes = nextMin;
      updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
      chrome.storage.local.set({ [SHORTS_BUDGET_KEY]: nextMin });
    }
  });

  shortsCountBudgetSelect.addEventListener('change', () => {
    const nextCount = Number(shortsCountBudgetSelect.value);
    if (nextCount !== savedShortsCountBudget) {
      savedShortsCountBudget = nextCount;
      updateTodaySummary(cachedHourlyUsage, savedDayStartHour);
      chrome.storage.local.set({ [SHORTS_COUNT_BUDGET_KEY]: nextCount });
    }
  });

  autoExpandCheckbox.addEventListener('change', () => {
    const nextAutoExpand = autoExpandCheckbox.checked;
    if (nextAutoExpand !== savedAutoExpand) {
      savedAutoExpand = nextAutoExpand;
      chrome.storage.sync.set({ [AUTO_EXPAND_KEY]: nextAutoExpand });
    }
  });

  hideShortsCheckbox.addEventListener('change', () => {
    const nextHideShorts = hideShortsCheckbox.checked;
    if (nextHideShorts !== savedHideShorts) {
      savedHideShorts = nextHideShorts;
      chrome.storage.sync.set({ [HIDE_SHORTS_KEY]: nextHideShorts });
    }
  });

  if (hideFundraiserCheckbox) {
    hideFundraiserCheckbox.addEventListener('change', () => {
      savedHideFundraiser = hideFundraiserCheckbox.checked;
      chrome.storage.sync.set({ [HIDE_FUNDRAISER_KEY]: savedHideFundraiser });
    });
  }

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

  function formatDetailedDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  }

  function sanitizeBucket(raw) {
    const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
    return {
      totalMs: num(raw && raw.totalMs),
      videoMs: num(raw && raw.videoMs),
      musicMs: num(raw && raw.musicMs),
      shortsMs: num(raw && raw.shortsMs),
      browseMs: num(raw && raw.browseMs),
      videosCount: num(raw && raw.videosCount),
      musicCount: num(raw && raw.musicCount),
      shortsCount: num(raw && raw.shortsCount),
    };
  }

  function showInfoBanner(message) {
    bannerText.textContent = message;
    bannerActions.hidden = activeYouTubeTabId === null;
    applyBanner.hidden = false;
  }

  function buildDetailedExportPayload(localRes, syncRes) {
    const startHour = Object.prototype.hasOwnProperty.call(localRes, DAY_START_HOUR_KEY)
      ? Number(localRes[DAY_START_HOUR_KEY])
      : savedDayStartHour;
    const hourlyUsage = localRes[HOURLY_USAGE_KEY] || {};
    const trackingSince = localRes[TRACKING_SINCE_KEY] || getYouTubeDayKey(Date.now(), startHour);

    const lifetime = {
      totalMs: 0,
      videoMs: 0,
      musicMs: 0,
      shortsMs: 0,
      browseMs: 0,
      videosCount: 0,
      musicCount: 0,
      shortsCount: 0,
    };
    const dailyMap = {};
    const sortedHourKeys = Object.keys(hourlyUsage).sort();

    for (const hk of sortedHourKeys) {
      const bucket = sanitizeBucket(hourlyUsage[hk]);
      lifetime.totalMs += bucket.totalMs;
      lifetime.videoMs += bucket.videoMs;
      lifetime.musicMs += bucket.musicMs;
      lifetime.shortsMs += bucket.shortsMs;
      lifetime.browseMs += bucket.browseMs;
      lifetime.videosCount += bucket.videosCount;
      lifetime.musicCount += bucket.musicCount;
      lifetime.shortsCount += bucket.shortsCount;

      const match = /^(\d{4}-\d{2}-\d{2})T(\d{2})$/.exec(hk);
      if (!match) {
        continue;
      }
      const [y, m, d] = match[1].split('-').map(Number);
      const hr = Number(match[2]);
      const ts = new Date(y, m - 1, d, hr, 0, 0, 0).getTime();
      const dayKey = getYouTubeDayKey(ts, startHour);

      if (!dailyMap[dayKey]) {
        dailyMap[dayKey] = {
          totalMs: 0,
          totalFormatted: '0s',
          videoMs: 0,
          musicMs: 0,
          shortsMs: 0,
          browseMs: 0,
          videosCount: 0,
          musicCount: 0,
          shortsCount: 0,
          hourlyBreakdown: {},
        };
      }
      const dayEntry = dailyMap[dayKey];
      dayEntry.totalMs += bucket.totalMs;
      dayEntry.videoMs += bucket.videoMs;
      dayEntry.musicMs += bucket.musicMs;
      dayEntry.shortsMs += bucket.shortsMs;
      dayEntry.browseMs += bucket.browseMs;
      dayEntry.videosCount += bucket.videosCount;
      dayEntry.musicCount += bucket.musicCount;
      dayEntry.shortsCount += bucket.shortsCount;
      dayEntry.totalFormatted = formatDetailedDuration(dayEntry.totalMs);
      dayEntry.hourlyBreakdown[hk] = {
        ...bucket,
        totalFormatted: formatDetailedDuration(bucket.totalMs),
      };
    }

    const activeDays = Object.values(dailyMap).filter((d) => d.totalMs > 0).length;
    const activeHours = sortedHourKeys.filter((k) => sanitizeBucket(hourlyUsage[k]).totalMs > 0).length;
    const manifest = chrome.runtime && chrome.runtime.getManifest ? chrome.runtime.getManifest() : null;

    return {
      schemaVersion: 3,
      app: 'YT Assistant',
      appVersion: manifest ? manifest.version : '2.8.0',
      exportedAt: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'local',
      dayStartHour: startHour,
      trackingSince,
      settings: {
        extensionEnabled: Object.prototype.hasOwnProperty.call(syncRes, EXT_ENABLED_KEY)
          ? Boolean(syncRes[EXT_ENABLED_KEY])
          : savedExtEnabled,
        sidebarMode: normalizeMode(syncRes[MODE_KEY] || savedMode),
        autoExpandDescription: Object.prototype.hasOwnProperty.call(syncRes, AUTO_EXPAND_KEY)
          ? Boolean(syncRes[AUTO_EXPAND_KEY])
          : savedAutoExpand,
        hideShorts: Object.prototype.hasOwnProperty.call(syncRes, HIDE_SHORTS_KEY)
          ? Boolean(syncRes[HIDE_SHORTS_KEY])
          : savedHideShorts,
        hideFundraiser: Object.prototype.hasOwnProperty.call(syncRes, HIDE_FUNDRAISER_KEY)
          ? Boolean(syncRes[HIDE_FUNDRAISER_KEY])
          : savedHideFundraiser,
        popupTheme: normalizeTheme(syncRes[THEME_KEY] || savedTheme),
        overlayMode: normalizeOverlayMode(localRes[OVERLAY_MODE_KEY] || savedOverlayMode),
        breakReminderMinutes: Object.prototype.hasOwnProperty.call(localRes, BREAK_MINUTES_KEY)
          ? Number(localRes[BREAK_MINUTES_KEY])
          : savedBreakMinutes,
        customBreakTasks: Object.prototype.hasOwnProperty.call(localRes, CUSTOM_BREAK_TASKS_KEY)
          ? normalizeCustomTasks(localRes[CUSTOM_BREAK_TASKS_KEY])
          : savedCustomBreakTasks,
        speedVideo: Object.prototype.hasOwnProperty.call(localRes, SPEED_VIDEO_KEY)
          ? normalizeSpeed(localRes[SPEED_VIDEO_KEY])
          : savedSpeedVideo,
        speedMusic: Object.prototype.hasOwnProperty.call(localRes, SPEED_MUSIC_KEY)
          ? normalizeSpeed(localRes[SPEED_MUSIC_KEY])
          : savedSpeedMusic,
        speedShorts: Object.prototype.hasOwnProperty.call(localRes, SPEED_SHORTS_KEY)
          ? normalizeSpeed(localRes[SPEED_SHORTS_KEY])
          : savedSpeedShorts,
        totalBudgetMinutes: Object.prototype.hasOwnProperty.call(localRes, TOTAL_BUDGET_KEY)
          ? Number(localRes[TOTAL_BUDGET_KEY])
          : savedTotalBudgetMinutes,
        shortsBudgetMinutes: Object.prototype.hasOwnProperty.call(localRes, SHORTS_BUDGET_KEY)
          ? Number(localRes[SHORTS_BUDGET_KEY])
          : savedShortsBudgetMinutes,
        shortsCountBudget: Object.prototype.hasOwnProperty.call(localRes, SHORTS_COUNT_BUDGET_KEY)
          ? Number(localRes[SHORTS_COUNT_BUDGET_KEY])
          : savedShortsCountBudget,
        shortsGateEnabled: Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_KEY)
          ? Boolean(localRes[SHORTS_GATE_KEY])
          : savedShortsGateEnabled,
        shortsGateSeconds: Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_SECONDS_KEY)
          ? normalizeGateSeconds(localRes[SHORTS_GATE_SECONDS_KEY])
          : savedShortsGateSeconds,
        keepAutoplayOff: Object.prototype.hasOwnProperty.call(localRes, KEEP_AUTOPLAY_OFF_KEY)
          ? Boolean(localRes[KEEP_AUTOPLAY_OFF_KEY])
          : savedKeepAutoplayOff,
        windDownEnabled: Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_ENABLED_KEY)
          ? Boolean(localRes[WIND_DOWN_ENABLED_KEY])
          : savedWindDownEnabled,
        windDownStartHour: Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_START_KEY)
          ? Number(localRes[WIND_DOWN_START_KEY])
          : savedWindDownStartHour,
        windDownEndHour: Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_END_KEY)
          ? Number(localRes[WIND_DOWN_END_KEY])
          : savedWindDownEndHour,
        windDownGrayscale: Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_GRAYSCALE_KEY)
          ? Boolean(localRes[WIND_DOWN_GRAYSCALE_KEY])
          : savedWindDownGrayscale,
        dayStartHour: startHour,
      },
      summary: {
        ...lifetime,
        totalFormatted: formatDetailedDuration(lifetime.totalMs),
        activeDays,
        activeHours,
        averageDailyMs: activeDays > 0 ? Math.round(lifetime.totalMs / activeDays) : 0,
        averageDailyFormatted: formatDetailedDuration(activeDays > 0 ? Math.round(lifetime.totalMs / activeDays) : 0),
      },
      dailySummary: dailyMap,
      currentSession: localRes[CURRENT_SESSION_KEY] || null,
      breakState: localRes[BREAK_STATE_KEY] || null,
      hourlyUsage,
    };
  }

  exportBtn.addEventListener('click', () => {
    chrome.storage.local.get(
      [
        HOURLY_USAGE_KEY,
        DAY_START_HOUR_KEY,
        TRACKING_SINCE_KEY,
        CURRENT_SESSION_KEY,
        BREAK_STATE_KEY,
        OVERLAY_MODE_KEY,
        BREAK_MINUTES_KEY,
        TOTAL_BUDGET_KEY,
        SHORTS_BUDGET_KEY,
        SHORTS_COUNT_BUDGET_KEY,
      ],
      (localRes) => {
        chrome.storage.sync.get([EXT_ENABLED_KEY, MODE_KEY, AUTO_EXPAND_KEY, HIDE_SHORTS_KEY, THEME_KEY], (syncRes) => {
          const payload = buildDetailedExportPayload(localRes || {}, syncRes || {});
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `yt-assistant-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showInfoBanner(`Exported ${payload.summary.totalFormatted} across ${payload.summary.activeDays} active day(s).`);
        });
      }
    );
  });

  importBtn.addEventListener('click', () => {
    importFileInput.value = '';
    importFileInput.click();
  });

  importFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON structure');
        }

        const incomingHourly =
          parsed.hourlyUsage && typeof parsed.hourlyUsage === 'object' ? parsed.hourlyUsage : null;
        if (!incomingHourly) {
          throw new Error('Missing hourlyUsage data');
        }

        chrome.storage.local.get([HOURLY_USAGE_KEY, TRACKING_SINCE_KEY, DAY_START_HOUR_KEY], (existing) => {
          const merged = { ...(existing[HOURLY_USAGE_KEY] || {}) };
          let importedHours = 0;

          for (const [hk, rawBucket] of Object.entries(incomingHourly)) {
            if (!/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(hk) || !rawBucket || typeof rawBucket !== 'object') {
              continue;
            }
            const clean = sanitizeBucket(rawBucket);
            const prev = sanitizeBucket(merged[hk]);
            merged[hk] = {
              totalMs: Math.max(prev.totalMs, clean.totalMs),
              videoMs: Math.max(prev.videoMs, clean.videoMs),
              musicMs: Math.max(prev.musicMs, clean.musicMs),
              shortsMs: Math.max(prev.shortsMs, clean.shortsMs),
              browseMs: Math.max(prev.browseMs, clean.browseMs),
              videosCount: Math.max(prev.videosCount, clean.videosCount),
              musicCount: Math.max(prev.musicCount, clean.musicCount),
              shortsCount: Math.max(prev.shortsCount, clean.shortsCount),
            };
            importedHours += 1;
          }

          if (importedHours === 0) {
            showInfoBanner('No valid hourly usage records found in that file.');
            return;
          }

          const existingSince = existing[TRACKING_SINCE_KEY];
          const incomingSince = typeof parsed.trackingSince === 'string' ? parsed.trackingSince : '';
          let nextSince = existingSince || incomingSince || getYouTubeDayKey(Date.now(), savedDayStartHour);
          if (existingSince && incomingSince && incomingSince < existingSince) {
            nextSince = incomingSince;
          }

          const localUpdate = {
            [HOURLY_USAGE_KEY]: merged,
            [TRACKING_SINCE_KEY]: nextSince,
          };

          if (parsed.settings && typeof parsed.settings === 'object') {
            if (Number.isInteger(Number(parsed.settings.dayStartHour))) {
              savedDayStartHour = Number(parsed.settings.dayStartHour);
              dayStartSelect.value = String(savedDayStartHour);
              localUpdate[DAY_START_HOUR_KEY] = savedDayStartHour;
            }
            if (parsed.settings.overlayMode) {
              savedOverlayMode = normalizeOverlayMode(parsed.settings.overlayMode);
              updateOverlayUI(savedOverlayMode);
              localUpdate[OVERLAY_MODE_KEY] = savedOverlayMode;
            }
            if (Number.isFinite(Number(parsed.settings.breakReminderMinutes))) {
              savedBreakMinutes = Number(parsed.settings.breakReminderMinutes);
              breakSelect.value = String(savedBreakMinutes);
              localUpdate[BREAK_MINUTES_KEY] = savedBreakMinutes;
            }
            if (Array.isArray(parsed.settings.customBreakTasks)) {
              savedCustomBreakTasks = normalizeCustomTasks(parsed.settings.customBreakTasks);
              renderCustomTasks();
              localUpdate[CUSTOM_BREAK_TASKS_KEY] = savedCustomBreakTasks;
            }
            if (Number.isFinite(Number(parsed.settings.speedVideo))) {
              savedSpeedVideo = normalizeSpeed(parsed.settings.speedVideo);
              if (speedVideoInput) {
                speedVideoInput.value = String(savedSpeedVideo);
              }
              localUpdate[SPEED_VIDEO_KEY] = savedSpeedVideo;
            }
            if (Number.isFinite(Number(parsed.settings.speedMusic))) {
              savedSpeedMusic = normalizeSpeed(parsed.settings.speedMusic);
              if (speedMusicInput) {
                speedMusicInput.value = String(savedSpeedMusic);
              }
              localUpdate[SPEED_MUSIC_KEY] = savedSpeedMusic;
            }
            if (Number.isFinite(Number(parsed.settings.speedShorts))) {
              savedSpeedShorts = normalizeSpeed(parsed.settings.speedShorts);
              if (speedShortsInput) {
                speedShortsInput.value = String(savedSpeedShorts);
              }
              localUpdate[SPEED_SHORTS_KEY] = savedSpeedShorts;
            }
            if (Number.isFinite(Number(parsed.settings.totalBudgetMinutes))) {
              savedTotalBudgetMinutes = Number(parsed.settings.totalBudgetMinutes);
              totalBudgetSelect.value = String(savedTotalBudgetMinutes);
              localUpdate[TOTAL_BUDGET_KEY] = savedTotalBudgetMinutes;
            }
            if (Number.isFinite(Number(parsed.settings.shortsBudgetMinutes))) {
              savedShortsBudgetMinutes = Number(parsed.settings.shortsBudgetMinutes);
              shortsBudgetSelect.value = String(savedShortsBudgetMinutes);
              localUpdate[SHORTS_BUDGET_KEY] = savedShortsBudgetMinutes;
            }
            if (Number.isFinite(Number(parsed.settings.shortsCountBudget))) {
              savedShortsCountBudget = Number(parsed.settings.shortsCountBudget);
              shortsCountBudgetSelect.value = String(savedShortsCountBudget);
              localUpdate[SHORTS_COUNT_BUDGET_KEY] = savedShortsCountBudget;
            }
            if (typeof parsed.settings.hideFundraiser === 'boolean') {
              savedHideFundraiser = parsed.settings.hideFundraiser;
              if (hideFundraiserCheckbox) {
                hideFundraiserCheckbox.checked = savedHideFundraiser;
              }
              chrome.storage.sync.set({ [HIDE_FUNDRAISER_KEY]: savedHideFundraiser });
            }
            if (typeof parsed.settings.shortsGateEnabled === 'boolean') {
              savedShortsGateEnabled = parsed.settings.shortsGateEnabled;
              if (shortsGateCheckbox) {
                shortsGateCheckbox.checked = savedShortsGateEnabled;
              }
              localUpdate[SHORTS_GATE_KEY] = savedShortsGateEnabled;
            }
            if (Number.isFinite(Number(parsed.settings.shortsGateSeconds))) {
              savedShortsGateSeconds = normalizeGateSeconds(parsed.settings.shortsGateSeconds);
              if (shortsGateSecondsInput) {
                shortsGateSecondsInput.value = String(savedShortsGateSeconds);
              }
              localUpdate[SHORTS_GATE_SECONDS_KEY] = savedShortsGateSeconds;
            }
            if (typeof parsed.settings.keepAutoplayOff === 'boolean') {
              savedKeepAutoplayOff = parsed.settings.keepAutoplayOff;
              if (keepAutoplayOffCheckbox) {
                keepAutoplayOffCheckbox.checked = savedKeepAutoplayOff;
              }
              localUpdate[KEEP_AUTOPLAY_OFF_KEY] = savedKeepAutoplayOff;
            }
            if (typeof parsed.settings.windDownEnabled === 'boolean') {
              savedWindDownEnabled = parsed.settings.windDownEnabled;
              if (keepAutoplayOffCheckbox) {
    keepAutoplayOffCheckbox.addEventListener('change', () => {
      savedKeepAutoplayOff = keepAutoplayOffCheckbox.checked;
      chrome.storage.local.set({ [KEEP_AUTOPLAY_OFF_KEY]: savedKeepAutoplayOff });
    });
  }

  if (windDownCheckbox) {
                windDownCheckbox.checked = savedWindDownEnabled;
              }
              localUpdate[WIND_DOWN_ENABLED_KEY] = savedWindDownEnabled;
            }
            if (Number.isInteger(Number(parsed.settings.windDownStartHour))) {
              savedWindDownStartHour = Number(parsed.settings.windDownStartHour) % 24;
              if (windDownStartSelect) {
                windDownStartSelect.value = String(savedWindDownStartHour);
              }
              localUpdate[WIND_DOWN_START_KEY] = savedWindDownStartHour;
            }
            if (Number.isInteger(Number(parsed.settings.windDownEndHour))) {
              savedWindDownEndHour = Number(parsed.settings.windDownEndHour) % 24;
              if (windDownEndSelect) {
                windDownEndSelect.value = String(savedWindDownEndHour);
              }
              localUpdate[WIND_DOWN_END_KEY] = savedWindDownEndHour;
            }
            if (typeof parsed.settings.windDownGrayscale === 'boolean') {
              savedWindDownGrayscale = parsed.settings.windDownGrayscale;
              if (windDownGrayscaleCheckbox) {
                windDownGrayscaleCheckbox.checked = savedWindDownGrayscale;
              }
              localUpdate[WIND_DOWN_GRAYSCALE_KEY] = savedWindDownGrayscale;
            }
          } else if (Number.isInteger(Number(parsed.dayStartHour))) {
            savedDayStartHour = Number(parsed.dayStartHour);
            dayStartSelect.value = String(savedDayStartHour);
            localUpdate[DAY_START_HOUR_KEY] = savedDayStartHour;
          }

          chrome.storage.local.remove([LAST_RESET_AT_KEY], () => {
            chrome.storage.local.set(localUpdate, () => {
              updateTodaySummary(merged, savedDayStartHour);
              showInfoBanner(`Imported ${importedHours} hour bucket(s) into local storage.`);
            });
          });
        });
      } catch {
        showInfoBanner('Could not import file. Please select a valid YT Assistant JSON backup.');
      }
    };
    reader.readAsText(file);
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

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  }
  renderBuiltinTasks();

  function bindSpeedInput(inputEl, key, setter) {
    if (!inputEl) {
      return;
    }
    const commit = () => {
      const normalized = normalizeSpeed(inputEl.value);
      inputEl.value = String(normalized);
      setter(normalized);
      chrome.storage.local.set({ [key]: normalized });
    };
    inputEl.addEventListener('change', commit);
    inputEl.addEventListener('blur', commit);
  }

  bindSpeedInput(speedVideoInput, SPEED_VIDEO_KEY, (v) => { savedSpeedVideo = v; });
  bindSpeedInput(speedMusicInput, SPEED_MUSIC_KEY, (v) => { savedSpeedMusic = v; });
  bindSpeedInput(speedShortsInput, SPEED_SHORTS_KEY, (v) => { savedSpeedShorts = v; });

  function addCustomTask() {
    if (!customTaskInput || savedCustomBreakTasks.length >= MAX_CUSTOM_BREAK_TASKS) {
      return;
    }
    const text = customTaskInput.value.trim().slice(0, 120);
    if (!text) {
      return;
    }
    savedCustomBreakTasks = [...savedCustomBreakTasks, text].slice(0, MAX_CUSTOM_BREAK_TASKS);
    customTaskInput.value = '';
    chrome.storage.local.set({ [CUSTOM_BREAK_TASKS_KEY]: savedCustomBreakTasks });
    renderCustomTasks();
  }

  if (customTaskInput) {
    customTaskInput.addEventListener('input', updateTaskAddButtonState);
    customTaskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustomTask();
      }
    });
  }

  if (customTaskAddBtn) {
    customTaskAddBtn.addEventListener('click', addCustomTask);
  }

  if (shortsGateCheckbox) {
    shortsGateCheckbox.addEventListener('change', () => {
      savedShortsGateEnabled = shortsGateCheckbox.checked;
      chrome.storage.local.set({ [SHORTS_GATE_KEY]: savedShortsGateEnabled });
    });
  }

  if (shortsGateSecondsInput) {
    const commitGateSeconds = () => {
      savedShortsGateSeconds = normalizeGateSeconds(shortsGateSecondsInput.value);
      shortsGateSecondsInput.value = String(savedShortsGateSeconds);
      chrome.storage.local.set({ [SHORTS_GATE_SECONDS_KEY]: savedShortsGateSeconds });
    };
    shortsGateSecondsInput.addEventListener('change', commitGateSeconds);
    shortsGateSecondsInput.addEventListener('blur', commitGateSeconds);
  }

  if (keepAutoplayOffCheckbox) {
    keepAutoplayOffCheckbox.addEventListener('change', () => {
      savedKeepAutoplayOff = keepAutoplayOffCheckbox.checked;
      chrome.storage.local.set({ [KEEP_AUTOPLAY_OFF_KEY]: savedKeepAutoplayOff });
    });
  }

  if (windDownCheckbox) {
    windDownCheckbox.addEventListener('change', () => {
      savedWindDownEnabled = windDownCheckbox.checked;
      chrome.storage.local.set({ [WIND_DOWN_ENABLED_KEY]: savedWindDownEnabled });
    });
  }

  if (windDownGrayscaleCheckbox) {
    windDownGrayscaleCheckbox.addEventListener('change', () => {
      savedWindDownGrayscale = windDownGrayscaleCheckbox.checked;
      chrome.storage.local.set({ [WIND_DOWN_GRAYSCALE_KEY]: savedWindDownGrayscale });
    });
  }

  if (windDownStartSelect) {
    windDownStartSelect.addEventListener('change', () => {
      savedWindDownStartHour = Number(windDownStartSelect.value);
      chrome.storage.local.set({ [WIND_DOWN_START_KEY]: savedWindDownStartHour });
    });
  }

  if (windDownEndSelect) {
    windDownEndSelect.addEventListener('change', () => {
      savedWindDownEndHour = Number(windDownEndSelect.value);
      chrome.storage.local.set({ [WIND_DOWN_END_KEY]: savedWindDownEndHour });
    });
  }

  dismissBtn.addEventListener('click', () => {
    applyBanner.hidden = true;
  });
})();
