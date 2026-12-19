(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const HIDE_SHORTS_KEY = 'ytHideShorts';
  const HOURLY_USAGE_KEY = 'ytHourlyUsage';
  const LEGACY_USAGE_DAYS_KEY = 'ytUsageDays';
  const CURRENT_SESSION_KEY = 'ytCurrentSession';
  const TRACKING_SINCE_KEY = 'ytTrackingSince';
  const DAY_START_HOUR_KEY = 'ytDayStartHour';
  const OVERLAY_MODE_KEY = 'ytOverlayMode';
  const LAST_ACTIVE_OVERLAY_KEY = 'ytLastActiveOverlayMode';
  const FLOATING_POS_KEY = 'ytFloatingPos';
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
  const BACKUP_STORAGE_KEY = 'ytAssistUsageBackupV1';
  const TAB_REGISTRY_KEY = 'ytAssistTabRegistryV1';
  const BUDGET_TOAST_KEY = 'ytAssistBudgetToastV1';

  const SESSION_GAP_MS = 15 * 60 * 1000;
  const IDLE_STOP_MS = 30 * 1000;
  const PAUSED_TO_BROWSE_MS = 15 * 1000;
  const TAB_TTL_MS = 3500;
  const TICK_INTERVAL_MS = 1000;
  const FLUSH_INTERVAL_MS = 4000;
  const TAB_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const BREAK_TASKS = [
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

  const PILL_ID = 'yt-assist-pill';
  const POPOVER_ID = 'yt-assist-popover';
  const BREAK_MODAL_ID = 'yt-assist-break-modal';
  const SHORTS_GATE_ID = 'yt-assist-shorts-gate';
  const TOAST_ID = 'yt-assist-toast';
  const DROP_ZONE_ID = 'yt-assist-drop-zone';
  const PLAYER_COPY_ID = 'yt-assist-player-copy';
  const COPY_LINK_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
  const COPY_CHECK_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  function normalizeGateSeconds(val) {
    const s = Number(val);
    return Number.isFinite(s) ? Math.min(60, Math.max(1, Math.round(s))) : 4;
  }

  let extensionEnabled = true;
  let hideShorts = false;
  let dayStartHour = 9;
  let overlayMode = 'masthead'; // 'masthead' | 'floating' | 'off'
  let lastActiveOverlayMode = 'masthead';
  let chartRange = 'today'; // 'today' | '7d'
  let toastTimer = null;
  let floatingPos = null;
  let suppressNextPillClick = false;
  let breakReminderMinutes = 60;
  let customBreakTasks = [];
  let speedVideo = 1;
  let speedMusic = 1;
  let speedShorts = 1;
  let lastSpeedAppliedKey = '';
  let totalBudgetMinutes = 0;
  let shortsBudgetMinutes = 0;
  let shortsCountBudget = 0;
  let shortsGateEnabled = false;
  let shortsGateSeconds = 4;
  let keepAutoplayOff = false;
  let zenMode = false;
  let isShortcutsOpen = false;
  let windDownEnabled = false;
  let windDownStartHour = 23;
  let windDownEndHour = 7;
  let windDownGrayscale = false;
  let lastPathWasShorts = false;
  let isShortsGateOpen = false;
  let shortsGateAutoCloseTimer = null;
  let shortsGatePauseTimer = null;
  let pausedVideosByGate = [];
  let isPopoverOpen = false;
  let hiddenInFullscreen = false;

  let hourlyUsage = {};
  let trackingSince = '';
  let currentSession = null;
  let breakState = { elapsedMs: 0, lastTickAt: Date.now() };
  let pendingDelta = createEmptyBucket();
  let lastFlushAt = Date.now();
  let lastInteractionAt = Date.now();
  let videoPausedAt = 0;
  let lastCountedUrl = '';
  let currentVisit = { key: '', asMusic: false, recentVideoMs: 0, flushedCount: false };
  const musicVideoCache = new Map();
  let storageOpQueue = Promise.resolve();
  let tickTimer = null;
  let pausedVideosByReminder = [];
  let isBreakModalOpen = false;
  let lastBreakTaskIdx = -1;

  function createEmptyBucket() {
    return {
      totalMs: 0,
      videoMs: 0,
      musicMs: 0,
      shortsMs: 0,
      browseMs: 0,
      videosCount: 0,
      musicCount: 0,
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

  function enqueueStorageOp(taskFn) {
    storageOpQueue = storageOpQueue
      .then(
        () =>
          new Promise((resolve) => {
            try {
              taskFn(resolve);
            } catch {
              resolve();
            }
          })
      )
      .catch(() => {});
    return storageOpQueue;
  }

  function detectMusicForWatchPage() {
    if (window.location.pathname !== '/watch') {
      return false;
    }
    const videoId = new URLSearchParams(window.location.search).get('v');
    if (!videoId) {
      return false;
    }
    if (musicVideoCache.get(videoId) === true) {
      return true;
    }

    try {
      window.dispatchEvent(new CustomEvent('yt-assist-probe-music'));
    } catch {
      // Ignore
    }

    const rootDataset = document.documentElement ? document.documentElement.dataset : null;
    if (rootDataset && rootDataset.ytAssistVideoId === videoId && rootDataset.ytAssistIsMusic === '1') {
      musicVideoCache.set(videoId, true);
      return true;
    }

    const flexy =
      document.querySelector('ytd-watch-flexy:not([hidden])') ||
      document.querySelector('ytd-watch-flexy');
    if (!flexy) {
      return false;
    }

    const flexyVideoId = flexy.getAttribute('video-id');
    if (flexyVideoId && flexyVideoId !== videoId) {
      return false;
    }

    let isMusic = false;

    const genreMeta = flexy.querySelector('meta[itemprop="genre"]');
    if (genreMeta) {
      const metaVideoId = flexy.querySelector('meta[itemprop="identifier"]')?.getAttribute('content') || '';
      const metaUrl = flexy.querySelector('link[itemprop="url"]')?.getAttribute('href') || '';
      const matchesVideo =
        (!metaVideoId || metaVideoId === videoId) &&
        (!metaUrl || metaUrl.includes(videoId));
      if (matchesVideo && String(genreMeta.getAttribute('content') || '').trim().toLowerCase() === 'music') {
        isMusic = true;
      }
    }

    if (!isMusic) {
      const ldScripts = flexy.querySelectorAll(
        'ytd-player-microformat-renderer script[type="application/ld+json"], #microformat script[type="application/ld+json"]'
      );
      for (const script of ldScripts) {
        try {
          const parsed = JSON.parse(script.textContent || '{}');
          const entries = Array.isArray(parsed) ? parsed : [parsed];
          for (const item of entries) {
            if (!item || typeof item !== 'object') {
              continue;
            }
            const ref = String(item.embedUrl || item['@id'] || item.url || '');
            if (ref && !ref.includes(videoId)) {
              continue;
            }
            if (String(item.genre || '').trim().toLowerCase() === 'music') {
              isMusic = true;
              break;
            }
          }
        } catch {
          // Ignore malformed JSON-LD
        }
        if (isMusic) {
          break;
        }
      }
    }

    if (!isMusic) {
      const artistBadges = flexy.querySelectorAll(
        '#owner ytd-badge-supported-renderer, ytd-video-owner-renderer ytd-badge-supported-renderer, #owner .badge-style-type-verified-artist, ytd-video-owner-renderer .badge-style-type-verified-artist'
      );
      for (const badge of artistBadges) {
        const styleType = (badge.getAttribute('badge-style-type') || '').toUpperCase();
        const tooltipText = (badge.querySelector('tp-yt-paper-tooltip')?.textContent || '').toLowerCase();
        const label = (
          badge.getAttribute('aria-label') ||
          badge.getAttribute('title') ||
          badge.textContent ||
          ''
        ).toLowerCase();
        const innerTagged = badge.querySelector(
          '[badge-style-type="BADGE_STYLE_TYPE_VERIFIED_ARTIST"], [aria-label*="Official Artist" i]'
        );
        if (
          styleType.includes('VERIFIED_ARTIST') ||
          label.includes('official artist') ||
          tooltipText.includes('official artist') ||
          innerTagged
        ) {
          isMusic = true;
          break;
        }
      }
    }

    if (!isMusic) {
      const descRoot = flexy.querySelector(
        'ytd-structured-description-content-renderer, #description-inline-expander, #description'
      );
      if (descRoot) {
        if (
          descRoot.querySelector(
            'ytd-video-description-music-section-renderer, a[href*="music.youtube.com"], a[href*="UC-9-kyTW8ZkZNDHQJ6FgpwQ"]'
          )
        ) {
          isMusic = true;
        } else {
          const descText = descRoot.textContent || '';
          if (descText.includes('Provided to YouTube by') || descText.includes('Auto-generated by YouTube')) {
            isMusic = true;
          }
        }
      }
    }

    if (isMusic) {
      musicVideoCache.set(videoId, true);
    }
    return isMusic;
  }

  function getSurfaceType() {
    const path = window.location.pathname;
    if (path.startsWith('/shorts/')) {
      return 'shorts';
    }
    if (path === '/watch') {
      return detectMusicForWatchPage() ? 'music' : 'video';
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
    target.totalMs = Math.max(0, (target.totalMs || 0) + (delta.totalMs || 0));
    target.videoMs = Math.max(0, (target.videoMs || 0) + (delta.videoMs || 0));
    target.musicMs = Math.max(0, (target.musicMs || 0) + (delta.musicMs || 0));
    target.shortsMs = Math.max(0, (target.shortsMs || 0) + (delta.shortsMs || 0));
    target.browseMs = Math.max(0, (target.browseMs || 0) + (delta.browseMs || 0));
    target.videosCount = Math.max(0, (target.videosCount || 0) + (delta.videosCount || 0));
    target.musicCount = Math.max(0, (target.musicCount || 0) + (delta.musicCount || 0));
    target.shortsCount = Math.max(0, (target.shortsCount || 0) + (delta.shortsCount || 0));
  }

  function hasPendingDelta() {
    return (
      pendingDelta.totalMs > 0 ||
      pendingDelta.videosCount > 0 ||
      pendingDelta.musicCount > 0 ||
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
      currentVisit = { key, asMusic: false, recentVideoMs: 0, flushedCount: false };
    } else if (key.startsWith('video:')) {
      const isMusic = detectMusicForWatchPage();
      if (isMusic) {
        pendingDelta.musicCount += 1;
      } else {
        pendingDelta.videosCount += 1;
      }
      currentVisit = { key, asMusic: isMusic, recentVideoMs: 0, flushedCount: false };
    }
  }

  function reclassifyCurrentVisitAsMusicIfNeeded() {
    const key = getCanonicalMediaKey();
    if (!key || !key.startsWith('video:') || currentVisit.key !== key || currentVisit.asMusic) {
      return;
    }
    if (!detectMusicForWatchPage()) {
      return;
    }
    currentVisit.asMusic = true;
    const msToMove = currentVisit.recentVideoMs;
    currentVisit.recentVideoMs = 0;

    const localMoveMs = Math.min(pendingDelta.videoMs, msToMove);
    if (localMoveMs > 0) {
      pendingDelta.videoMs -= localMoveMs;
      pendingDelta.musicMs += localMoveMs;
    }
    let countStillPending = false;
    if (!currentVisit.flushedCount && pendingDelta.videosCount > 0) {
      pendingDelta.videosCount -= 1;
      pendingDelta.musicCount += 1;
      countStillPending = true;
    }

    const flushedMoveMs = msToMove - localMoveMs;
    const flushedMoveCount = countStillPending ? 0 : 1;
    if (flushedMoveMs <= 0 && flushedMoveCount <= 0) {
      return;
    }

    const now = Date.now();
    const hk = getHourKey(now);
    const applyAdjustment = (bucket) => {
      if (!bucket) {
        return;
      }
      const actualMs = Math.min(Number(bucket.videoMs || 0), flushedMoveMs);
      bucket.videoMs = Math.max(0, Number(bucket.videoMs || 0) - actualMs);
      bucket.musicMs = Number(bucket.musicMs || 0) + actualMs;
      const actualCnt = Math.min(Number(bucket.videosCount || 0), flushedMoveCount);
      bucket.videosCount = Math.max(0, Number(bucket.videosCount || 0) - actualCnt);
      bucket.musicCount = Number(bucket.musicCount || 0) + actualCnt;
    };

    if (!chrome.runtime || !chrome.runtime.id) {
      applyAdjustment(hourlyUsage[hk]);
      applyAdjustment(currentSession);
      saveLocalBackup(hourlyUsage, trackingSince, currentSession);
      renderOverlay();
      return;
    }

    enqueueStorageOp((done) => {
      try {
        chrome.storage.local.get([HOURLY_USAGE_KEY, CURRENT_SESSION_KEY], (res) => {
          if (chrome.runtime.lastError || !res || !chrome.runtime.id) {
            done();
            return;
          }
          const hours = res[HOURLY_USAGE_KEY] || {};
          const sess = res[CURRENT_SESSION_KEY] || null;
          applyAdjustment(hours[hk]);
          applyAdjustment(sess);
          hourlyUsage = hours;
          currentSession = sess;
          chrome.storage.local.set(
            {
              [HOURLY_USAGE_KEY]: hours,
              ...(sess ? { [CURRENT_SESSION_KEY]: sess } : {}),
            },
            () => {
              saveLocalBackup(hours, trackingSince, sess);
              renderOverlay();
              done();
            }
          );
        });
      } catch {
        done();
      }
    });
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
    if (deltaToFlush.videosCount > 0) {
      currentVisit.flushedCount = true;
    }
    pendingDelta = createEmptyBucket();
    lastFlushAt = Date.now();

    enqueueStorageOp((done) => {
      try {
        chrome.storage.local.get(
          [HOURLY_USAGE_KEY, CURRENT_SESSION_KEY, TRACKING_SINCE_KEY, BREAK_STATE_KEY, LAST_TICK_AT_KEY],
          (result) => {
            if (chrome.runtime.lastError || !result || !chrome.runtime.id) {
              done();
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
            const maxAllowedMs = lastGlobal > 0 ? Math.max(0, now - lastGlobal + 1000) : deltaToFlush.totalMs;
            if (deltaToFlush.totalMs > maxAllowedMs && maxAllowedMs >= 0) {
              const ratio = deltaToFlush.totalMs > 0 ? maxAllowedMs / deltaToFlush.totalMs : 1;
              deltaToFlush.totalMs = Math.round(deltaToFlush.totalMs * ratio);
              deltaToFlush.videoMs = Math.round(deltaToFlush.videoMs * ratio);
              deltaToFlush.musicMs = Math.round(deltaToFlush.musicMs * ratio);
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

            chrome.storage.local.set(
              {
                [HOURLY_USAGE_KEY]: hours,
                [CURRENT_SESSION_KEY]: session,
                [BREAK_STATE_KEY]: nextBreak,
                [TRACKING_SINCE_KEY]: since,
                [LAST_TICK_AT_KEY]: now,
              },
              () => {
                saveLocalBackup(hours, since, session);
                renderOverlay();
                done();
              }
            );
          }
        );
      } catch {
        done();
      }
    });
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

  function getActiveMediaVideoElement(surface) {
    if (surface === 'shorts') {
      return (
        document.querySelector('ytd-reel-video-renderer[is-active] video') ||
        document.querySelector('#shorts-player video')
      );
    }
    return (
      document.querySelector('#movie_player video') ||
      document.querySelector('ytd-watch-flexy video')
    );
  }

  function applySmartPlaybackSpeed(force = false) {
    if (!extensionEnabled) {
      return;
    }
    const surface = getSurfaceType();
    if (surface !== 'video' && surface !== 'music' && surface !== 'shorts') {
      return;
    }
    const targetSpeed =
      surface === 'shorts' ? speedShorts : surface === 'music' ? speedMusic : speedVideo;
    const mediaKey = `${window.location.pathname}${window.location.search}|${surface}`;
    if (!force && lastSpeedAppliedKey === mediaKey) {
      return;
    }
    const videoEl = getActiveMediaVideoElement(surface);
    if (!videoEl) {
      return;
    }
    if (Math.abs(videoEl.playbackRate - targetSpeed) > 0.009) {
      videoEl.playbackRate = targetSpeed;
    }
    lastSpeedAppliedKey = mediaKey;
  }

  function pickRandomBreakTask() {
    const pool = [...BREAK_TASKS, ...customBreakTasks];
    if (pool.length === 0) {
      return '';
    }
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastBreakTaskIdx) {
      idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    }
    lastBreakTaskIdx = idx;
    return pool[idx];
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
          <div class="yt-assist-break-task">
            <span class="yt-assist-break-task-label">Quick movement task</span>
            <span id="yt-assist-break-task-text"></span>
          </div>
          <button type="button" id="yt-assist-break-ok" class="yt-assist-break-ok">OK</button>
        </div>
      `;
      modal.querySelector('#yt-assist-break-ok').addEventListener('click', dismissBreakModal);
    }

    modal.querySelector('#yt-assist-break-msg').textContent =
      `You've spent ${formatShortDuration(elapsedMs)} on YouTube. Step away briefly, then click OK to resume (Autoplay will be turned off).`;
    const taskEl = modal.querySelector('#yt-assist-break-task-text');
    if (taskEl) {
      taskEl.textContent = pickRandomBreakTask();
    }

    const host = document.fullscreenElement || document.body;
    if (host && modal.parentElement !== host) {
      host.appendChild(modal);
    }
  }

  function disableYouTubeAutoplay() {
    if (window.location.pathname !== '/watch') {
      return false;
    }
    const stateEl = document.querySelector(
      '#movie_player .ytp-autonav-toggle-button[aria-checked], button.ytp-autonav-toggle-button[aria-checked], .ytp-autonav-toggle-button[aria-checked]'
    );
    if (!stateEl || stateEl.getAttribute('aria-checked') !== 'true') {
      return false;
    }
    const clickTarget = stateEl.closest('button') || stateEl;
    clickTarget.click();
    return true;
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

    const turnedOffAutoplay = disableYouTubeAutoplay();

    for (const v of pausedVideosByReminder) {
      if (v.isConnected && v.paused) {
        v.play().catch(() => {});
      }
    }
    pausedVideosByReminder = [];

    if (turnedOffAutoplay) {
      showToast('Autoplay turned off');
    }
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
    if (
      pop &&
      (!pop.querySelector('.yt-assist-table') ||
        !pop.querySelector('#yt-a-sess-music') ||
        !pop.querySelector('#yt-a-surface-badge') ||
        !pop.querySelector('#yt-a-chart-tabs') ||
        !pop.querySelector('#yt-a-streak-badge') ||
        !pop.querySelector('#yt-assist-pop-help'))
    ) {
      pop.remove();
      pop = null;
    }
    if (!pop) {
      pop = document.createElement('div');
      pop.id = POPOVER_ID;
      pop.className = 'yt-assist-popover';
      pop.innerHTML = `
        <div class="yt-assist-pop-header">
          <div class="yt-assist-pop-title-row">
            <span class="yt-assist-pop-title">YT Assistant</span>
            <span class="yt-assist-pop-badge" id="yt-assist-day-label">From 9:00 AM</span>
            <span class="yt-assist-pop-badge streak" id="yt-a-streak-badge" hidden></span>
            <span class="yt-assist-pop-badge" id="yt-a-surface-badge" hidden>Music</span>
          </div>
          <div class="yt-assist-pop-actions">
            <button type="button" class="yt-assist-pop-help" id="yt-assist-pop-help" aria-label="Keyboard shortcuts" title="Keyboard shortcuts" aria-expanded="false">?</button>
            <button type="button" class="yt-assist-pop-close" id="yt-assist-pop-close" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="yt-assist-shortcuts" id="yt-a-shortcuts-panel" hidden>
          <div class="yt-assist-sc-row"><kbd>Alt+1/2/3</kbd><span>Sidebar tabs</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+S</kbd><span>Cycle sidebar tab</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+O</kbd><span>Toggle overlay</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+P</kbd><span>Toggle popover</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+F</kbd><span>Zen mode</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+C</kbd><span>Copy clean link</span></div>
          <div class="yt-assist-sc-row"><kbd>Alt+Shift+C</kbd><span>Copy with time</span></div>
          <div class="yt-assist-sc-row"><kbd>Esc</kbd><span>Close popover</span></div>
          <div class="yt-assist-sc-row"><kbd>Drag</kbd><span>Dock / float pill</span></div>
          <div class="yt-assist-sc-row"><kbd>Dbl-click</kbd><span>Reset pill spot</span></div>
        </div>
        <div class="yt-assist-table" role="table" aria-label="Session and daily usage">
          <div class="yt-assist-table-head" role="row">
            <span role="columnheader"></span>
            <span role="columnheader">Session</span>
            <span role="columnheader">Today</span>
          </div>
          <div class="yt-assist-table-row is-total" role="row">
            <span class="yt-assist-row-label" role="rowheader">Total</span>
            <strong id="yt-a-sess-total" role="cell">0s</strong>
            <strong id="yt-a-day-total" role="cell">0s</strong>
          </div>
          <div class="yt-assist-table-row" role="row">
            <span class="yt-assist-row-label" role="rowheader"><i class="yt-assist-legend-dot video"></i>Videos</span>
            <strong id="yt-a-sess-video" role="cell">0s</strong>
            <strong id="yt-a-day-video" role="cell">0s</strong>
          </div>
          <div class="yt-assist-table-row" role="row">
            <span class="yt-assist-row-label" role="rowheader"><i class="yt-assist-legend-dot music"></i>Music</span>
            <strong id="yt-a-sess-music" role="cell">0s</strong>
            <strong id="yt-a-day-music" role="cell">0s</strong>
          </div>
          <div class="yt-assist-table-row" role="row">
            <span class="yt-assist-row-label" role="rowheader"><i class="yt-assist-legend-dot shorts"></i>Shorts</span>
            <strong id="yt-a-sess-shorts" role="cell">0s</strong>
            <strong id="yt-a-day-shorts" role="cell">0s</strong>
          </div>
          <div class="yt-assist-table-row" role="row">
            <span class="yt-assist-row-label" role="rowheader">Browsing</span>
            <strong id="yt-a-sess-browse" role="cell">0s</strong>
            <strong id="yt-a-day-browse" role="cell">0s</strong>
          </div>
        </div>
        <div class="yt-assist-chart-wrap">
          <div class="yt-assist-chart-header">
            <div class="yt-assist-chart-tabs" id="yt-a-chart-tabs" role="group" aria-label="Activity chart range">
              <button type="button" class="yt-assist-chart-tab active" data-range="today">Today</button>
              <button type="button" class="yt-assist-chart-tab" data-range="7d">7 Days</button>
            </div>
            <span id="yt-a-chart-peak">Peak 0m</span>
          </div>
          <div class="yt-assist-chart" id="yt-a-chart-bars"></div>
          <div class="yt-assist-chart-axis" id="yt-a-chart-axis"></div>
          <div class="yt-assist-chart-legend" aria-hidden="true">
            <span class="yt-assist-legend-item"><i class="yt-assist-legend-dot video"></i>Videos</span>
            <span class="yt-assist-legend-item"><i class="yt-assist-legend-dot music"></i>Music</span>
            <span class="yt-assist-legend-item"><i class="yt-assist-legend-dot shorts"></i>Shorts</span>
          </div>
        </div>
        <div class="yt-assist-trends">
          <span>Yesterday: <strong id="yt-a-yesterday">0s</strong></span>
          <span>7d Avg: <strong id="yt-a-avg7">0s</strong></span>
          <span id="yt-a-since">Tracking since today</span>
        </div>
      `;
      pop.querySelector('#yt-assist-pop-help').addEventListener('click', (e) => {
        e.stopPropagation();
        isShortcutsOpen = !isShortcutsOpen;
        const scPanel = pop.querySelector('#yt-a-shortcuts-panel');
        const helpBtn = pop.querySelector('#yt-assist-pop-help');
        if (scPanel) {
          scPanel.hidden = !isShortcutsOpen;
        }
        if (helpBtn) {
          helpBtn.classList.toggle('active', isShortcutsOpen);
          helpBtn.setAttribute('aria-expanded', String(isShortcutsOpen));
        }
      });
      pop.querySelector('#yt-assist-pop-close').addEventListener('click', () => {
        isShortcutsOpen = false;
        isPopoverOpen = false;
        renderOverlay();
      });
      const tabBtns = pop.querySelectorAll('.yt-assist-chart-tab');
      for (const tabBtn of tabBtns) {
        tabBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          chartRange = tabBtn.dataset.range === '7d' ? '7d' : 'today';
          renderOverlay();
        });
      }
    }

    const host = document.fullscreenElement || document.body;
    if (host && pop.parentElement !== host) {
      host.appendChild(pop);
    }
    return pop;
  }

  function getSevenDaySeries() {
    const todayStart = getYouTubeDayStartDate(Date.now(), dayStartHour);
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const dStart = new Date(todayStart.getTime() - i * 24 * 3600 * 1000);
      const totals = sumDaySeries(getDayHourlySeries(dStart));
      days.push({
        label: dStart.toLocaleDateString('en-US', { weekday: 'short' }),
        dateKey: formatDateKey(dStart),
        ...totals,
      });
    }
    return days;
  }

  function renderChart(pop, todaySeries) {
    const barsEl = pop.querySelector('#yt-a-chart-bars');
    const axisEl = pop.querySelector('#yt-a-chart-axis');
    const peakEl = pop.querySelector('#yt-a-chart-peak');
    if (!barsEl || !axisEl) {
      return;
    }

    const tabBtns = pop.querySelectorAll('.yt-assist-chart-tab');
    for (const tabBtn of tabBtns) {
      tabBtn.classList.toggle('active', tabBtn.dataset.range === chartRange);
    }

    const activeSeries = chartRange === '7d' ? getSevenDaySeries() : todaySeries;
    const count = activeSeries.length;

    let maxMs = 0;
    for (const item of activeSeries) {
      if (item.totalMs > maxMs) {
        maxMs = item.totalMs;
      }
    }
    peakEl.textContent = `Peak ${formatShortDuration(maxMs)}`;

    if (barsEl.childElementCount !== count) {
      barsEl.innerHTML = '';
      for (let i = 0; i < count; i += 1) {
        const bar = document.createElement('div');
        bar.className = 'yt-assist-bar';
        const shortsSeg = document.createElement('div');
        shortsSeg.className = 'yt-assist-bar-shorts';
        const musicSeg = document.createElement('div');
        musicSeg.className = 'yt-assist-bar-music';
        const videoSeg = document.createElement('div');
        videoSeg.className = 'yt-assist-bar-video';
        bar.appendChild(shortsSeg);
        bar.appendChild(musicSeg);
        bar.appendChild(videoSeg);
        barsEl.appendChild(bar);
      }
    }

    const scaleMax = Math.max(maxMs, 60 * 1000);
    const barNodes = barsEl.children;
    for (let i = 0; i < count; i += 1) {
      const item = activeSeries[i];
      const bar = barNodes[i];
      const totalPct = item.totalMs > 0 ? Math.max(8, Math.round((item.totalMs / scaleMax) * 100)) : 4;
      const shortsPct = item.totalMs > 0 ? Math.round(((item.shortsMs || 0) / item.totalMs) * 100) : 0;
      const musicPct = item.totalMs > 0 ? Math.round(((item.musicMs || 0) / item.totalMs) * 100) : 0;
      const videoPct = Math.max(0, 100 - shortsPct - musicPct);
      bar.style.height = `${totalPct}%`;
      bar.classList.toggle('empty', item.totalMs === 0);
      bar.children[0].style.height = `${shortsPct}%`;
      bar.children[1].style.height = `${musicPct}%`;
      bar.children[2].style.height = `${videoPct}%`;
      const prefix = chartRange === '7d' ? `${item.label} (${item.dateKey})` : formatHourLabel(item.hour);
      bar.title = `${prefix}: ${formatShortDuration(item.totalMs)} (Videos ${formatShortDuration(item.videoMs)} · Music ${formatShortDuration(item.musicMs || 0)} · Shorts ${formatShortDuration(item.shortsMs)})`;
    }

    if (chartRange === '7d') {
      axisEl.innerHTML = activeSeries.map((d) => `<span>${d.label}</span>`).join('');
    } else {
      axisEl.innerHTML = `
        <span>${formatCompactHour(todaySeries[0].hour)}</span>
        <span>${formatCompactHour(todaySeries[6].hour)}</span>
        <span>${formatCompactHour(todaySeries[12].hour)}</span>
        <span>${formatCompactHour(todaySeries[18].hour)}</span>
        <span>${formatCompactHour(todaySeries[23].hour)}</span>
      `;
    }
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
      <span class="yt-assist-winddown-badge" id="yt-a-winddown-badge" hidden title="Quiet Hours active">🌙 Quiet</span>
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

  function isPillInMasthead(pill, clientY) {
    const masthead = document.querySelector('ytd-masthead');
    if (!masthead) {
      return false;
    }
    const mRect = masthead.getBoundingClientRect();
    if (mRect.height < 20) {
      return false;
    }
    const pRect = pill.getBoundingClientRect();
    const centerY = pRect.top + pRect.height / 2;
    return (
      (clientY >= mRect.top && clientY <= mRect.bottom) ||
      (centerY >= mRect.top && centerY <= mRect.bottom)
    );
  }

  function setMastheadDropZoneVisible(visible) {
    const existing = document.getElementById(DROP_ZONE_ID);
    if (!visible) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    const mastheadEnd = document.querySelector('ytd-masthead #end');
    if (!mastheadEnd) {
      return;
    }
    if (!existing) {
      const zone = document.createElement('div');
      zone.id = DROP_ZONE_ID;
      zone.className = 'yt-assist-drop-zone';
      zone.setAttribute('aria-hidden', 'true');
      mastheadEnd.insertBefore(zone, mastheadEnd.firstChild);
    } else if (existing.parentElement !== mastheadEnd) {
      mastheadEnd.insertBefore(existing, mastheadEnd.firstChild);
    }
  }

  function snapFloatingPosition(left, top, width, height) {
    const snapDist = 28;
    const edgeMargin = 16;
    const maxLeft = Math.max(edgeMargin, window.innerWidth - width - edgeMargin);
    const maxTop = Math.max(edgeMargin, window.innerHeight - height - edgeMargin);
    let nextLeft = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - width - 8));
    let nextTop = Math.min(Math.max(8, top), Math.max(8, window.innerHeight - height - 8));

    if (nextLeft <= edgeMargin + snapDist) {
      nextLeft = edgeMargin;
    } else if (nextLeft >= maxLeft - snapDist) {
      nextLeft = maxLeft;
    }
    if (nextTop <= edgeMargin + snapDist) {
      nextTop = edgeMargin;
    } else if (nextTop >= maxTop - snapDist) {
      nextTop = maxTop;
    }
    return { left: Math.round(nextLeft), top: Math.round(nextTop) };
  }

  function resetFloatingPosition(showNotice = false) {
    floatingPos = null;
    const pill = document.getElementById(PILL_ID);
    if (pill && pill.classList.contains('yt-assist-floating')) {
      clearFloatingPosition(pill);
    }
    if (chrome.runtime && chrome.runtime.id) {
      chrome.storage.local.remove([FLOATING_POS_KEY]);
    }
    if (showNotice) {
      showToast('Floating position reset');
    }
  }

  function clampFloatingPositionOnResize() {
    if (overlayMode !== 'floating' || !floatingPos || document.fullscreenElement) {
      return;
    }
    const pill = document.getElementById(PILL_ID);
    if (!pill) {
      return;
    }
    const rect = pill.getBoundingClientRect();
    const clampedLeft = Math.min(
      Math.max(8, floatingPos.left),
      Math.max(8, window.innerWidth - rect.width - 8)
    );
    const clampedTop = Math.min(
      Math.max(8, floatingPos.top),
      Math.max(8, window.innerHeight - rect.height - 8)
    );
    if (clampedLeft !== floatingPos.left || clampedTop !== floatingPos.top) {
      floatingPos = { left: Math.round(clampedLeft), top: Math.round(clampedTop) };
      pill.style.left = `${floatingPos.left}px`;
      pill.style.top = `${floatingPos.top}px`;
      pill.style.bottom = 'auto';
      pill.style.right = 'auto';
    }
  }

  function attachPillDrag(pill) {
    pill.addEventListener('dblclick', (e) => {
      if (
        document.fullscreenElement ||
        !pill.classList.contains('yt-assist-floating') ||
        e.target.closest('#yt-a-fs-hide')
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      resetFloatingPosition(true);
    });

    pill.addEventListener('pointerdown', (e) => {
      if (
        e.button !== 0 ||
        document.fullscreenElement ||
        overlayMode === 'off' ||
        e.target.closest('#yt-a-fs-hide')
      ) {
        return;
      }

      const startedInMasthead = !pill.classList.contains('yt-assist-floating');
      const startX = e.clientX;
      const startY = e.clientY;
      const rect = pill.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;
      let dragging = false;
      let undockedFromMasthead = false;

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        const dist = Math.hypot(dx, dy);

        if (!dragging) {
          const threshold = startedInMasthead ? 12 : 4;
          if (dist <= threshold) {
            return;
          }
          dragging = true;
          if (startedInMasthead) {
            undockedFromMasthead = true;
            overlayMode = 'floating';
            lastActiveOverlayMode = 'floating';
            pill.classList.remove('yt-assist-fullscreen-pill');
            pill.classList.add('yt-assist-floating');
            if (document.body && pill.parentElement !== document.body) {
              document.body.appendChild(pill);
            }
          }
          pill.classList.add('yt-assist-dragging');
        }

        const left = Math.min(Math.max(8, origLeft + dx), Math.max(8, window.innerWidth - rect.width - 8));
        const top = Math.min(Math.max(8, origTop + dy), Math.max(8, window.innerHeight - rect.height - 8));
        pill.style.left = `${left}px`;
        pill.style.top = `${top}px`;
        pill.style.bottom = 'auto';
        pill.style.right = 'auto';
        floatingPos = { left, top };

        const overMasthead = Boolean(
          document.querySelector('ytd-masthead #end') && isPillInMasthead(pill, moveEvent.clientY)
        );
        pill.classList.toggle('yt-assist-dock-ready', overMasthead);
        setMastheadDropZoneVisible(overMasthead);

        if (isPopoverOpen) {
          const pop = document.getElementById(POPOVER_ID);
          if (pop && !pop.hidden) {
            positionPopover(pill, pop);
          }
        }
      };

      const onUp = (upEvent) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        setMastheadDropZoneVisible(false);

        if (dragging) {
          const shouldDock = Boolean(
            document.querySelector('ytd-masthead #end') && isPillInMasthead(pill, upEvent.clientY)
          );
          pill.classList.remove('yt-assist-dragging', 'yt-assist-dock-ready');
          suppressNextPillClick = true;

          if (shouldDock) {
            overlayMode = 'masthead';
            lastActiveOverlayMode = 'masthead';
            floatingPos = null;
            if (chrome.runtime && chrome.runtime.id) {
              chrome.storage.local.set({
                [OVERLAY_MODE_KEY]: 'masthead',
                [LAST_ACTIVE_OVERLAY_KEY]: 'masthead',
              });
              chrome.storage.local.remove([FLOATING_POS_KEY]);
            }
            renderOverlay();
            if (!undockedFromMasthead) {
              showToast('Docked to masthead');
            }
            return;
          }

          floatingPos = snapFloatingPosition(floatingPos.left, floatingPos.top, rect.width, rect.height);
          pill.style.left = `${floatingPos.left}px`;
          pill.style.top = `${floatingPos.top}px`;
          pill.style.bottom = 'auto';
          pill.style.right = 'auto';

          if (chrome.runtime && chrome.runtime.id) {
            const patch = { [FLOATING_POS_KEY]: floatingPos };
            if (undockedFromMasthead) {
              patch[OVERLAY_MODE_KEY] = 'floating';
              patch[LAST_ACTIVE_OVERLAY_KEY] = 'floating';
            }
            chrome.storage.local.set(patch);
          }
          if (undockedFromMasthead) {
            showToast('Undocked to floating');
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

    const heroCount = today.videosCount + today.musicCount + today.shortsCount;
    const countWrap = pill.querySelector('#yt-a-hero-count-wrap');
    if (countWrap) {
      countWrap.title = 'Videos, Music & Shorts watched today';
    }

    pill.querySelector('#yt-a-hero-count').textContent = String(heroCount);
    pill.querySelector('#yt-a-hero-day').textContent = formatShortDuration(today.totalMs);
    pill.querySelector('#yt-a-hero-sess').textContent = formatShortDuration(session.totalMs);

    const windDownBadge = pill.querySelector('#yt-a-winddown-badge');
    const inWindDown = isInWindDownWindow();
    if (windDownBadge) {
      windDownBadge.hidden = !inWindDown;
    }
    pill.classList.toggle('yt-assist-winddown-active', inWindDown);
    applyHideShorts(hideShorts);
    applyGrayscaleThumbs();

    applyPillBudgetState(pill, today);

    const existingPop = document.getElementById(POPOVER_ID);
    if (!isPopoverOpen) {
      if (existingPop) {
        existingPop.hidden = true;
      }
      const copyBtn = document.getElementById(PLAYER_COPY_ID);
      if (copyBtn && copyBtn.parentElement) {
        positionPlayerCopyButton(copyBtn.parentElement, copyBtn);
      }
      return;
    }

    const pop = ensurePopover();
    pop.hidden = false;
    positionPopover(pill, pop);
    const copyBtn = document.getElementById(PLAYER_COPY_ID);
    if (copyBtn && copyBtn.parentElement) {
      positionPlayerCopyButton(copyBtn.parentElement, copyBtn);
    }

    const scPanel = pop.querySelector('#yt-a-shortcuts-panel');
    const helpBtn = pop.querySelector('#yt-assist-pop-help');
    if (scPanel) {
      scPanel.hidden = !isShortcutsOpen;
    }
    if (helpBtn) {
      helpBtn.classList.toggle('active', isShortcutsOpen);
      helpBtn.setAttribute('aria-expanded', String(isShortcutsOpen));
    }

    const trends = getTrendStats(today.totalMs);
    pop.querySelector('#yt-assist-day-label').textContent = `From ${formatHourLabel(dayStartHour)}`;
    const streakBadge = pop.querySelector('#yt-a-streak-badge');
    if (streakBadge) {
      const streak = getUnderBudgetStreakDays();
      if (streak > 0) {
        streakBadge.textContent = `🔥 ${streak}d`;
        streakBadge.title = `${streak} consecutive day(s) under your total daily budget`;
        streakBadge.hidden = false;
      } else {
        streakBadge.hidden = true;
      }
    }
    const surfaceBadge = pop.querySelector('#yt-a-surface-badge');
    if (surfaceBadge) {
      const currentSurface = getSurfaceType();
      if (currentSurface === 'music') {
        surfaceBadge.textContent = 'Music';
        surfaceBadge.className = 'yt-assist-pop-badge music';
        surfaceBadge.hidden = false;
      } else {
        surfaceBadge.hidden = true;
      }
    }

    pop.querySelector('#yt-a-sess-total').textContent = formatDuration(session.totalMs);
    pop.querySelector('#yt-a-sess-video').textContent = `${formatDuration(session.videoMs)} (${session.videosCount})`;
    pop.querySelector('#yt-a-sess-music').textContent = `${formatDuration(session.musicMs)} (${session.musicCount})`;
    pop.querySelector('#yt-a-sess-shorts').textContent = `${formatDuration(session.shortsMs)} (${session.shortsCount})`;
    pop.querySelector('#yt-a-sess-browse').textContent = formatDuration(session.browseMs);

    pop.querySelector('#yt-a-day-total').textContent = formatDuration(today.totalMs);
    pop.querySelector('#yt-a-day-video').textContent = `${formatDuration(today.videoMs)} (${today.videosCount})`;
    pop.querySelector('#yt-a-day-music').textContent = `${formatDuration(today.musicMs)} (${today.musicCount})`;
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

  function readTabRegistry() {
    try {
      const raw = localStorage.getItem(TAB_REGISTRY_KEY);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeTabRegistry(registry) {
    try {
      localStorage.setItem(TAB_REGISTRY_KEY, JSON.stringify(registry));
    } catch {
      // Ignore storage errors
    }
  }

  function removeTabFromRegistry() {
    try {
      const registry = readTabRegistry();
      if (Object.prototype.hasOwnProperty.call(registry, TAB_ID)) {
        delete registry[TAB_ID];
        writeTabRegistry(registry);
      }
    } catch {
      // Ignore
    }
  }

  function isBetterLeader(a, b) {
    if (Boolean(a.isPlaying) !== Boolean(b.isPlaying)) {
      return Boolean(a.isPlaying);
    }
    if (Boolean(a.isVisible) !== Boolean(b.isVisible)) {
      return Boolean(a.isVisible);
    }
    if (Boolean(a.hasFocus) !== Boolean(b.hasFocus)) {
      return Boolean(a.hasFocus);
    }
    const aActive = Number(a.lastInteractionAt || 0);
    const bActive = Number(b.lastInteractionAt || 0);
    if (aActive !== bActive) {
      return aActive > bActive;
    }
    return String(a.tabId) < String(b.tabId);
  }

  function electActiveTab(now, isEligible, isPlaying, isVisible, hasFocus) {
    try {
      const registry = readTabRegistry();
      for (const [id, entry] of Object.entries(registry)) {
        if (!entry || now - Number(entry.updatedAt || 0) > TAB_TTL_MS) {
          delete registry[id];
        }
      }

      if (!isEligible) {
        if (Object.prototype.hasOwnProperty.call(registry, TAB_ID)) {
          delete registry[TAB_ID];
          writeTabRegistry(registry);
        }
        return false;
      }

      registry[TAB_ID] = {
        tabId: TAB_ID,
        isPlaying,
        isVisible,
        hasFocus,
        lastInteractionAt,
        updatedAt: now,
      };
      writeTabRegistry(registry);

      let winner = null;
      for (const entry of Object.values(registry)) {
        if (!winner || isBetterLeader(entry, winner)) {
          winner = entry;
        }
      }
      return Boolean(winner && winner.tabId === TAB_ID);
    } catch {
      return isEligible;
    }
  }

  function readNotifiedBudgetToasts() {
    try {
      const raw = localStorage.getItem(BUDGET_TOAST_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function markBudgetToastNotified(key) {
    try {
      const map = readNotifiedBudgetToasts();
      const todayKey = getYouTubeDayKey(Date.now(), dayStartHour);
      for (const existing of Object.keys(map)) {
        if (!existing.startsWith(`${todayKey}:`)) {
          delete map[existing];
        }
      }
      map[key] = true;
      localStorage.setItem(BUDGET_TOAST_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage errors
    }
  }

  function checkBudgetReminderToasts(today) {
    if (document.visibilityState !== 'visible') {
      return;
    }
    const todayKey = getYouTubeDayKey(Date.now(), dayStartHour);
    const notified = readNotifiedBudgetToasts();
    const totalLimitMs = totalBudgetMinutes > 0 ? totalBudgetMinutes * 60 * 1000 : 0;
    const shortsLimitMs = shortsBudgetMinutes > 0 ? shortsBudgetMinutes * 60 * 1000 : 0;

    const categories = [];
    if (totalLimitMs > 0) {
      const ratio = today.totalMs / totalLimitMs;
      const leftMs = Math.max(1000, totalLimitMs - today.totalMs);
      categories.push({
        baseKey: `${todayKey}:total:${totalBudgetMinutes}`,
        ratio,
        milestones: [
          { id: '100', threshold: 1, msg: 'Total daily budget reached' },
          { id: '90', threshold: 0.9, msg: `Total budget almost up · ${formatShortDuration(leftMs)} left` },
          { id: '80', threshold: 0.8, msg: `Total budget · ${formatShortDuration(leftMs)} left` },
          { id: '50', threshold: 0.5, msg: `Total budget halfway · ${formatShortDuration(leftMs)} left` },
        ],
      });
    }
    if (shortsLimitMs > 0) {
      const ratio = today.shortsMs / shortsLimitMs;
      const leftMs = Math.max(1000, shortsLimitMs - today.shortsMs);
      categories.push({
        baseKey: `${todayKey}:shortsTime:${shortsBudgetMinutes}`,
        ratio,
        milestones: [
          { id: '100', threshold: 1, msg: 'Shorts time budget reached' },
          { id: '90', threshold: 0.9, msg: `Shorts budget almost up · ${formatShortDuration(leftMs)} left` },
          { id: '80', threshold: 0.8, msg: `Shorts budget · ${formatShortDuration(leftMs)} left` },
          { id: '50', threshold: 0.5, msg: `Shorts budget halfway · ${formatShortDuration(leftMs)} left` },
        ],
      });
    }
    if (shortsCountBudget > 0) {
      const ratio = today.shortsCount / shortsCountBudget;
      const left = Math.max(1, shortsCountBudget - today.shortsCount);
      categories.push({
        baseKey: `${todayKey}:shortsCount:${shortsCountBudget}`,
        ratio,
        milestones: [
          { id: '100', threshold: 1, msg: 'Shorts count budget reached' },
          { id: '90', threshold: 0.9, msg: `Shorts count almost up · ${left} left` },
          { id: '80', threshold: 0.8, msg: `Shorts count · ${left} left` },
          { id: '50', threshold: 0.5, msg: `Shorts count halfway · ${left} left` },
        ],
      });
    }

    for (const cat of categories) {
      // Find the highest milestone already reached; mark lower ones notified so we never spam.
      let triggered = false;
      for (const m of cat.milestones) {
        if (cat.ratio >= m.threshold) {
          const key = `${cat.baseKey}:${m.id}`;
          if (!triggered) {
            if (!notified[key]) {
              markBudgetToastNotified(key);
              showToast(m.msg);
              triggered = true;
            } else {
              break; // Highest reached milestone was already shown
            }
          } else {
            markBudgetToastNotified(key);
          }
        }
      }
      if (triggered) {
        break; // Show at most one toast per tick
      }
    }
  }

  function applyPillBudgetState(pill, today) {
    const budgetClasses = [
      'yt-assist-budget-total-warn',
      'yt-assist-budget-total-over',
      'yt-assist-budget-shorts-warn',
      'yt-assist-budget-shorts-over',
    ];
    pill.classList.remove(...budgetClasses);

    const totalLimitMs = totalBudgetMinutes > 0 ? totalBudgetMinutes * 60 * 1000 : 0;
    const shortsLimitMs = shortsBudgetMinutes > 0 ? shortsBudgetMinutes * 60 * 1000 : 0;
    const totalRatio = totalLimitMs > 0 ? today.totalMs / totalLimitMs : 0;
    const shortsTimeRatio = shortsLimitMs > 0 ? today.shortsMs / shortsLimitMs : 0;
    const shortsCountRatio = shortsCountBudget > 0 ? today.shortsCount / shortsCountBudget : 0;
    const shortsRatio = Math.max(shortsTimeRatio, shortsCountRatio);

    if (shortsRatio >= 1) {
      pill.classList.add('yt-assist-budget-shorts-over');
    } else if (shortsRatio >= 0.8) {
      pill.classList.add('yt-assist-budget-shorts-warn');
    } else if (totalRatio >= 1) {
      pill.classList.add('yt-assist-budget-total-over');
    } else if (totalRatio >= 0.8) {
      pill.classList.add('yt-assist-budget-total-warn');
    }

    checkBudgetReminderToasts(today);
  }

  function getVisibleRect(el) {
    if (!el || !el.isConnected) {
      return null;
    }
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      parseFloat(style.opacity || '1') <= 0.05
    ) {
      return null;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) {
      return null;
    }
    return rect;
  }

  function rectsOverlap(a, b, pad) {
    return (
      a.left < b.right + pad &&
      a.right > b.left - pad &&
      a.top < b.bottom + pad &&
      a.bottom > b.top - pad
    );
  }

  function positionPlayerCopyButton(player, btn) {
    if (!player || !btn || !player.isConnected || !btn.isConnected) {
      return;
    }
    const playerRect = player.getBoundingClientRect();
    if (playerRect.width < 120 || playerRect.height < 80) {
      return;
    }

    const infoBtnRect = getVisibleRect(
      (player.closest('ytd-reel-video-renderer[is-active]') || player).querySelector('.ytp-cards-button')
    );
    const btnSize = infoBtnRect ? Math.round(Math.min(44, Math.max(32, infoBtnRect.height))) : 36;
    const baseMargin = 14;
    const pad = 8;
    const obstacles = [];

    const overlayEls = [
      document.getElementById(PILL_ID),
      document.getElementById(POPOVER_ID),
    ];
    for (const el of overlayEls) {
      if (!el || el.hidden) {
        continue;
      }
      const rect = getVisibleRect(el);
      if (rect) {
        obstacles.push(rect);
      }
    }

    const scope = player.closest('ytd-reel-video-renderer[is-active]') || player;
    const ytSelectors = [
      '.ytp-chrome-top-buttons > *',
      '.ytp-cards-button',
      '.ytp-cards-teaser',
      '.ytp-iv-drawer',
      '.ytp-popup',
      '.ytp-paid-content-overlay',
      'ytd-reel-player-header-renderer',
      'reel-player-header-renderer',
      '.ytd-shorts-player-controls',
    ];
    for (const sel of ytSelectors) {
      for (const el of scope.querySelectorAll(sel)) {
        if (el === btn || el.contains(btn)) {
          continue;
        }
        const rect = getVisibleRect(el);
        if (
          rect &&
          rect.right > playerRect.left + playerRect.width * 0.35 &&
          rect.left < playerRect.right &&
          rect.bottom > playerRect.top &&
          rect.top < playerRect.top + playerRect.height * 0.7
        ) {
          obstacles.push(rect);
        }
      }
    }

    const topSet = new Set([baseMargin, baseMargin + btnSize + pad, baseMargin + (btnSize + pad) * 2, baseMargin + (btnSize + pad) * 3]);
    const rightSet = new Set([baseMargin]);
    for (const obs of obstacles) {
      const nextTop = Math.ceil(obs.bottom - playerRect.top) + pad;
      if (nextTop >= baseMargin && nextTop <= playerRect.height * 0.72 - btnSize) {
        topSet.add(nextTop);
      }
      const nextRight = Math.ceil(playerRect.right - obs.left) + pad;
      if (nextRight >= baseMargin && nextRight <= playerRect.width - btnSize - baseMargin) {
        rightSet.add(nextRight);
      }
    }

    // Shift strictly downwards along the right edge first; only shift left if no vertical slot fits.
    const sortedTops = Array.from(topSet).sort((a, b) => a - b);
    const sortedRights = Array.from(rightSet).sort((a, b) => a - b);
    const candidates = [];
    for (const right of sortedRights) {
      for (const top of sortedTops) {
        candidates.push({ top, right });
      }
    }

    let chosen = { top: baseMargin, right: baseMargin };
    for (const cand of candidates) {
      const box = {
        left: playerRect.right - cand.right - btnSize,
        right: playerRect.right - cand.right,
        top: playerRect.top + cand.top,
        bottom: playerRect.top + cand.top + btnSize,
      };
      if (
        box.left < playerRect.left + baseMargin ||
        box.bottom > playerRect.top + playerRect.height * 0.72
      ) {
        continue;
      }
      if (!obstacles.some((obs) => rectsOverlap(box, obs, pad))) {
        chosen = cand;
        break;
      }
    }

    const sizePx = `${btnSize}px`;
    const topPx = `${chosen.top}px`;
    const rightPx = `${chosen.right}px`;
    if (btn.style.width !== sizePx) {
      btn.style.width = sizePx;
      btn.style.height = sizePx;
    }
    if (btn.style.top !== topPx) {
      btn.style.top = topPx;
    }
    if (btn.style.right !== rightPx) {
      btn.style.right = rightPx;
    }
  }

  function ensurePlayerCopyButton() {
    const path = window.location.pathname;
    const isMediaPage = path === '/watch' || path.startsWith('/shorts/');
    let btn = document.getElementById(PLAYER_COPY_ID);

    if (!extensionEnabled || !isMediaPage) {
      if (btn) {
        btn.remove();
      }
      return;
    }

    const player =
      path.startsWith('/shorts/')
        ? document.querySelector('ytd-reel-video-renderer[is-active] .html5-video-player, #shorts-player.html5-video-player, #shorts-player')
        : document.querySelector('#movie_player.html5-video-player, ytd-watch-flexy .html5-video-player');

    if (!player) {
      return;
    }

    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = PLAYER_COPY_ID;
      btn.className = 'yt-assist-player-copy';
      btn.title = 'Copy clean link (Shift+click for timestamp)';
      btn.setAttribute('aria-label', 'Copy clean YouTube link');
      btn.innerHTML = COPY_LINK_SVG;
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        copyCleanLink(Boolean(e.shiftKey || e.altKey));
        btn.classList.add('copied');
        btn.innerHTML = COPY_CHECK_SVG;
        clearTimeout(btn._ytCopiedTimer);
        btn._ytCopiedTimer = setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = COPY_LINK_SVG;
        }, 1500);
      });
    }

    if (!player.dataset.ytAssistCopyHoverBound) {
      player.dataset.ytAssistCopyHoverBound = '1';
      let lastMoveCheck = 0;
      let hideTimer = null;

      const scheduleHide = () => {
        if (hideTimer !== null) {
          clearTimeout(hideTimer);
        }
        hideTimer = setTimeout(() => {
          delete player.dataset.ytCopyActive;
          hideTimer = null;
        }, 3500);
      };

      const markCopyActive = () => {
        if (player.dataset.ytCopyActive !== '1') {
          player.dataset.ytCopyActive = '1';
        }
        scheduleHide();
      };

      player.addEventListener('pointerenter', () => {
        markCopyActive();
        const currentBtn = document.getElementById(PLAYER_COPY_ID);
        if (currentBtn && currentBtn.parentElement === player) {
          positionPlayerCopyButton(player, currentBtn);
        }
      });
      player.addEventListener('mousemove', () => {
        markCopyActive();
        const now = Date.now();
        if (now - lastMoveCheck < 150) {
          return;
        }
        lastMoveCheck = now;
        const currentBtn = document.getElementById(PLAYER_COPY_ID);
        if (currentBtn && currentBtn.parentElement === player) {
          positionPlayerCopyButton(player, currentBtn);
        }
      });
      player.addEventListener('pointerleave', () => {
        if (hideTimer !== null) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
        delete player.dataset.ytCopyActive;
      });
    }

    if (btn.parentElement !== player) {
      player.appendChild(btn);
    }
    positionPlayerCopyButton(player, btn);
  }

  function startTracking() {
    ensurePlayerCopyButton();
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
      const hasFocus = document.hasFocus();
      const isPlaying = isAnyVideoPlaying();
      checkShortsFrictionGate();
      if (keepAutoplayOff) {
        disableYouTubeAutoplay();
      }
      const isRecentlyActive = now - lastInteractionAt < IDLE_STOP_MS;
      const isEligible = isPlaying || (isVisible && isRecentlyActive);

      const isLeader = electActiveTab(now, isEligible, isPlaying, isVisible, hasFocus);

      if (isLeader) {
        if (isPlaying) {
          recordMediaVisitIfNew();
        }
        reclassifyCurrentVisitAsMusicIfNeeded();
        applySmartPlaybackSpeed(false);
        const surface = getSurfaceType();

        if (surface === 'video' || surface === 'music') {
          if (isPlaying) {
            videoPausedAt = 0;
          } else if (videoPausedAt === 0) {
            videoPausedAt = now;
          }
        } else {
          videoPausedAt = 0;
        }

        const effectiveSurface =
          (surface === 'video' || surface === 'music') &&
          !isPlaying &&
          videoPausedAt > 0 &&
          now - videoPausedAt >= PAUSED_TO_BROWSE_MS
            ? 'browse'
            : surface;

        pendingDelta.totalMs += TICK_INTERVAL_MS;
        if (effectiveSurface === 'shorts') {
          pendingDelta.shortsMs += TICK_INTERVAL_MS;
        } else if (effectiveSurface === 'music') {
          pendingDelta.musicMs += TICK_INTERVAL_MS;
        } else if (effectiveSurface === 'video') {
          pendingDelta.videoMs += TICK_INTERVAL_MS;
          if (currentVisit.key === getCanonicalMediaKey() && !currentVisit.asMusic) {
            currentVisit.recentVideoMs += TICK_INTERVAL_MS;
          }
        } else {
          pendingDelta.browseMs += TICK_INTERVAL_MS;
        }
        checkBreakReminder();
        renderOverlay();
      } else {
        if (hasPendingDelta()) {
          flushUsage();
        }
        if (isVisible) {
          reclassifyCurrentVisitAsMusicIfNeeded();
          renderOverlay();
        }
      }
      if (isVisible) {
        ensurePlayerCopyButton();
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
      ensurePlayerCopyButton();
      requestAnimationFrame(() => {
        ensurePlayerCopyButton();
      });
    });

    window.addEventListener('resize', clampFloatingPositionOnResize);
    window.addEventListener('pagehide', () => {
      removeTabFromRegistry();
      flushToLocalBackupSync();
      flushUsage();
    });
    window.addEventListener('beforeunload', removeTabFromRegistry);
    window.addEventListener('popstate', () => {
      checkShortsFrictionGate();
    });
    window.addEventListener('yt-navigate-finish', () => {
      videoPausedAt = 0;
      lastSpeedAppliedKey = '';
      markUserActive();
      reclassifyCurrentVisitAsMusicIfNeeded();
      applySmartPlaybackSpeed(false);
      checkShortsFrictionGate();
      if (keepAutoplayOff) {
        disableYouTubeAutoplay();
      }
      ensurePlayerCopyButton();
      renderOverlay();
    });
    window.addEventListener('yt-page-data-updated', () => {
      reclassifyCurrentVisitAsMusicIfNeeded();
      checkShortsFrictionGate();
      ensurePlayerCopyButton();
      renderOverlay();
    });
    window.addEventListener('yt-player-updated', () => {
      reclassifyCurrentVisitAsMusicIfNeeded();
      ensurePlayerCopyButton();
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

    document.addEventListener(
      'keydown',
      (event) => {
        if (!extensionEnabled) {
          return;
        }
        if (event.key === 'Escape' && !event.altKey && !event.ctrlKey && !event.metaKey) {
          if (isPopoverOpen) {
            event.preventDefault();
            if (isShortcutsOpen) {
              isShortcutsOpen = false;
            } else {
              isPopoverOpen = false;
            }
            renderOverlay();
          }
          return;
        }
        if (!event.altKey || event.ctrlKey || event.metaKey) {
          return;
        }
        if (isTypingTarget(event.target)) {
          return;
        }
        const key = event.key.toLowerCase();
        if (key === 'o' && !event.shiftKey) {
          event.preventDefault();
          toggleOverlayShortcut();
        } else if (key === 'p' && !event.shiftKey) {
          event.preventDefault();
          if (overlayMode === 'off' || (document.fullscreenElement && hiddenInFullscreen)) {
            showToast('Overlay is hidden (Alt+O to show)');
          } else {
            isPopoverOpen = !isPopoverOpen;
            if (!isPopoverOpen) {
              isShortcutsOpen = false;
            }
            renderOverlay();
          }
        } else if (key === 'f' && !event.shiftKey) {
          event.preventDefault();
          zenMode = !zenMode;
          const root = document.documentElement;
          if (root) {
            if (zenMode) {
              root.dataset.ytZenMode = '1';
            } else {
              delete root.dataset.ytZenMode;
            }
          }
          showToast(zenMode ? 'Zen mode on' : 'Zen mode off');
        } else if (key === 'c') {
          event.preventDefault();
          copyCleanLink(event.shiftKey);
        }
      },
      true
    );
  }

  function isTypingTarget(target) {
    if (!(target instanceof Element)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function isInWindDownWindow() {
    if (!windDownEnabled) {
      return false;
    }
    const hour = new Date().getHours();
    const start = Number(windDownStartHour) % 24;
    const end = Number(windDownEndHour) % 24;
    if (start === end) {
      return false;
    }
    return start > end ? hour >= start || hour < end : hour >= start && hour < end;
  }

  function getUnderBudgetStreakDays() {
    if (totalBudgetMinutes <= 0) {
      return 0;
    }
    const limitMs = totalBudgetMinutes * 60 * 1000;
    const todayStart = getYouTubeDayStartDate(Date.now(), dayStartHour);
    let streak = 0;
    for (let i = 1; i <= 365; i += 1) {
      const dayDate = new Date(todayStart.getTime());
      dayDate.setDate(dayDate.getDate() - i);
      const dayBucket = sumDaySeries(getDayHourlySeries(dayDate));
      if (dayBucket.totalMs > 0 && dayBucket.totalMs <= limitMs) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }

  function closeShortsGate(resume) {
    if (shortsGateAutoCloseTimer !== null) {
      clearTimeout(shortsGateAutoCloseTimer);
      shortsGateAutoCloseTimer = null;
    }
    if (shortsGatePauseTimer !== null) {
      clearInterval(shortsGatePauseTimer);
      shortsGatePauseTimer = null;
    }
    const gate = document.getElementById(SHORTS_GATE_ID);
    if (gate) {
      gate.remove();
    }
    isShortsGateOpen = false;
    if (resume) {
      for (const v of pausedVideosByGate) {
        if (v && v.isConnected) {
          v.play().catch(() => {});
        }
      }
      const activeShort = document.querySelector('ytd-reel-video-renderer[is-active] video, #shorts-player video');
      if (activeShort && activeShort.paused && !activeShort.ended) {
        activeShort.play().catch(() => {});
      }
    }
    pausedVideosByGate = [];
  }

  function pauseShortsVideosForGate() {
    for (const v of document.querySelectorAll('video')) {
      if (!v.paused && !v.ended) {
        v.pause();
        if (!pausedVideosByGate.includes(v)) {
          pausedVideosByGate.push(v);
        }
      }
    }
  }

  function isShortsPath() {
    const p = window.location.pathname;
    return p === '/shorts' || p.startsWith('/shorts/');
  }

  function checkShortsFrictionGate() {
    const onShorts = isShortsPath();
    if (!onShorts) {
      lastPathWasShorts = false;
      if (isShortsGateOpen) {
        closeShortsGate(false);
      }
      return;
    }
    if (!extensionEnabled || !shortsGateEnabled) {
      lastPathWasShorts = false;
      return;
    }
    const enteredFromNonShorts = !lastPathWasShorts;
    lastPathWasShorts = true;
    if (!enteredFromNonShorts || isShortsGateOpen) {
      return;
    }

    isShortsGateOpen = true;
    pausedVideosByGate = [];
    pauseShortsVideosForGate();

    // Keep catching the initial Short if YouTube mounts/autoplays it just after navigation.
    if (shortsGatePauseTimer !== null) {
      clearInterval(shortsGatePauseTimer);
    }
    shortsGatePauseTimer = setInterval(() => {
      if (!isShortsGateOpen) {
        clearInterval(shortsGatePauseTimer);
        shortsGatePauseTimer = null;
        return;
      }
      pauseShortsVideosForGate();
    }, 120);

    const today = sumDaySeries(getDisplayTodaySeries());
    const shortsLimitMs = shortsBudgetMinutes > 0 ? shortsBudgetMinutes * 60 * 1000 : 0;
    const timeRatio = shortsLimitMs > 0 ? today.shortsMs / shortsLimitMs : 0;
    const countRatio = shortsCountBudget > 0 ? today.shortsCount / shortsCountBudget : 0;
    const isOverBudget = Math.max(timeRatio, countRatio) >= 1;

    const existing = document.getElementById(SHORTS_GATE_ID);
    if (existing) {
      existing.remove();
    }

    const backdrop = document.createElement('div');
    backdrop.id = SHORTS_GATE_ID;
    backdrop.className = 'yt-assist-gate-backdrop';
    const secs = normalizeGateSeconds(shortsGateSeconds);
    backdrop.innerHTML = `
      <div class="yt-assist-gate-card${isOverBudget ? ' is-over' : ''}" role="dialog" aria-modal="true" aria-label="Nudge Before Shorts">
        <div class="yt-assist-gate-orb" aria-hidden="true"><span></span></div>
        ${isOverBudget ? '<span class="yt-assist-gate-badge">Shorts budget reached</span>' : ''}
        <h3 class="yt-assist-gate-title">Pause, take a breather</h3>
        <p class="yt-assist-gate-text">Do we really need Shorts right now?</p>
        ${!isOverBudget ? `<div class="yt-assist-gate-progress" aria-hidden="true"><i style="transition: width ${secs}s linear;"></i></div><span class="yt-assist-gate-timer" id="yt-a-gate-timer">Auto-closes in ${secs}s</span>` : ''}
        <div class="yt-assist-gate-actions">
          <button type="button" class="yt-assist-gate-home" id="yt-a-gate-home">Back to Home</button>
          <button type="button" class="yt-assist-gate-ok" id="yt-a-gate-ok">${isOverBudget ? 'OK' : 'Continue'}</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#yt-a-gate-ok').addEventListener('click', () => {
      closeShortsGate(true);
    });
    backdrop.querySelector('#yt-a-gate-home').addEventListener('click', () => {
      closeShortsGate(false);
      window.location.href = '/';
    });

    (document.fullscreenElement || document.body).appendChild(backdrop);

    if (!isOverBudget) {
      const bar = backdrop.querySelector('.yt-assist-gate-progress > i');
      const timerEl = backdrop.querySelector('#yt-a-gate-timer');
      if (bar) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            bar.style.width = '0%';
          });
        });
      }
      let remaining = secs;
      const countdown = setInterval(() => {
        if (!isShortsGateOpen || !timerEl || !timerEl.isConnected) {
          clearInterval(countdown);
          return;
        }
        remaining -= 1;
        if (remaining > 0) {
          timerEl.textContent = `Auto-closes in ${remaining}s`;
        } else {
          clearInterval(countdown);
        }
      }, 1000);
      shortsGateAutoCloseTimer = setTimeout(() => {
        clearInterval(countdown);
        closeShortsGate(true);
      }, secs * 1000);
    }
  }

  function applyGrayscaleThumbs() {
    const root = document.documentElement;
    if (!root) {
      return;
    }
    const shouldGrayscale = Boolean(windDownGrayscale && isInWindDownWindow());
    if (shouldGrayscale) {
      if (root.dataset.ytGrayscaleThumbs !== '1') {
        root.dataset.ytGrayscaleThumbs = '1';
      }
    } else if (root.dataset.ytGrayscaleThumbs) {
      delete root.dataset.ytGrayscaleThumbs;
    }
  }

  function applyHideShorts(enabled) {
    const root = document.documentElement;
    if (!root) {
      return;
    }
    const shouldHide = Boolean(enabled || isInWindDownWindow());
    if (shouldHide) {
      if (root.dataset.ytHideShorts !== '1') {
        root.dataset.ytHideShorts = '1';
      }
    } else if (root.dataset.ytHideShorts) {
      delete root.dataset.ytHideShorts;
    }
  }

  function showToast(message) {
    const host = document.fullscreenElement || document.body;
    if (!host) {
      return;
    }
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.className = 'yt-assist-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
    }
    if (toast.parentElement !== host) {
      host.appendChild(toast);
    }
    toast.textContent = message;
    void toast.offsetWidth;
    toast.classList.add('visible');
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(() => {
      toast.classList.remove('visible');
    }, 1800);
  }

  function buildCleanYouTubeUrl(withTimestamp) {
    const path = window.location.pathname;
    if (path === '/watch') {
      const v = new URLSearchParams(window.location.search).get('v');
      if (v) {
        let url = `https://www.youtube.com/watch?v=${encodeURIComponent(v)}`;
        if (withTimestamp) {
          const videos = document.querySelectorAll('video');
          let currentSec = 0;
          for (const vid of videos) {
            if (Number.isFinite(vid.currentTime) && vid.currentTime >= 1) {
              currentSec = Math.floor(vid.currentTime);
              break;
            }
          }
          if (currentSec > 0) {
            url += `&t=${currentSec}s`;
          }
        }
        return { url, timestampSec: withTimestamp ? url.match(/&t=(\d+)s$/)?.[1] || '' : '' };
      }
    }
    if (path.startsWith('/shorts/')) {
      const shortId = path.split('/')[2];
      if (shortId) {
        return { url: `https://www.youtube.com/shorts/${encodeURIComponent(shortId)}`, timestampSec: '' };
      }
    }
    return { url: `${window.location.origin}${path}`, timestampSec: '' };
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return Promise.resolve();
    } catch {
      return Promise.reject();
    }
  }

  function copyCleanLink(withTimestamp) {
    const { url, timestampSec } = buildCleanYouTubeUrl(withTimestamp);
    copyTextToClipboard(url)
      .then(() => {
        showToast(timestampSec ? `Clean Link Copied (${formatDuration(Number(timestampSec) * 1000)})` : 'Clean Link Copied');
      })
      .catch(() => {
        showToast('Could Not Copy Link');
      });
  }

  function toggleOverlayShortcut() {
    if (overlayMode !== 'off') {
      lastActiveOverlayMode = overlayMode;
      overlayMode = 'off';
      isPopoverOpen = false;
      if (chrome.runtime && chrome.runtime.id) {
        chrome.storage.local.set({
          [LAST_ACTIVE_OVERLAY_KEY]: lastActiveOverlayMode,
          [OVERLAY_MODE_KEY]: 'off',
        });
      }
      renderOverlay();
      showToast('Overlay Hidden (Tracking Active)');
    } else {
      overlayMode = lastActiveOverlayMode === 'floating' ? 'floating' : 'masthead';
      if (chrome.runtime && chrome.runtime.id) {
        chrome.storage.local.set({ [OVERLAY_MODE_KEY]: overlayMode });
      }
      renderOverlay();
      const modeLabel = overlayMode === 'floating' ? 'Floating' : 'Masthead';
      showToast(`Overlay Shown (${modeLabel})`);
    }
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
      chrome.storage.sync.get([EXT_ENABLED_KEY, HIDE_SHORTS_KEY], (syncRes) => {
        extensionEnabled = Object.prototype.hasOwnProperty.call(syncRes, EXT_ENABLED_KEY)
          ? Boolean(syncRes[EXT_ENABLED_KEY])
          : true;

        if (!extensionEnabled) {
          return;
        }

        hideShorts = Object.prototype.hasOwnProperty.call(syncRes, HIDE_SHORTS_KEY)
          ? Boolean(syncRes[HIDE_SHORTS_KEY])
          : false;
        applyHideShorts(hideShorts);

        chrome.storage.local.get(
          [
            HOURLY_USAGE_KEY,
            LEGACY_USAGE_DAYS_KEY,
            CURRENT_SESSION_KEY,
            TRACKING_SINCE_KEY,
            DAY_START_HOUR_KEY,
            OVERLAY_MODE_KEY,
            LAST_ACTIVE_OVERLAY_KEY,
            FLOATING_POS_KEY,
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
            if (localRes[LAST_ACTIVE_OVERLAY_KEY] === 'masthead' || localRes[LAST_ACTIVE_OVERLAY_KEY] === 'floating') {
              lastActiveOverlayMode = localRes[LAST_ACTIVE_OVERLAY_KEY];
            }
            if (localRes[OVERLAY_MODE_KEY]) {
              overlayMode = localRes[OVERLAY_MODE_KEY];
              if (overlayMode === 'masthead' || overlayMode === 'floating') {
                lastActiveOverlayMode = overlayMode;
              }
            }
            if (localRes[FLOATING_POS_KEY]) {
              floatingPos = localRes[FLOATING_POS_KEY];
            }
            if (Object.prototype.hasOwnProperty.call(localRes, BREAK_MINUTES_KEY)) {
              breakReminderMinutes = Number(localRes[BREAK_MINUTES_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, CUSTOM_BREAK_TASKS_KEY)) {
              customBreakTasks = normalizeCustomTasks(localRes[CUSTOM_BREAK_TASKS_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SPEED_VIDEO_KEY)) {
              speedVideo = normalizeSpeed(localRes[SPEED_VIDEO_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SPEED_MUSIC_KEY)) {
              speedMusic = normalizeSpeed(localRes[SPEED_MUSIC_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SPEED_SHORTS_KEY)) {
              speedShorts = normalizeSpeed(localRes[SPEED_SHORTS_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, TOTAL_BUDGET_KEY)) {
              totalBudgetMinutes = Number(localRes[TOTAL_BUDGET_KEY]) || 0;
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_BUDGET_KEY)) {
              shortsBudgetMinutes = Number(localRes[SHORTS_BUDGET_KEY]) || 0;
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_COUNT_BUDGET_KEY)) {
              shortsCountBudget = Number(localRes[SHORTS_COUNT_BUDGET_KEY]) || 0;
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_KEY)) {
              shortsGateEnabled = Boolean(localRes[SHORTS_GATE_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, SHORTS_GATE_SECONDS_KEY)) {
              shortsGateSeconds = normalizeGateSeconds(localRes[SHORTS_GATE_SECONDS_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, KEEP_AUTOPLAY_OFF_KEY)) {
              keepAutoplayOff = Boolean(localRes[KEEP_AUTOPLAY_OFF_KEY]);
              if (keepAutoplayOff) {
                disableYouTubeAutoplay();
              }
            }
            if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_ENABLED_KEY)) {
              windDownEnabled = Boolean(localRes[WIND_DOWN_ENABLED_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_START_KEY)) {
              windDownStartHour = Number(localRes[WIND_DOWN_START_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_END_KEY)) {
              windDownEndHour = Number(localRes[WIND_DOWN_END_KEY]);
            }
            if (Object.prototype.hasOwnProperty.call(localRes, WIND_DOWN_GRAYSCALE_KEY)) {
              windDownGrayscale = Boolean(localRes[WIND_DOWN_GRAYSCALE_KEY]);
            }
            applyHideShorts(hideShorts);
            applyGrayscaleThumbs();
            hourlyUsage = migrateLegacyDaysIfNeeded(localRes);
            currentSession = localRes[CURRENT_SESSION_KEY] || null;
            breakState = localRes[BREAK_STATE_KEY] || { elapsedMs: 0, lastTickAt: Date.now() };
            trackingSince = localRes[TRACKING_SINCE_KEY] || getYouTubeDayKey(Date.now(), dayStartHour);
            checkShortsFrictionGate();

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
                    musicMs: Math.max(Number(prev.musicMs || 0), Number(b.musicMs || 0)),
                    shortsMs: Math.max(Number(prev.shortsMs || 0), Number(b.shortsMs || 0)),
                    browseMs: Math.max(Number(prev.browseMs || 0), Number(b.browseMs || 0)),
                    videosCount: Math.max(Number(prev.videosCount || 0), Number(b.videosCount || 0)),
                    musicCount: Math.max(Number(prev.musicCount || 0), Number(b.musicCount || 0)),
                    shortsCount: Math.max(Number(prev.shortsCount || 0), Number(b.shortsCount || 0)),
                  };
                  if (
                    next.totalMs !== prev.totalMs ||
                    next.musicMs !== (prev.musicMs || 0) ||
                    next.videosCount !== prev.videosCount ||
                    next.musicCount !== (prev.musicCount || 0) ||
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
                if (area === 'sync') {
                  if (changes[HIDE_SHORTS_KEY]) {
                    hideShorts = Boolean(changes[HIDE_SHORTS_KEY].newValue);
                    applyHideShorts(hideShorts);
                  }
                  return;
                }
                if (area !== 'local') {
                  return;
                }
                if (changes[LAST_RESET_AT_KEY]) {
                  hourlyUsage = {};
                  currentSession = null;
                  pendingDelta = createEmptyBucket();
                  breakState = { elapsedMs: 0, lastTickAt: Date.now() };
                  trackingSince = getYouTubeDayKey(Date.now(), dayStartHour);
                  lastCountedUrl = '';
                  currentVisit = { key: '', asMusic: false, recentVideoMs: 0, flushedCount: false };
                  clearLocalBackup();
                  renderOverlay();
                } else if (changes[HOURLY_USAGE_KEY] && changes[HOURLY_USAGE_KEY].newValue) {
                  hourlyUsage = changes[HOURLY_USAGE_KEY].newValue;
                  if (changes[TRACKING_SINCE_KEY] && changes[TRACKING_SINCE_KEY].newValue) {
                    trackingSince = changes[TRACKING_SINCE_KEY].newValue;
                  }
                  if (changes[CURRENT_SESSION_KEY]) {
                    currentSession = changes[CURRENT_SESSION_KEY].newValue || null;
                  }
                  if (changes[BREAK_STATE_KEY] && changes[BREAK_STATE_KEY].newValue) {
                    breakState = changes[BREAK_STATE_KEY].newValue;
                  }
                  saveLocalBackup(hourlyUsage, trackingSince, currentSession);
                  renderOverlay();
                } else {
                  if (changes[CURRENT_SESSION_KEY]) {
                    currentSession = changes[CURRENT_SESSION_KEY].newValue || null;
                    renderOverlay();
                  }
                  if (changes[BREAK_STATE_KEY] && changes[BREAK_STATE_KEY].newValue) {
                    breakState = changes[BREAK_STATE_KEY].newValue;
                  }
                }
                if (changes[DAY_START_HOUR_KEY]) {
                  dayStartHour = Number(changes[DAY_START_HOUR_KEY].newValue ?? 9);
                  renderOverlay();
                }
                if (changes[OVERLAY_MODE_KEY]) {
                  const prevMode = overlayMode;
                  overlayMode = changes[OVERLAY_MODE_KEY].newValue || 'masthead';
                  if (overlayMode === 'masthead' || overlayMode === 'floating') {
                    lastActiveOverlayMode = overlayMode;
                  }
                  if (overlayMode !== prevMode && (overlayMode === 'masthead' || overlayMode === 'floating')) {
                    // Always reset to default spot when switching via popup/shortcut (not drag pull-out).
                    if (!changes[FLOATING_POS_KEY]) {
                      floatingPos = null;
                      chrome.storage.local.remove([FLOATING_POS_KEY]);
                    }
                  }
                  renderOverlay();
                }
                if (changes[FLOATING_POS_KEY]) {
                  floatingPos = changes[FLOATING_POS_KEY].newValue || null;
                  renderOverlay();
                }
                if (changes[BREAK_MINUTES_KEY]) {
                  breakReminderMinutes = Number(changes[BREAK_MINUTES_KEY].newValue ?? 60);
                }
                if (changes[CUSTOM_BREAK_TASKS_KEY]) {
                  customBreakTasks = normalizeCustomTasks(changes[CUSTOM_BREAK_TASKS_KEY].newValue);
                }
                if (changes[SPEED_VIDEO_KEY]) {
                  speedVideo = normalizeSpeed(changes[SPEED_VIDEO_KEY].newValue);
                  applySmartPlaybackSpeed(true);
                }
                if (changes[SPEED_MUSIC_KEY]) {
                  speedMusic = normalizeSpeed(changes[SPEED_MUSIC_KEY].newValue);
                  applySmartPlaybackSpeed(true);
                }
                if (changes[SPEED_SHORTS_KEY]) {
                  speedShorts = normalizeSpeed(changes[SPEED_SHORTS_KEY].newValue);
                  applySmartPlaybackSpeed(true);
                }
                if (changes[TOTAL_BUDGET_KEY]) {
                  totalBudgetMinutes = Number(changes[TOTAL_BUDGET_KEY].newValue ?? 0);
                  renderOverlay();
                }
                if (changes[SHORTS_BUDGET_KEY]) {
                  shortsBudgetMinutes = Number(changes[SHORTS_BUDGET_KEY].newValue ?? 0);
                  renderOverlay();
                }
                if (changes[SHORTS_COUNT_BUDGET_KEY]) {
                  shortsCountBudget = Number(changes[SHORTS_COUNT_BUDGET_KEY].newValue ?? 0);
                  renderOverlay();
                }
                if (changes[SHORTS_GATE_KEY]) {
                  shortsGateEnabled = Boolean(changes[SHORTS_GATE_KEY].newValue);
                  checkShortsFrictionGate();
                }
                if (changes[SHORTS_GATE_SECONDS_KEY]) {
                  shortsGateSeconds = normalizeGateSeconds(changes[SHORTS_GATE_SECONDS_KEY].newValue);
                }
                if (changes[KEEP_AUTOPLAY_OFF_KEY]) {
                  keepAutoplayOff = Boolean(changes[KEEP_AUTOPLAY_OFF_KEY].newValue);
                  if (keepAutoplayOff) {
                    disableYouTubeAutoplay();
                  }
                }
                if (changes[WIND_DOWN_ENABLED_KEY]) {
                  windDownEnabled = Boolean(changes[WIND_DOWN_ENABLED_KEY].newValue);
                  applyHideShorts(hideShorts);
                  applyGrayscaleThumbs();
                  renderOverlay();
                }
                if (changes[WIND_DOWN_START_KEY]) {
                  windDownStartHour = Number(changes[WIND_DOWN_START_KEY].newValue ?? 23);
                  applyHideShorts(hideShorts);
                  applyGrayscaleThumbs();
                  renderOverlay();
                }
                if (changes[WIND_DOWN_END_KEY]) {
                  windDownEndHour = Number(changes[WIND_DOWN_END_KEY].newValue ?? 7);
                  applyHideShorts(hideShorts);
                  applyGrayscaleThumbs();
                  renderOverlay();
                }
                if (changes[WIND_DOWN_GRAYSCALE_KEY]) {
                  windDownGrayscale = Boolean(changes[WIND_DOWN_GRAYSCALE_KEY].newValue);
                  applyGrayscaleThumbs();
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
