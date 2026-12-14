(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const HOURLY_USAGE_KEY = 'ytHourlyUsage';
  const LEGACY_USAGE_DAYS_KEY = 'ytUsageDays';
  const CURRENT_SESSION_KEY = 'ytCurrentSession';
  const TRACKING_SINCE_KEY = 'ytTrackingSince';
  const DAY_START_HOUR_KEY = 'ytDayStartHour';
  const OVERLAY_MODE_KEY = 'ytOverlayMode';
  const FLOATING_POS_KEY = 'ytFloatingPos';
  const BREAK_MINUTES_KEY = 'ytBreakReminderMinutes';
  const BREAK_STATE_KEY = 'ytBreakState';
  const LAST_TICK_AT_KEY = 'ytLastGlobalTickAt';
  const LAST_RESET_AT_KEY = 'ytLastResetAt';
  const BACKUP_STORAGE_KEY = 'ytAssistUsageBackupV1';

  const SESSION_GAP_MS = 15 * 60 * 1000;
  const IDLE_STOP_MS = 30 * 1000;
  const TICK_INTERVAL_MS = 1000;
  const FLUSH_INTERVAL_MS = 4000;

  const PILL_ID = 'yt-assist-pill';
  const POPOVER_ID = 'yt-assist-popover';
  const BREAK_MODAL_ID = 'yt-assist-break-modal';

  let extensionEnabled = true;
  let dayStartHour = 9;
  let overlayMode = 'masthead'; // 'masthead' | 'floating' | 'off'
  let floatingPos = null;
  let suppressNextPillClick = false;
  let breakReminderMinutes = 60;
  let isPopoverOpen = false;
  let hiddenInFullscreen = false;

  let hourlyUsage = {};
  let trackingSince = '';
  let currentSession = null;
  let breakState = { elapsedMs: 0, lastTickAt: Date.now() };
  let pendingDelta = createEmptyBucket();
  let lastFlushAt = Date.now();
  let lastInteractionAt = Date.now();
  let lastCountedUrl = '';
  let tickTimer = null;
  let pausedVideosByReminder = [];
  let isBreakModalOpen = false;

  function createEmptyBucket() {
    return {
      totalMs: 0,
      videoMs: 0,
      shortsMs: 0,
      browseMs: 0,
      videosCount: 0,
      shortsCount: 0,
    };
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

  function getDayHourlySeries(dayStartDate) {
    const series = [];
    for (let i = 0; i < 24; i += 1) {
      const slot = new Date(dayStartDate.getTime() + i * 3600 * 1000);
      const hk = getHourKey(slot.getTime());
      const stored = hourlyUsage[hk] || createEmptyBucket();
      const bucket = { ...createEmptyBucket(), ...stored };
      if (hk === getHourKey(Date.now())) {
        addBucket(bucket, pendingDelta);
      }
      series.push({ hour: slot.getHours(), key: hk, ...bucket });
    }
    return series;
  }

  function sumDaySeries(series) {
    const total = createEmptyBucket();
    for (const item of series) {
      addBucket(total, item);
    }
    return total;
  }

  function getSurfaceType() {
    const path = window.location.pathname;
    if (path.startsWith('/shorts/')) {
      return 'shorts';
    }
    if (path === '/watch') {
      return 'video';
    }
    return 'browse';
  }

  function getCanonicalMediaKey() {
    const path = window.location.pathname;
    if (path.startsWith('/shorts/')) {
      return `shorts:${path.split('/')[2] || path}`;
    }
    if (path === '/watch') {
      const v = new URLSearchParams(window.location.search).get('v');
      return v ? `video:${v}` : '';
    }
    return '';
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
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

  function formatHourLabel(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:00 ${suffix}`;
  }

  function formatCompactHour(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    const suffix = h >= 12 ? 'p' : 'a';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${suffix}`;
  }

  function formatSinceDate(dateKey) {
    if (!dateKey) {
      return 'today';
    }
    const parts = dateKey.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return dateKey;
    }
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function addBucket(target, delta) {
    target.totalMs += delta.totalMs;
    target.videoMs += delta.videoMs;
    target.shortsMs += delta.shortsMs;
    target.browseMs += delta.browseMs;
    target.videosCount += delta.videosCount;
    target.shortsCount += delta.shortsCount;
  }

  function hasPendingDelta() {
    return (
      pendingDelta.totalMs > 0 ||
      pendingDelta.videosCount > 0 ||
      pendingDelta.shortsCount > 0
    );
  }

  function getDisplayTodaySeries() {
    return getDayHourlySeries(getYouTubeDayStartDate(Date.now(), dayStartHour));
  }

  function getDisplaySessionStats() {
    const now = Date.now();
    const base =
      currentSession && now - currentSession.lastActiveAt <= SESSION_GAP_MS
        ? { ...createEmptyBucket(), ...currentSession }
        : { ...createEmptyBucket(), startedAt: now, lastActiveAt: now };
    addBucket(base, pendingDelta);
    return base;
  }

  function getTrendStats(todayTotalMs) {
    const now = Date.now();
    const todayStart = getYouTubeDayStartDate(now, dayStartHour);
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 3600 * 1000);
    const yesterdayTotalMs = sumDaySeries(getDayHourlySeries(yesterdayStart)).totalMs;

    let sum7dMs = todayTotalMs > 0 ? todayTotalMs : 0;
    let daysWithData = todayTotalMs > 0 ? 1 : 0;

    for (let i = 1; i < 7; i += 1) {
      const dStart = new Date(todayStart.getTime() - i * 24 * 3600 * 1000);
      const dayMs = sumDaySeries(getDayHourlySeries(dStart)).totalMs;
      if (dayMs > 0) {
        sum7dMs += dayMs;
        daysWithData += 1;
      }
    }

    const avg7dMs = daysWithData > 0 ? Math.round(sum7dMs / daysWithData) : 0;
    return {
      yesterdayTotalMs,
      avg7dMs,
    };
  }

  function recordMediaVisitIfNew() {
    const key = getCanonicalMediaKey();
    if (!key || key === lastCountedUrl) {
      return;
    }
    lastCountedUrl = key;
    if (key.startsWith('shorts:')) {
      pendingDelta.shortsCount += 1;
    } else if (key.startsWith('video:')) {
      pendingDelta.videosCount += 1;
    }
  }

  function saveLocalBackup(hours, since, session) {
    try {
      if (!hours || Object.keys(hours).length === 0) {
        return;
      }
      localStorage.setItem(
        BACKUP_STORAGE_KEY,
        JSON.stringify({
          hourlyUsage: hours,
          trackingSince: since || '',
          currentSession: session || null,
          savedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota or disabled localStorage errors
    }
  }

  function loadLocalBackup() {
    try {
      const raw = localStorage.getItem(BACKUP_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.hourlyUsage && typeof parsed.hourlyUsage === 'object') {
        return parsed;
      }
    } catch {
      // Ignore malformed backup
    }
    return null;
  }

  function clearLocalBackup() {
    try {
      localStorage.removeItem(BACKUP_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  function flushToLocalBackupSync() {
    if (!hasPendingDelta() && !currentSession) {
      return;
    }
    const now = Date.now();
    const hk = getHourKey(now);
    const hoursCopy = { ...hourlyUsage };
    if (hasPendingDelta()) {
      hoursCopy[hk] = { ...createEmptyBucket(), ...(hoursCopy[hk] || {}) };
      addBucket(hoursCopy[hk], pendingDelta);
    }
    const baseSession =
      currentSession && now - currentSession.lastActiveAt <= SESSION_GAP_MS
        ? { ...createEmptyBucket(), ...currentSession }
        : { ...createEmptyBucket(), startedAt: now, lastActiveAt: now };
    if (hasPendingDelta()) {
      addBucket(baseSession, pendingDelta);
      baseSession.lastActiveAt = now;
    }
    saveLocalBackup(hoursCopy, trackingSince, baseSession);
  }

  function flushUsage() {
    if (!hasPendingDelta()) {
      return;
    }
    if (!chrome.runtime || !chrome.runtime.id) {
      const now = Date.now();
      const hk = getHourKey(now);
      const delta = { ...pendingDelta };
      pendingDelta = createEmptyBucket();
      lastFlushAt = now;

      if (!hourlyUsage[hk]) {
        hourlyUsage[hk] = createEmptyBucket();
      }
      addBucket(hourlyUsage[hk], delta);

      if (!currentSession || now - currentSession.lastActiveAt > SESSION_GAP_MS) {
        currentSession = {
          ...createEmptyBucket(),
          startedAt: now,
          lastActiveAt: now,
        };
      }
      addBucket(currentSession, delta);
      currentSession.lastActiveAt = now;

      if (!breakState || now - breakState.lastTickAt > SESSION_GAP_MS) {
        breakState = { elapsedMs: 0, lastTickAt: now };
      }
      breakState.elapsedMs += delta.totalMs;
      breakState.lastTickAt = now;

      saveLocalBackup(hourlyUsage, trackingSince, currentSession);
      renderOverlay();
      return;
    }
    const deltaToFlush = { ...pendingDelta };
    pendingDelta = createEmptyBucket();
    lastFlushAt = Date.now();

    try {
      chrome.storage.local.get(
        [HOURLY_USAGE_KEY, CURRENT_SESSION_KEY, TRACKING_SINCE_KEY, BREAK_STATE_KEY, LAST_TICK_AT_KEY],
        (result) => {
          if (chrome.runtime.lastError || !result || !chrome.runtime.id) {
            return;
          }
          const now = Date.now();
          const hours = result[HOURLY_USAGE_KEY] || {};
          const hourKey = getHourKey(now);

          if (!hours[hourKey]) {
            hours[hourKey] = createEmptyBucket();
          }

          // Guard against split-screen double counting of wall-clock ms
          const lastGlobal = Number(result[LAST_TICK_AT_KEY] || 0);
          const maxAllowedMs = lastGlobal > 0 ? Math.max(0, now - lastGlobal + 500) : deltaToFlush.totalMs;
          if (deltaToFlush.totalMs > maxAllowedMs && maxAllowedMs >= 0) {
            const ratio = deltaToFlush.totalMs > 0 ? maxAllowedMs / deltaToFlush.totalMs : 1;
            deltaToFlush.totalMs = Math.round(deltaToFlush.totalMs * ratio);
            deltaToFlush.videoMs = Math.round(deltaToFlush.videoMs * ratio);
            deltaToFlush.shortsMs = Math.round(deltaToFlush.shortsMs * ratio);
            deltaToFlush.browseMs = Math.round(deltaToFlush.browseMs * ratio);
          }

          addBucket(hours[hourKey], deltaToFlush);

          let session = result[CURRENT_SESSION_KEY];
          if (!session || now - session.lastActiveAt > SESSION_GAP_MS) {
            session = {
              ...createEmptyBucket(),
              startedAt: now,
              lastActiveAt: now,
            };
          }
          addBucket(session, deltaToFlush);
          session.lastActiveAt = now;

          let nextBreak = result[BREAK_STATE_KEY];
          if (!nextBreak || now - nextBreak.lastTickAt > SESSION_GAP_MS) {
            nextBreak = { elapsedMs: 0, lastTickAt: now };
          }
          nextBreak.elapsedMs += deltaToFlush.totalMs;
          nextBreak.lastTickAt = now;

          const since = result[TRACKING_SINCE_KEY] || getYouTubeDayKey(now, dayStartHour);

          hourlyUsage = hours;
          currentSession = session;
          breakState = nextBreak;
          trackingSince = since;

          chrome.storage.local.set({
            [HOURLY_USAGE_KEY]: hours,
            [CURRENT_SESSION_KEY]: session,
            [BREAK_STATE_KEY]: nextBreak,
            [TRACKING_SINCE_KEY]: since,
            [LAST_TICK_AT_KEY]: now,
          });
          saveLocalBackup(hours, since, session);
          renderOverlay();
        }
      );
    } catch {
      // Ignore if extension context invalidated
    }
  }

  function checkBreakReminder() {
    if (isBreakModalOpen || breakReminderMinutes <= 0) {
      return;
    }
    const now = Date.now();
    const activeBreakMs =
      (now - (breakState.lastTickAt || now) <= SESSION_GAP_MS ? breakState.elapsedMs : 0) +
      pendingDelta.totalMs;

    if (activeBreakMs >= breakReminderMinutes * 60 * 1000) {
      triggerBreakModal(activeBreakMs);
    }
  }

  function triggerBreakModal(elapsedMs) {
    isBreakModalOpen = true;
    pausedVideosByReminder = [];

    const videos = document.querySelectorAll('video');
    for (const v of videos) {
      if (!v.paused && !v.ended) {
        v.pause();
        pausedVideosByReminder.push(v);
      }
    }

    let modal = document.getElementById(BREAK_MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = BREAK_MODAL_ID;
      modal.className = 'yt-assist-break-backdrop';
      modal.innerHTML = `
        <div class="yt-assist-break-card" role="dialog" aria-modal="true" aria-labelledby="yt-assist-break-title">
          <div class="yt-assist-break-icon" aria-hidden="true">☕</div>
          <h2 id="yt-assist-break-title" class="yt-assist-break-title">Time for a break</h2>
          <p id="yt-assist-break-msg" class="yt-assist-break-msg"></p>
          <button type="button" id="yt-assist-break-ok" class="yt-assist-break-ok">OK</button>
        </div>
      `;
      modal.querySelector('#yt-assist-break-ok').addEventListener('click', dismissBreakModal);
    }

    modal.querySelector('#yt-assist-break-msg').textContent =
      `You've spent ${formatShortDuration(elapsedMs)} on YouTube. Take a quick break, then click OK to resume.`;

    const host = document.fullscreenElement || document.body;
    if (host && modal.parentElement !== host) {
      host.appendChild(modal);
    }
  }

  function dismissBreakModal() {
    const modal = document.getElementById(BREAK_MODAL_ID);
    if (modal) {
      modal.remove();
    }
    isBreakModalOpen = false;
    breakState = { elapsedMs: 0, lastTickAt: Date.now() };

    try {
      chrome.storage.local.set({ [BREAK_STATE_KEY]: breakState });
    } catch {
      // Ignore
    }

    for (const v of pausedVideosByReminder) {
      if (v.isConnected && v.paused) {
        v.play().catch(() => {});
      }
    }
    pausedVideosByReminder = [];
  }

  function removeOverlay() {
    const pill = document.getElementById(PILL_ID);
    if (pill) {
      pill.remove();
    }
    const pop = document.getElementById(POPOVER_ID);
    if (pop) {
      pop.remove();
    }
  }

  function ensurePopover() {
    let pop = document.getElementById(POPOVER_ID);
    if (!pop) {
      pop = document.createElement('div');
      pop.id = POPOVER_ID;
      pop.className = 'yt-assist-popover';
      pop.innerHTML = `
        <div class="yt-assist-pop-header">
          <div class="yt-assist-pop-title-row">
            <span class="yt-assist-pop-title">YT Assistant</span>
            <span class="yt-assist-pop-badge" id="yt-assist-day-label">From 9:00 AM</span>
          </div>
          <button type="button" class="yt-assist-pop-close" id="yt-assist-pop-close" aria-label="Close">✕</button>
        </div>
        <div class="yt-assist-grid">
          <div class="yt-assist-col">
            <div class="yt-assist-col-title">Current Session</div>
            <div class="yt-assist-stat"><span>Total</span><strong id="yt-a-sess-total">0s</strong></div>
            <div class="yt-assist-stat"><span>Videos</span><strong id="yt-a-sess-video">0s</strong></div>
            <div class="yt-assist-stat"><span>Shorts</span><strong id="yt-a-sess-shorts">0s</strong></div>
            <div class="yt-assist-stat"><span>Browsing</span><strong id="yt-a-sess-browse">0s</strong></div>
          </div>
          <div class="yt-assist-col">
            <div class="yt-assist-col-title">Today</div>
            <div class="yt-assist-stat"><span>Total</span><strong id="yt-a-day-total">0s</strong></div>
            <div class="yt-assist-stat"><span>Videos</span><strong id="yt-a-day-video">0s</strong></div>
            <div class="yt-assist-stat"><span>Shorts</span><strong id="yt-a-day-shorts">0s</strong></div>
            <div class="yt-assist-stat"><span>Browsing</span><strong id="yt-a-day-browse">0s</strong></div>
          </div>
        </div>
        <div class="yt-assist-chart-wrap">
          <div class="yt-assist-chart-header">
            <span>Daily Activity</span>
            <span id="yt-a-chart-peak">Peak 0m</span>
          </div>
          <div class="yt-assist-chart" id="yt-a-chart-bars"></div>
          <div class="yt-assist-chart-axis" id="yt-a-chart-axis"></div>
        </div>
        <div class="yt-assist-trends">
          <span>Yesterday: <strong id="yt-a-yesterday">0s</strong></span>
          <span>7d Avg: <strong id="yt-a-avg7">0s</strong></span>
          <span id="yt-a-since">Tracking since today</span>
        </div>
      `;
      pop.querySelector('#yt-assist-pop-close').addEventListener('click', () => {
        isPopoverOpen = false;
        renderOverlay();
      });
    }

    const host = document.fullscreenElement || document.body;
    if (host && pop.parentElement !== host) {
      host.appendChild(pop);
    }
    return pop;
  }

  function renderChart(pop, series) {
    const barsEl = pop.querySelector('#yt-a-chart-bars');
    const axisEl = pop.querySelector('#yt-a-chart-axis');
    const peakEl = pop.querySelector('#yt-a-chart-peak');
    if (!barsEl || !axisEl) {
      return;
    }

    let maxMs = 0;
    for (const item of series) {
      if (item.totalMs > maxMs) {
        maxMs = item.totalMs;
      }
    }
    peakEl.textContent = `Peak ${formatShortDuration(maxMs)}`;

    if (barsEl.childElementCount !== 24) {
      barsEl.innerHTML = '';
      for (let i = 0; i < 24; i += 1) {
        const bar = document.createElement('div');
        bar.className = 'yt-assist-bar';
        const shortsSeg = document.createElement('div');
        shortsSeg.className = 'yt-assist-bar-shorts';
        const videoSeg = document.createElement('div');
        videoSeg.className = 'yt-assist-bar-video';
        bar.appendChild(shortsSeg);
        bar.appendChild(videoSeg);
        barsEl.appendChild(bar);
      }
    }

    const scaleMax = Math.max(maxMs, 60 * 1000);
    const barNodes = barsEl.children;
    for (let i = 0; i < 24; i += 1) {
      const item = series[i];
      const bar = barNodes[i];
      const totalPct = item.totalMs > 0 ? Math.max(8, Math.round((item.totalMs / scaleMax) * 100)) : 4;
      const shortsPct = item.totalMs > 0 ? Math.round((item.shortsMs / item.totalMs) * 100) : 0;
      bar.style.height = `${totalPct}%`;
      bar.classList.toggle('empty', item.totalMs === 0);
      bar.firstElementChild.style.height = `${shortsPct}%`;
      bar.lastElementChild.style.height = `${100 - shortsPct}%`;
      bar.title = `${formatHourLabel(item.hour)}: ${formatShortDuration(item.totalMs)} (Videos ${formatShortDuration(item.videoMs)} · Shorts ${formatShortDuration(item.shortsMs)})`;
    }

    axisEl.innerHTML = `
      <span>${formatCompactHour(series[0].hour)}</span>
      <span>${formatCompactHour(series[6].hour)}</span>
      <span>${formatCompactHour(series[12].hour)}</span>
      <span>${formatCompactHour(series[18].hour)}</span>
      <span>${formatCompactHour(series[23].hour)}</span>
    `;
  }

  function positionPopover(pill, pop) {
    const rect = pill.getBoundingClientRect();
    const popWidth = 370;
    let left = rect.right - popWidth;
    if (left < 12) {
      left = 12;
    }
    if (left + popWidth > window.innerWidth - 12) {
      left = window.innerWidth - popWidth - 12;
    }

    if (overlayMode === 'floating' && !document.fullscreenElement) {
      const openBelow = rect.top + rect.height / 2 < window.innerHeight / 2;
      pop.style.left = `${Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - popWidth - 12))}px`;
      if (openBelow) {
        pop.style.bottom = 'auto';
        pop.style.top = `${rect.bottom + 8}px`;
      } else {
        pop.style.top = 'auto';
        pop.style.bottom = `${window.innerHeight - rect.top + 8}px`;
      }
    } else {
      pop.style.left = `${left}px`;
      pop.style.bottom = 'auto';
      pop.style.top = `${rect.bottom + 8}px`;
    }
  }

  function buildPillMarkup() {
    return `
      <span class="yt-assist-metric" id="yt-a-hero-count-wrap" title="Videos & Shorts watched today">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="14" height="14" rx="2"></rect>
          <path d="M21 8v11a2 2 0 0 1-2 2H8"></path>
          <polygon points="9 9 14 12 9 15 9 9" fill="currentColor" stroke="none"></polygon>
        </svg>
        <span id="yt-a-hero-count">0</span>
      </span>
      <span class="yt-assist-sep"></span>
      <span class="yt-assist-metric" title="Overall YouTube time today">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9"></circle>
          <polyline points="12 7 12 12 15.5 14"></polyline>
        </svg>
        <span id="yt-a-hero-day">0s</span>
      </span>
      <span class="yt-assist-sep"></span>
      <span class="yt-assist-metric" title="Current session time">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="13" r="8"></circle>
          <path d="M12 9v4l2.5 1.5"></path>
          <path d="M9 2h6"></path>
        </svg>
        <span id="yt-a-hero-sess">0s</span>
      </span>
      <span class="yt-assist-fs-hide" id="yt-a-fs-hide" role="button" tabindex="0" title="Hide until exiting full screen" aria-label="Hide in full screen">✕</span>
    `;
  }

  function applyFloatingPosition(pill) {
    if (
      floatingPos &&
      typeof floatingPos.left === 'number' &&
      typeof floatingPos.top === 'number'
    ) {
      const width = pill.offsetWidth || 180;
      const height = pill.offsetHeight || 40;
      const left = Math.min(Math.max(8, floatingPos.left), Math.max(8, window.innerWidth - width - 8));
      const top = Math.min(Math.max(8, floatingPos.top), Math.max(8, window.innerHeight - height - 8));
      pill.style.left = `${left}px`;
      pill.style.top = `${top}px`;
      pill.style.bottom = 'auto';
      pill.style.right = 'auto';
    } else {
      clearFloatingPosition(pill);
    }
  }

  function clearFloatingPosition(pill) {
    pill.style.left = '';
    pill.style.top = '';
    pill.style.bottom = '';
    pill.style.right = '';
  }

  function attachPillDrag(pill) {
    pill.addEventListener('pointerdown', (e) => {
      if (
        e.button !== 0 ||
        document.fullscreenElement ||
        !pill.classList.contains('yt-assist-floating') ||
        e.target.closest('#yt-a-fs-hide')
      ) {
        return;
      }

      const startX = e.clientX;
      const startY = e.clientY;
      const rect = pill.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;
      let dragging = false;

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 4) {
          dragging = true;
          pill.classList.add('yt-assist-dragging');
        }
        if (!dragging) {
          return;
        }
        const left = Math.min(Math.max(8, origLeft + dx), Math.max(8, window.innerWidth - rect.width - 8));
        const top = Math.min(Math.max(8, origTop + dy), Math.max(8, window.innerHeight - rect.height - 8));
        pill.style.left = `${left}px`;
        pill.style.top = `${top}px`;
        pill.style.bottom = 'auto';
        pill.style.right = 'auto';
        floatingPos = { left, top };

        if (isPopoverOpen) {
          const pop = document.getElementById(POPOVER_ID);
          if (pop && !pop.hidden) {
            positionPopover(pill, pop);
          }
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (dragging) {
          pill.classList.remove('yt-assist-dragging');
          suppressNextPillClick = true;
          if (chrome.runtime && chrome.runtime.id) {
            chrome.storage.local.set({ [FLOATING_POS_KEY]: floatingPos });
          }
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }

  function renderOverlay() {
    const fsEl = document.fullscreenElement;
    if (!extensionEnabled || overlayMode === 'off' || (fsEl && hiddenInFullscreen)) {
      removeOverlay();
      return;
    }

    let pill = document.getElementById(PILL_ID);
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = PILL_ID;
      pill.className = 'yt-assist-pill';
      pill.title = 'Click for YT Assistant session & daily stats';
      pill.innerHTML = buildPillMarkup();
      attachPillDrag(pill);

      pill.addEventListener('click', (e) => {
        if (suppressNextPillClick) {
          suppressNextPillClick = false;
          e.stopPropagation();
          return;
        }
        const hideBtn = e.target.closest('#yt-a-fs-hide');
        if (hideBtn) {
          e.stopPropagation();
          isPopoverOpen = false;
          if (document.fullscreenElement) {
            hiddenInFullscreen = true;
          } else {
            overlayMode = 'off';
            if (chrome.runtime && chrome.runtime.id) {
              chrome.storage.local.set({ [OVERLAY_MODE_KEY]: 'off' });
            }
          }
          renderOverlay();
          return;
        }
        e.stopPropagation();
        isPopoverOpen = !isPopoverOpen;
        renderOverlay();
      });
    }

    if (fsEl) {
      clearFloatingPosition(pill);
      pill.classList.add('yt-assist-fullscreen-pill');
      pill.classList.remove('yt-assist-floating');
      if (pill.parentElement !== fsEl) {
        fsEl.appendChild(pill);
      }
    } else if (overlayMode === 'masthead') {
      clearFloatingPosition(pill);
      pill.classList.remove('yt-assist-fullscreen-pill', 'yt-assist-floating');
      const mastheadEnd = document.querySelector('ytd-masthead #end');
      if (mastheadEnd) {
        if (pill.parentElement !== mastheadEnd) {
          mastheadEnd.insertBefore(pill, mastheadEnd.firstChild);
        }
      } else if (document.body) {
        pill.classList.add('yt-assist-floating');
        if (pill.parentElement !== document.body) {
          document.body.appendChild(pill);
        }
        applyFloatingPosition(pill);
      }
    } else {
      pill.classList.remove('yt-assist-fullscreen-pill');
      pill.classList.add('yt-assist-floating');
      if (document.body && pill.parentElement !== document.body) {
        document.body.appendChild(pill);
      }
      applyFloatingPosition(pill);
    }

    const hideBtnEl = pill.querySelector('#yt-a-fs-hide');
    if (hideBtnEl) {
      hideBtnEl.title = fsEl ? 'Hide until exiting full screen' : 'Hide overlay (keeps tracking)';
      hideBtnEl.setAttribute('aria-label', hideBtnEl.title);
    }

    const series = getDisplayTodaySeries();
    const today = sumDaySeries(series);
    const session = getDisplaySessionStats();
    const surface = getSurfaceType();

    const isShorts = surface === 'shorts';
    const heroCount = isShorts ? today.shortsCount : today.videosCount + today.shortsCount;
    const countWrap = pill.querySelector('#yt-a-hero-count-wrap');
    if (countWrap) {
      countWrap.title = isShorts ? 'Shorts watched today' : 'Videos & Shorts watched today';
    }

    pill.querySelector('#yt-a-hero-count').textContent = String(heroCount);
    pill.querySelector('#yt-a-hero-day').textContent = formatShortDuration(today.totalMs);
    pill.querySelector('#yt-a-hero-sess').textContent = formatShortDuration(session.totalMs);

    const existingPop = document.getElementById(POPOVER_ID);
    if (!isPopoverOpen) {
      if (existingPop) {
        existingPop.hidden = true;
      }
      return;
    }

    const pop = ensurePopover();
    pop.hidden = false;
    positionPopover(pill, pop);

    const trends = getTrendStats(today.totalMs);
    pop.querySelector('#yt-assist-day-label').textContent = `From ${formatHourLabel(dayStartHour)}`;

    pop.querySelector('#yt-a-sess-total').textContent = formatDuration(session.totalMs);
    pop.querySelector('#yt-a-sess-video').textContent = `${formatDuration(session.videoMs)} (${session.videosCount})`;
    pop.querySelector('#yt-a-sess-shorts').textContent = `${formatDuration(session.shortsMs)} (${session.shortsCount})`;
    pop.querySelector('#yt-a-sess-browse').textContent = formatDuration(session.browseMs);

    pop.querySelector('#yt-a-day-total').textContent = formatDuration(today.totalMs);
    pop.querySelector('#yt-a-day-video').textContent = `${formatDuration(today.videoMs)} (${today.videosCount})`;
    pop.querySelector('#yt-a-day-shorts').textContent = `${formatDuration(today.shortsMs)} (${today.shortsCount})`;
    pop.querySelector('#yt-a-day-browse').textContent = formatDuration(today.browseMs);

    renderChart(pop, series);

    pop.querySelector('#yt-a-yesterday').textContent = formatShortDuration(trends.yesterdayTotalMs);
    pop.querySelector('#yt-a-avg7').textContent = formatShortDuration(trends.avg7dMs);
    pop.querySelector('#yt-a-since').textContent = `Tracking since ${formatSinceDate(trackingSince)}`;
  }

  function isAnyVideoPlaying() {
    const videos = document.querySelectorAll('video');
    for (const v of videos) {
      if (!v.paused && !v.ended) {
        return true;
      }
    }
    return false;
  }

  function markUserActive() {
    lastInteractionAt = Date.now();
  }

  function startTracking() {
    recordMediaVisitIfNew();
    renderOverlay();

    if (tickTimer !== null) {
      return;
    }

    for (const evt of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove', 'scroll']) {
      document.addEventListener(evt, markUserActive, { passive: true });
    }
    window.addEventListener('focus', () => {
      markUserActive();
      renderOverlay();
    });

    tickTimer = setInterval(() => {
      if (!extensionEnabled || isBreakModalOpen) {
        return;
      }
      const now = Date.now();
      const isVisible = document.visibilityState === 'visible';
      const isPlaying = isAnyVideoPlaying();
      const isRecentlyActive = now - lastInteractionAt < IDLE_STOP_MS;

      if (isVisible && (isPlaying || isRecentlyActive)) {
        recordMediaVisitIfNew();
        const surface = getSurfaceType();
        pendingDelta.totalMs += TICK_INTERVAL_MS;
        if (surface === 'shorts') {
          pendingDelta.shortsMs += TICK_INTERVAL_MS;
        } else if (surface === 'video') {
          pendingDelta.videoMs += TICK_INTERVAL_MS;
        } else {
          pendingDelta.browseMs += TICK_INTERVAL_MS;
        }
        checkBreakReminder();
        renderOverlay();
      } else if (hasPendingDelta()) {
        flushUsage();
      }
      if (Date.now() - lastFlushAt >= FLUSH_INTERVAL_MS) {
        flushUsage();
      }
    }, TICK_INTERVAL_MS);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushUsage();
      } else {
        markUserActive();
        renderOverlay();
      }
    });

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        hiddenInFullscreen = false;
      }
      renderOverlay();
    });

    window.addEventListener('pagehide', () => {
      flushToLocalBackupSync();
      flushUsage();
    });
    window.addEventListener('yt-navigate-finish', () => {
      markUserActive();
      recordMediaVisitIfNew();
      renderOverlay();
    });

    document.addEventListener('click', (e) => {
      if (!isPopoverOpen) {
        return;
      }
      const pop = document.getElementById(POPOVER_ID);
      const pill = document.getElementById(PILL_ID);
      if (pop && !pop.contains(e.target) && pill && !pill.contains(e.target)) {
        isPopoverOpen = false;
        renderOverlay();
      }
    });
  }

  function migrateLegacyDaysIfNeeded(localRes) {
    const existingHours = localRes[HOURLY_USAGE_KEY];
    if (existingHours && Object.keys(existingHours).length > 0) {
      return existingHours;
    }
    const legacyDays = localRes[LEGACY_USAGE_DAYS_KEY];
    if (!legacyDays || Object.keys(legacyDays).length === 0) {
      return {};
    }
    const migrated = {};
    const now = Date.now();
    const todayKey = getYouTubeDayKey(now, dayStartHour);
    const currentHourKey = getHourKey(now);

    for (const [dayKey, stats] of Object.entries(legacyDays)) {
      const targetHourKey =
        dayKey === todayKey
          ? currentHourKey
          : `${dayKey}T${String(dayStartHour).padStart(2, '0')}`;
      migrated[targetHourKey] = {
        ...createEmptyBucket(),
        ...stats,
      };
    }
    chrome.storage.local.set({ [HOURLY_USAGE_KEY]: migrated });
    return migrated;
  }

  function init() {
    try {
      chrome.storage.sync.get([EXT_ENABLED_KEY], (syncRes) => {
        extensionEnabled = Object.prototype.hasOwnProperty.call(syncRes, EXT_ENABLED_KEY)
          ? Boolean(syncRes[EXT_ENABLED_KEY])
          : true;

        if (!extensionEnabled) {
          return;
        }

        chrome.storage.local.get(
          [
            HOURLY_USAGE_KEY,
            LEGACY_USAGE_DAYS_KEY,
            CURRENT_SESSION_KEY,
            TRACKING_SINCE_KEY,
            DAY_START_HOUR_KEY,
            OVERLAY_MODE_KEY,
            FLOATING_POS_KEY,
            BREAK_MINUTES_KEY,
            BREAK_STATE_KEY,
            LAST_TICK_AT_KEY,
            LAST_RESET_AT_KEY,
          ],
          (localRes) => {
            if (chrome.runtime.lastError || !localRes) {
              return;
            }
            if (Object.prototype.hasOwnProperty.call(localRes, DAY_START_HOUR_KEY)) {
              dayStartHour = Number(localRes[DAY_START_HOUR_KEY]);
            }
            if (localRes[OVERLAY_MODE_KEY]) {
              overlayMode = localRes[OVERLAY_MODE_KEY];
            }
            if (localRes[FLOATING_POS_KEY]) {
              floatingPos = localRes[FLOATING_POS_KEY];
            }
            if (Object.prototype.hasOwnProperty.call(localRes, BREAK_MINUTES_KEY)) {
              breakReminderMinutes = Number(localRes[BREAK_MINUTES_KEY]);
            }
            hourlyUsage = migrateLegacyDaysIfNeeded(localRes);
            currentSession = localRes[CURRENT_SESSION_KEY] || null;
            breakState = localRes[BREAK_STATE_KEY] || { elapsedMs: 0, lastTickAt: Date.now() };
            trackingSince = localRes[TRACKING_SINCE_KEY] || getYouTubeDayKey(Date.now(), dayStartHour);

            const now = Date.now();
            const lastResetAt = Number(localRes[LAST_RESET_AT_KEY] || 0);
            const lastTickAt = Number(localRes[LAST_TICK_AT_KEY] || 0);
            const hasHourly = hourlyUsage && Object.keys(hourlyUsage).length > 0;
            const hasSince = Boolean(localRes[TRACKING_SINCE_KEY]);
            const hasReset = Boolean(lastResetAt);
            const backup = loadLocalBackup();

            if (!hasHourly && !hasSince && !hasReset) {
              if (backup && Object.keys(backup.hourlyUsage).length > 0) {
                hourlyUsage = backup.hourlyUsage;
                trackingSince = backup.trackingSince || trackingSince;
                currentSession = backup.currentSession || null;
                chrome.storage.local.set({
                  [HOURLY_USAGE_KEY]: hourlyUsage,
                  [TRACKING_SINCE_KEY]: trackingSince,
                  ...(currentSession ? { [CURRENT_SESSION_KEY]: currentSession } : {}),
                });
              }
            } else {
              let needsStorageSync = false;
              const storagePatch = {};

              if (backup && Number(backup.savedAt || 0) > Math.max(lastTickAt, lastResetAt)) {
                for (const [hk, b] of Object.entries(backup.hourlyUsage || {})) {
                  const prev = hourlyUsage[hk] || createEmptyBucket();
                  const next = {
                    totalMs: Math.max(Number(prev.totalMs || 0), Number(b.totalMs || 0)),
                    videoMs: Math.max(Number(prev.videoMs || 0), Number(b.videoMs || 0)),
                    shortsMs: Math.max(Number(prev.shortsMs || 0), Number(b.shortsMs || 0)),
                    browseMs: Math.max(Number(prev.browseMs || 0), Number(b.browseMs || 0)),
                    videosCount: Math.max(Number(prev.videosCount || 0), Number(b.videosCount || 0)),
                    shortsCount: Math.max(Number(prev.shortsCount || 0), Number(b.shortsCount || 0)),
                  };
                  if (
                    next.totalMs !== prev.totalMs ||
                    next.videosCount !== prev.videosCount ||
                    next.shortsCount !== prev.shortsCount
                  ) {
                    hourlyUsage[hk] = next;
                    needsStorageSync = true;
                  }
                }
                if (needsStorageSync) {
                  storagePatch[HOURLY_USAGE_KEY] = hourlyUsage;
                  storagePatch[LAST_TICK_AT_KEY] = Number(backup.savedAt);
                }
              }

              if (
                backup &&
                backup.currentSession &&
                Number(backup.savedAt || 0) > lastResetAt &&
                now - Number(backup.currentSession.lastActiveAt || 0) <= SESSION_GAP_MS &&
                (!currentSession ||
                  Number(backup.currentSession.lastActiveAt || 0) > Number(currentSession.lastActiveAt || 0))
              ) {
                currentSession = backup.currentSession;
                storagePatch[CURRENT_SESSION_KEY] = currentSession;
                needsStorageSync = true;
              }

              if (needsStorageSync) {
                chrome.storage.local.set(storagePatch);
              }
              if (hasHourly || needsStorageSync) {
                saveLocalBackup(hourlyUsage, trackingSince, currentSession);
              }
            }

            if (chrome.storage && chrome.storage.onChanged) {
              chrome.storage.onChanged.addListener((changes, area) => {
                if (area !== 'local') {
                  return;
                }
                if (changes[LAST_RESET_AT_KEY]) {
                  hourlyUsage = {};
                  currentSession = null;
                  pendingDelta = createEmptyBucket();
                  breakState = { elapsedMs: 0, lastTickAt: Date.now() };
                  trackingSince = getYouTubeDayKey(Date.now(), dayStartHour);
                  clearLocalBackup();
                  renderOverlay();
                } else if (changes[HOURLY_USAGE_KEY] && changes[HOURLY_USAGE_KEY].newValue) {
                  hourlyUsage = changes[HOURLY_USAGE_KEY].newValue;
                  if (changes[TRACKING_SINCE_KEY] && changes[TRACKING_SINCE_KEY].newValue) {
                    trackingSince = changes[TRACKING_SINCE_KEY].newValue;
                  }
                  saveLocalBackup(hourlyUsage, trackingSince, currentSession);
                  renderOverlay();
                }
                if (changes[DAY_START_HOUR_KEY]) {
                  dayStartHour = Number(changes[DAY_START_HOUR_KEY].newValue ?? 9);
                  renderOverlay();
                }
                if (changes[OVERLAY_MODE_KEY]) {
                  overlayMode = changes[OVERLAY_MODE_KEY].newValue || 'masthead';
                  renderOverlay();
                }
                if (changes[FLOATING_POS_KEY]) {
                  floatingPos = changes[FLOATING_POS_KEY].newValue || null;
                  renderOverlay();
                }
                if (changes[BREAK_MINUTES_KEY]) {
                  breakReminderMinutes = Number(changes[BREAK_MINUTES_KEY].newValue ?? 60);
                }
              });
            }

            startTracking();
          }
        );
      });
    } catch {
      // Fallback if storage unavailable
    }
  }

  init();
})();
