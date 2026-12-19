(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const AUTO_EXPAND_KEY = 'ytAutoExpandDesc';
  const HIDE_FUNDRAISER_KEY = 'ytHideFundraiser';
  const MODES = ['suggestions', 'comments', 'ask'];
  const MODE_LABELS = {
    suggestions: 'Suggestions',
    comments: 'Comments',
    ask: 'Ask AI',
  };

  const PLACEHOLDER_ID = 'yt-cs-comments-placeholder';
  const BAR_ID = 'yt-cs-control-bar';
  const CHAT_BAR_ID = 'yt-cs-chat-bar';
  const FUNDRAISER_BAR_ID = 'yt-cs-fundraiser-bar';
  const FUNDRAISER_PLACEHOLDER_ID = 'yt-cs-fundraiser-placeholder';
  const FUNDRAISER_SHELF_CLASS = 'yt-cs-fundraiser-shelf';
  const ASK_NOTICE_ID = 'yt-cs-ask-notice';

  const compactFormatter = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  let extensionEnabled = true;
  let currentMode = 'suggestions';
  let autoExpandDesc = true;
  let hideFundraiser = false;
  let syncScheduled = false;
  let lastScrollDispatch = 0;
  let askTriggeredForUrl = '';
  let wasAskPanelExpanded = false;
  let isChatCollapsed = false;
  let isFundraiserCollapsed = true;
  let autoCollapsedByScroll = false;
  let lastAutoCollapseTime = 0;
  let prevCommentsScrollTop = 0;
  let sawCollapsedChat = false;
  let lastHasChat = false;
  let descriptionExpandedForUrl = '';
  let cachedCommentCount = '';
  const boundScrollContainers = new WeakSet();

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

  function isWatchPage() {
    if (window.location.pathname !== '/watch') {
      return false;
    }
    const flexy = getWatchFlexy();
    return Boolean(flexy && !flexy.hasAttribute('hidden'));
  }

  function getWatchFlexy() {
    return document.querySelector('ytd-watch-flexy:not([hidden])') || document.querySelector('ytd-watch-flexy');
  }

  function formatCompactCount(rawText) {
    if (!rawText) {
      return '';
    }
    const trimmed = rawText.trim();
    const alreadyCompact = /^(\d+(?:[.,]\d+)?)\s*([KMB])$/i.exec(trimmed);
    if (alreadyCompact) {
      return `${alreadyCompact[1]}${alreadyCompact[2].toUpperCase()}`;
    }
    const match = trimmed.replace(/,/g, '').match(/\d+/);
    if (!match) {
      return '';
    }
    const num = Number(match[0]);
    if (!Number.isFinite(num) || num <= 0) {
      return '';
    }
    return compactFormatter.format(num);
  }

  function updateCommentCount(flexy) {
    const countEl = flexy?.querySelector(
      'ytd-comments#comments ytd-comments-header-renderer #count, ytd-comments-entry-point-header-renderer #count, ytd-comments-entry-point-header-renderer #comment-count, #comment-teaser #count'
    );
    if (countEl) {
      const formatted = formatCompactCount(countEl.textContent || '');
      if (formatted) {
        cachedCommentCount = formatted;
        return;
      }
    }

    const videoId = new URLSearchParams(window.location.search).get('v');
    if (!videoId) {
      return;
    }
    try {
      window.dispatchEvent(new CustomEvent('yt-assist-probe-music'));
    } catch {
      // Ignore
    }
    const ds = document.documentElement ? document.documentElement.dataset : null;
    if (ds && ds.ytAssistCommentVideoId === videoId && ds.ytAssistCommentCount) {
      const formatted = formatCompactCount(ds.ytAssistCommentCount);
      if (formatted) {
        cachedCommentCount = formatted;
      }
    }
  }

  function findLiveChatFrame(flexy) {
    const chatEl = flexy?.querySelector('ytd-live-chat-frame#chat');
    if (!chatEl || chatEl.hasAttribute('hidden')) {
      return null;
    }
    if (chatEl.childElementCount === 0) {
      return null;
    }
    return chatEl;
  }

  function findLiveChatButton(flexy) {
    const buttons = flexy?.querySelectorAll(
      '#above-the-fold button, #actions button, ytd-watch-metadata button, #flexible-item-buttons button, #top-level-buttons-computed button'
    );
    if (!buttons) {
      return null;
    }
    for (const btn of buttons) {
      if (btn.hasAttribute('hidden') || btn.closest('[hidden]') || btn.offsetParent === null) {
        continue;
      }
      const label = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
      const text = (btn.textContent || '').trim().toLowerCase();
      if (
        text === 'live chat' ||
        text === 'show chat' ||
        text === 'show chat replay' ||
        label === 'live chat' ||
        label === 'show chat' ||
        label === 'show chat replay'
      ) {
        return btn;
      }
    }
    return null;
  }

  function isLiveChatButtonTarget(target, flexy) {
    if (!(target instanceof Element) || !flexy) {
      return false;
    }
    const btn = target.closest('button, yt-button-shape, ytd-button-renderer');
    if (!btn) {
      return false;
    }
    const liveChatBtn = findLiveChatButton(flexy);
    if (liveChatBtn && (btn === liveChatBtn || btn.contains(liveChatBtn) || liveChatBtn.contains(btn))) {
      return true;
    }
    const label = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
    const text = (btn.textContent || '').trim().toLowerCase();
    return Boolean(
      btn.closest('#above-the-fold, #actions, ytd-watch-metadata') &&
      (text === 'live chat' || text === 'show chat' || text === 'show chat replay' || label.includes('live chat') || label.includes('show chat'))
    );
  }

  function hasLiveChatOption(flexy) {
    return Boolean(findLiveChatFrame(flexy) || findLiveChatButton(flexy));
  }

  function activateModeFromUser(mode) {
    if (mode === 'ask') {
      askTriggeredForUrl = '';
      wasAskPanelExpanded = false;
      lockWindowScrollBriefly(1500);
    }
    setModeState(mode);
  }

  function ensureControlBar(secondary, flexy) {
    updateCommentCount(flexy);

    let bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.className = 'yt-cs-bar';

      for (const mode of MODES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'yt-cs-tab';
        btn.dataset.mode = mode;
        btn.textContent = MODE_LABELS[mode];
        btn.addEventListener('click', () => {
          activateModeFromUser(mode);
        });
        bar.appendChild(btn);
      }
    }

    const hasChat = hasLiveChatOption(flexy);
    lastHasChat = hasChat;
    const tabs = bar.querySelectorAll('.yt-cs-tab');
    for (const tab of tabs) {
      const mode = tab.dataset.mode;
      const isActive = mode === currentMode;
      tab.classList.toggle('active', isActive);
      if (mode === 'comments') {
        const baseLabel = hasChat ? 'Chat & Comments' : 'Comments';
        const fullLabel = cachedCommentCount ? `${baseLabel} (${cachedCommentCount})` : baseLabel;
        tab.textContent = fullLabel;
        tab.title = fullLabel;
      }
    }

    if (bar.parentElement !== secondary) {
      secondary.insertBefore(bar, secondary.firstChild);
    }
  }

  function removeControlBar() {
    const bar = document.getElementById(BAR_ID);
    if (bar && bar.parentElement) {
      bar.remove();
    }
  }

  function bindScrollHelper(container) {
    if (!container || boundScrollContainers.has(container)) {
      return;
    }
    boundScrollContainers.add(container);

    container.addEventListener(
      'scroll',
      () => {
        if (!isWatchPage()) {
          return;
        }

        if (container.id === 'comments' && currentMode === 'comments') {
          const st = container.scrollTop;
          const now = Date.now();
          const chatEl = findLiveChatFrame(getWatchFlexy());
          const hasOpenNativeChat = Boolean(chatEl && !chatEl.hasAttribute('collapsed'));

          if (
            hasOpenNativeChat &&
            !isChatCollapsed &&
            st > 40 &&
            st > prevCommentsScrollTop &&
            container.scrollHeight > container.clientHeight + 60
          ) {
            autoCollapsedByScroll = true;
            isChatCollapsed = true;
            lastAutoCollapseTime = now;
            scheduleSync();
          } else if (
            hasOpenNativeChat &&
            isChatCollapsed &&
            autoCollapsedByScroll &&
            st <= 4 &&
            st < prevCommentsScrollTop &&
            now - lastAutoCollapseTime > 400
          ) {
            autoCollapsedByScroll = false;
            isChatCollapsed = false;
            scheduleSync();
          }

          prevCommentsScrollTop = st;
        }

        const nearBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 400;
        if (!nearBottom) {
          return;
        }
        const now = Date.now();
        if (now - lastScrollDispatch >= 300) {
          lastScrollDispatch = now;
          window.dispatchEvent(new Event('scroll'));
        }
      },
      { passive: true }
    );
  }

  function moveCommentsToSidebar(flexy, secondaryInner) {
    const commentsEl = flexy.querySelector('ytd-comments#comments');
    if (!commentsEl) {
      return;
    }

    bindScrollHelper(commentsEl);

    if (!secondaryInner.contains(commentsEl)) {
      const originalParent = commentsEl.parentElement;
      if (originalParent) {
        let placeholder = document.getElementById(PLACEHOLDER_ID);
        if (!placeholder) {
          placeholder = document.createElement('span');
          placeholder.id = PLACEHOLDER_ID;
          placeholder.hidden = true;
        }
        if (placeholder.parentElement !== originalParent) {
          originalParent.insertBefore(placeholder, commentsEl);
        }
      }

      secondaryInner.appendChild(commentsEl);
      window.dispatchEvent(new Event('scroll'));
    }
  }

  function restoreComments() {
    const placeholder = document.getElementById(PLACEHOLDER_ID);
    const commentsEl = document.querySelector('ytd-watch-flexy ytd-comments#comments');

    if (placeholder && placeholder.parentElement) {
      if (commentsEl && commentsEl.parentElement !== placeholder.parentElement) {
        placeholder.parentElement.insertBefore(commentsEl, placeholder);
      }
      placeholder.remove();
    }
  }

  function findAskPanel(flexy) {
    const panels = flexy.querySelectorAll('#secondary #panels ytd-engagement-panel-section-list-renderer');
    for (const panel of panels) {
      const targetId = (panel.getAttribute('target-id') || '').toLowerCase();
      if (targetId.includes('ask') || targetId.includes('youchat') || targetId.includes('you_chat')) {
        return panel;
      }
      const titleEl = panel.querySelector('#header #title-text, #header yt-formatted-string#title');
      if (titleEl && titleEl.textContent.trim().toLowerCase() === 'ask') {
        return panel;
      }
    }
    return null;
  }

  function findAskButton(flexy) {
    const buttons = flexy.querySelectorAll(
      '#above-the-fold button, #actions button, ytd-watch-metadata button, #flexible-item-buttons button, #top-level-buttons-computed button'
    );
    for (const btn of buttons) {
      if (btn.hasAttribute('hidden') || btn.closest('[hidden]') || btn.offsetParent === null) {
        continue;
      }
      const label = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
      const text = (btn.textContent || '').trim().toLowerCase();
      if (text === 'ask' || label === 'ask' || label.startsWith('ask ')) {
        return btn;
      }
    }
    return null;
  }

  function isAskButtonTarget(target, flexy) {
    if (!(target instanceof Element) || !flexy) {
      return false;
    }
    const btn = target.closest('button, yt-button-shape, ytd-button-renderer');
    if (!btn) {
      return false;
    }
    const askBtn = findAskButton(flexy);
    if (askBtn && (btn === askBtn || btn.contains(askBtn) || askBtn.contains(btn))) {
      return true;
    }
    const label = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
    const text = (btn.textContent || '').trim().toLowerCase();
    return Boolean(
      btn.closest('#above-the-fold, #actions, ytd-watch-metadata') &&
      (text === 'ask' || label === 'ask' || label.startsWith('ask '))
    );
  }

  function removeAskNotice() {
    const notice = document.getElementById(ASK_NOTICE_ID);
    if (notice && notice.parentElement) {
      notice.remove();
    }
  }

  function showAskNotice(secondaryInner) {
    let notice = document.getElementById(ASK_NOTICE_ID);
    if (!notice) {
      notice = document.createElement('div');
      notice.id = ASK_NOTICE_ID;
      notice.className = 'yt-cs-ask-notice';
      notice.textContent = 'Ask AI is not available for this video or account.';
    }
    if (notice.parentElement !== secondaryInner) {
      secondaryInner.insertBefore(notice, secondaryInner.firstChild);
    }
  }

  function closeAskPanel(flexy) {
    removeAskNotice();
    wasAskPanelExpanded = false;
    const askPanel = findAskPanel(flexy);
    if (askPanel && askPanel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') {
      const closeBtn = askPanel.querySelector('#dismiss-button button, button[aria-label="Close"]');
      if (closeBtn) {
        closeBtn.click();
      }
    }
  }

  function lockWindowScrollBriefly(durationMs = 1500) {
    const savedX = window.scrollX;
    const savedY = window.scrollY;
    let active = true;
    document.documentElement.dataset.ytCsPreventScroll = '1';

    const restore = () => {
      if (active && (window.scrollX !== savedX || window.scrollY !== savedY)) {
        window.scrollTo({ left: savedX, top: savedY, behavior: 'instant' });
      }
    };

    const cleanup = () => {
      if (!active) {
        return;
      }
      active = false;
      delete document.documentElement.dataset.ytCsPreventScroll;
      window.removeEventListener('scroll', restore);
      window.removeEventListener('wheel', cleanup);
      window.removeEventListener('touchmove', cleanup);
    };

    window.addEventListener('scroll', restore, { passive: true });
    window.addEventListener('wheel', cleanup, { passive: true, once: true });
    window.addEventListener('touchmove', cleanup, { passive: true, once: true });
    requestAnimationFrame(restore);
    setTimeout(cleanup, durationMs);
  }

  function activateAskMode(flexy, secondaryInner) {
    const askPanel = findAskPanel(flexy);
    const isExpanded = askPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';

    if (isExpanded) {
      wasAskPanelExpanded = true;
      removeAskNotice();
      return;
    }

    if (wasAskPanelExpanded) {
      wasAskPanelExpanded = false;
      setModeState('suggestions');
      return;
    }

    const currentUrl = window.location.href;
    if (askTriggeredForUrl !== currentUrl) {
      const askBtn = findAskButton(flexy);
      if (askBtn) {
        askTriggeredForUrl = currentUrl;
        removeAskNotice();
        lockWindowScrollBriefly();
        askBtn.click();
        return;
      }
    }

    if (!askPanel) {
      showAskNotice(secondaryInner);
    }
  }

  function ensureDescriptionExpanded(flexy) {
    if (!autoExpandDesc) {
      return;
    }
    const currentUrl = window.location.href;
    if (descriptionExpandedForUrl === currentUrl) {
      return;
    }

    const expander = flexy.querySelector(
      'ytd-watch-metadata #description-inline-expander, #above-the-fold ytd-text-inline-expander#description-inline-expander'
    );
    if (!expander) {
      return;
    }

    if (expander.hasAttribute('is-expanded')) {
      descriptionExpandedForUrl = currentUrl;
      return;
    }

    const expandBtn = expander.querySelector('tp-yt-paper-button#expand, #expand');
    if (expandBtn && !expandBtn.hasAttribute('hidden')) {
      descriptionExpandedForUrl = currentUrl;
      expandBtn.click();
    }
  }

  function removeChatBar() {
    const chatBar = document.getElementById(CHAT_BAR_ID);
    if (chatBar && chatBar.parentElement) {
      chatBar.remove();
    }
  }

  function ensureChatSection(flexy) {
    const chatEl = findLiveChatFrame(flexy);
    if (!chatEl || !chatEl.parentElement) {
      removeChatBar();
      return;
    }

    const chatParent = chatEl.parentElement;

    let chatBar = document.getElementById(CHAT_BAR_ID);
    if (!chatBar) {
      chatBar = document.createElement('button');
      chatBar.type = 'button';
      chatBar.id = CHAT_BAR_ID;
      chatBar.className = 'yt-cs-chat-bar';

      const label = document.createElement('span');
      label.textContent = 'Live Chat';

      const chevron = document.createElement('span');
      chevron.className = 'yt-cs-chat-chevron';

      chatBar.appendChild(label);
      chatBar.appendChild(chevron);

      chatBar.addEventListener('click', () => {
        isChatCollapsed = !isChatCollapsed;
        autoCollapsedByScroll = false;
        const activeChat = findLiveChatFrame(getWatchFlexy());
        if (!isChatCollapsed && activeChat && activeChat.hasAttribute('collapsed')) {
          const toggleBtn = activeChat.querySelector('#show-hide-button button');
          if (toggleBtn) {
            toggleBtn.click();
          }
        }
        scheduleSync();
      });
    }

    const effectiveCollapsed = isChatCollapsed || chatEl.hasAttribute('collapsed');
    chatBar.setAttribute('aria-expanded', String(!effectiveCollapsed));
    const chevron = chatBar.querySelector('.yt-cs-chat-chevron');
    if (chevron) {
      chevron.textContent = effectiveCollapsed ? '▸' : '▾';
    }

    chatEl.classList.toggle('yt-cs-chat-collapsed', isChatCollapsed);

    // Insert chatBar without ever moving chatEl in the DOM (moving chatEl unloads iframe#chatframe)
    if (chatBar.parentElement !== chatParent) {
      chatParent.insertBefore(chatBar, chatEl);
    }
  }

  function findFundraiserShelf(flexy) {
    if (!flexy) {
      return null;
    }
    const candidates = flexy.querySelectorAll('ytd-donation-shelf-renderer, #donation-shelf');
    for (const el of candidates) {
      if (el.id === 'donation-shelf' && el.querySelector('ytd-donation-shelf-renderer')) {
        continue;
      }
      if (el.hasAttribute('hidden') || el.closest('[hidden]')) {
        continue;
      }
      if (el.childElementCount === 0 || !(el.textContent || '').trim()) {
        continue;
      }
      return el;
    }
    return null;
  }

  function restoreFundraiser() {
    const bar = document.getElementById(FUNDRAISER_BAR_ID);
    if (bar && bar.parentElement) {
      bar.remove();
    }
    const placeholder = document.getElementById(FUNDRAISER_PLACEHOLDER_ID);
    const shelf = document.querySelector(`.${FUNDRAISER_SHELF_CLASS}`);
    if (shelf) {
      shelf.classList.remove(FUNDRAISER_SHELF_CLASS, 'yt-cs-fundraiser-collapsed');
      if (placeholder && placeholder.parentElement && shelf.parentElement !== placeholder.parentElement) {
        placeholder.parentElement.insertBefore(shelf, placeholder);
      }
    }
    if (placeholder && placeholder.parentElement) {
      placeholder.remove();
    }
  }

  function applyHideFundraiser(enabled) {
    const root = document.documentElement;
    if (!root) {
      return;
    }
    if (enabled) {
      root.dataset.ytHideFundraiser = '1';
    } else {
      delete root.dataset.ytHideFundraiser;
    }
  }

  function ensureFundraiserSection(secondary, flexy) {
    if (hideFundraiser) {
      restoreFundraiser();
      return;
    }
    const shelf = findFundraiserShelf(flexy);
    if (!shelf || !secondary) {
      restoreFundraiser();
      return;
    }

    if (!secondary.contains(shelf) || shelf.parentElement !== secondary) {
      const originalParent = shelf.parentElement;
      if (originalParent && originalParent !== secondary) {
        let placeholder = document.getElementById(FUNDRAISER_PLACEHOLDER_ID);
        if (!placeholder) {
          placeholder = document.createElement('span');
          placeholder.id = FUNDRAISER_PLACEHOLDER_ID;
          placeholder.hidden = true;
        }
        if (placeholder.parentElement !== originalParent) {
          originalParent.insertBefore(placeholder, shelf);
        }
      }
      secondary.appendChild(shelf);
    }

    shelf.classList.add(FUNDRAISER_SHELF_CLASS);
    shelf.classList.toggle('yt-cs-fundraiser-collapsed', isFundraiserCollapsed);

    let bar = document.getElementById(FUNDRAISER_BAR_ID);
    if (!bar) {
      bar = document.createElement('button');
      bar.type = 'button';
      bar.id = FUNDRAISER_BAR_ID;
      bar.className = 'yt-cs-fundraiser-bar';

      const labelWrap = document.createElement('span');
      labelWrap.className = 'yt-cs-fundraiser-label';
      labelWrap.innerHTML =
        '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg><span id="yt-cs-fundraiser-title">Fundraiser</span>';

      const chevron = document.createElement('span');
      chevron.className = 'yt-cs-chat-chevron';

      bar.appendChild(labelWrap);
      bar.appendChild(chevron);

      bar.addEventListener('click', () => {
        isFundraiserCollapsed = !isFundraiserCollapsed;
        scheduleSync();
      });
    }

    const titleSpan = bar.querySelector('#yt-cs-fundraiser-title');
    if (titleSpan) {
      const headingEl = shelf.querySelector('#title, h2, h3, yt-formatted-string.title');
      const rawTitle = headingEl ? (headingEl.textContent || '').trim() : '';
      titleSpan.textContent = rawTitle ? `Fundraiser · ${rawTitle}` : 'Fundraiser';
      bar.title = rawTitle || 'Fundraiser';
    }

    bar.setAttribute('aria-expanded', String(!isFundraiserCollapsed));
    const chevron = bar.querySelector('.yt-cs-chat-chevron');
    if (chevron) {
      chevron.textContent = isFundraiserCollapsed ? '▸' : '▾';
    }

    if (bar.parentElement !== secondary || bar !== secondary.firstElementChild) {
      secondary.insertBefore(bar, secondary.firstChild);
    }
    if (shelf.parentElement !== secondary || bar.nextElementSibling !== shelf) {
      secondary.insertBefore(shelf, bar.nextSibling);
    }
  }

  function syncState() {
    syncScheduled = false;
    document.documentElement.dataset.ytCsMode = currentMode;

    const flexy = getWatchFlexy();
    if (!isWatchPage() || !flexy) {
      removeControlBar();
      removeChatBar();
      restoreFundraiser();
      removeAskNotice();
      restoreComments();
      return;
    }

    ensureDescriptionExpanded(flexy);

    const secondary = flexy.querySelector('#secondary');
    const secondaryInner = flexy.querySelector('#secondary #secondary-inner');
    if (secondary) {
      ensureControlBar(secondary, flexy);
      ensureFundraiserSection(secondary, flexy);
    }

    if (currentMode === 'comments') {
      closeAskPanel(flexy);
      ensureChatSection(flexy);
      if (secondaryInner) {
        moveCommentsToSidebar(flexy, secondaryInner);
      }
    } else if (currentMode === 'ask') {
      removeChatBar();
      restoreComments();
      if (secondaryInner) {
        activateAskMode(flexy, secondaryInner);
      }
    } else {
      removeChatBar();
      closeAskPanel(flexy);
      restoreComments();
      const relatedEl = flexy.querySelector('#secondary #related');
      if (relatedEl) {
        bindScrollHelper(relatedEl);
      }
    }
  }

  function scheduleSync() {
    if (syncScheduled) {
      return;
    }
    syncScheduled = true;
    requestAnimationFrame(syncState);
  }

  function setModeState(nextMode) {
    currentMode = normalizeMode(nextMode);
    scheduleSync();
  }

  function initStorage() {
    try {
      chrome.storage.sync.get([EXT_ENABLED_KEY, MODE_KEY, LEGACY_ENABLED_KEY, AUTO_EXPAND_KEY, HIDE_FUNDRAISER_KEY], (result) => {
        extensionEnabled = Object.prototype.hasOwnProperty.call(result, EXT_ENABLED_KEY)
          ? Boolean(result[EXT_ENABLED_KEY])
          : true;

        if (!extensionEnabled) {
          return;
        }

        if (result[MODE_KEY]) {
          currentMode = normalizeMode(result[MODE_KEY]);
        } else if (Object.prototype.hasOwnProperty.call(result, LEGACY_ENABLED_KEY)) {
          currentMode = result[LEGACY_ENABLED_KEY] ? 'comments' : 'suggestions';
        } else {
          currentMode = 'suggestions';
        }
        autoExpandDesc = Object.prototype.hasOwnProperty.call(result, AUTO_EXPAND_KEY)
          ? Boolean(result[AUTO_EXPAND_KEY])
          : true;
        hideFundraiser = Object.prototype.hasOwnProperty.call(result, HIDE_FUNDRAISER_KEY)
          ? Boolean(result[HIDE_FUNDRAISER_KEY])
          : false;
        applyHideFundraiser(hideFundraiser);

        initObservers();
        scheduleSync();
      });
      if (chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, area) => {
          if (area !== 'sync') {
            return;
          }
          if (changes[AUTO_EXPAND_KEY]) {
            autoExpandDesc = Boolean(changes[AUTO_EXPAND_KEY].newValue);
            if (autoExpandDesc) {
              descriptionExpandedForUrl = '';
              scheduleSync();
            }
          }
          if (changes[HIDE_FUNDRAISER_KEY]) {
            hideFundraiser = Boolean(changes[HIDE_FUNDRAISER_KEY].newValue);
            applyHideFundraiser(hideFundraiser);
            scheduleSync();
          }
        });
      }
    } catch {
      extensionEnabled = true;
      currentMode = 'suggestions';
      autoExpandDesc = true;
      initObservers();
      scheduleSync();
    }
  }

  function isTypingTarget(target) {
    if (!(target instanceof Element)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function initObservers() {
    const onNavigate = () => {
      askTriggeredForUrl = '';
      wasAskPanelExpanded = false;
      isChatCollapsed = false;
      isFundraiserCollapsed = true;
      autoCollapsedByScroll = false;
      lastAutoCollapseTime = 0;
      prevCommentsScrollTop = 0;
      sawCollapsedChat = false;
      lastHasChat = false;
      descriptionExpandedForUrl = '';
      cachedCommentCount = '';
      scheduleSync();
    };

    window.addEventListener('yt-navigate-finish', onNavigate, { passive: true });
    window.addEventListener('yt-page-data-updated', scheduleSync, { passive: true });

    document.addEventListener(
      'keydown',
      (event) => {
        if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
          return;
        }
        if (!isWatchPage() || isTypingTarget(event.target)) {
          return;
        }

        const key = event.key.toLowerCase();
        if (key === '1') {
          event.preventDefault();
          activateModeFromUser('suggestions');
        } else if (key === '2') {
          event.preventDefault();
          activateModeFromUser('comments');
        } else if (key === '3') {
          event.preventDefault();
          activateModeFromUser('ask');
        } else if (key === 's') {
          event.preventDefault();
          const nextMode = MODES[(MODES.indexOf(currentMode) + 1) % MODES.length];
          activateModeFromUser(nextMode);
        }
      },
      true
    );

    document.addEventListener(
      'click',
      (event) => {
        if (!event.isTrusted || !isWatchPage()) {
          return;
        }
        const flexy = getWatchFlexy();
        if (!flexy) {
          return;
        }

        const target = event.target;
        if (target instanceof Element) {
          const askPanel = findAskPanel(flexy);
          if (askPanel && currentMode === 'ask') {
            const closeBtn = target.closest('#dismiss-button button, button[aria-label="Close"]');
            if (closeBtn && askPanel.contains(closeBtn)) {
              wasAskPanelExpanded = false;
              setModeState('suggestions');
              return;
            }
          }

          if (currentMode !== 'ask' && isAskButtonTarget(target, flexy)) {
            askTriggeredForUrl = window.location.href;
            wasAskPanelExpanded = false;
            setModeState('ask');
            return;
          }

          if (isLiveChatButtonTarget(target, flexy)) {
            isChatCollapsed = false;
            autoCollapsedByScroll = false;
            const chatEl = findLiveChatFrame(flexy);
            if (chatEl && chatEl.hasAttribute('collapsed')) {
              const showBtn = chatEl.querySelector('#show-hide-button button');
              if (showBtn) {
                showBtn.click();
              }
            }
            if (currentMode !== 'comments') {
              setModeState('comments');
            } else {
              scheduleSync();
            }
            return;
          }

          // Clicking YouTube's native "Show chat" / "Hide chat" button inside #chat
          const chatEl = findLiveChatFrame(flexy);
          if (chatEl) {
            const nativeChatBtn = target.closest('#show-hide-button button, #show-hide-button yt-button-shape');
            if (nativeChatBtn && chatEl.contains(nativeChatBtn)) {
              if (chatEl.hasAttribute('collapsed')) {
                isChatCollapsed = false;
                autoCollapsedByScroll = false;
                if (currentMode !== 'comments') {
                  setModeState('comments');
                } else {
                  scheduleSync();
                }
              } else {
                isChatCollapsed = true;
                autoCollapsedByScroll = false;
                scheduleSync();
              }
            }
          }
        }
      },
      true
    );

    const observer = new MutationObserver(() => {
      if (!isWatchPage()) {
        return;
      }
      const flexy = getWatchFlexy();
      const secondary = flexy?.querySelector('#secondary');
      const secondaryInner = flexy?.querySelector('#secondary #secondary-inner');
      const bar = document.getElementById(BAR_ID);

      if (secondary && (!bar || bar.parentElement !== secondary)) {
        scheduleSync();
        return;
      }

      const fundraiserShelf = findFundraiserShelf(flexy);
      const fundraiserBar = document.getElementById(FUNDRAISER_BAR_ID);
      if ((fundraiserShelf && (!fundraiserBar || fundraiserBar.parentElement !== secondary)) || (!fundraiserShelf && fundraiserBar)) {
        scheduleSync();
        return;
      }

      if (autoExpandDesc && descriptionExpandedForUrl !== window.location.href) {
        const expander = flexy?.querySelector(
          'ytd-watch-metadata #description-inline-expander, #above-the-fold ytd-text-inline-expander#description-inline-expander'
        );
        if (expander && !expander.hasAttribute('is-expanded')) {
          scheduleSync();
          return;
        }
      }

      const prevCount = cachedCommentCount;
      updateCommentCount(flexy);
      if (cachedCommentCount !== prevCount) {
        scheduleSync();
        return;
      }

      const askPanel = findAskPanel(flexy);
      const isAskExpanded = askPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';

      if (currentMode !== 'ask' && isAskExpanded) {
        wasAskPanelExpanded = true;
        setModeState('ask');
        return;
      }

      if (currentMode === 'ask') {
        if (isAskExpanded) {
          wasAskPanelExpanded = true;
          if (document.getElementById(ASK_NOTICE_ID)) {
            scheduleSync();
          }
        } else if (wasAskPanelExpanded) {
          wasAskPanelExpanded = false;
          setModeState('suggestions');
        }
        return;
      }

      const chatEl = findLiveChatFrame(flexy);
      const hasChatNow = hasLiveChatOption(flexy);
      if (hasChatNow !== lastHasChat) {
        scheduleSync();
        return;
      }

      if (chatEl) {
        const isNativeCollapsed = chatEl.hasAttribute('collapsed');
        if (isNativeCollapsed) {
          sawCollapsedChat = true;
        } else if (sawCollapsedChat) {
          sawCollapsedChat = false;
          isChatCollapsed = false;
          if (currentMode !== 'comments') {
            setModeState('comments');
            return;
          }
        }
      }

      if (currentMode === 'comments' && secondaryInner) {
        const chatBar = document.getElementById(CHAT_BAR_ID);
        if ((chatEl && (!chatBar || chatBar.parentElement !== chatEl.parentElement)) || (!chatEl && chatBar)) {
          scheduleSync();
          return;
        }
        const commentsEl = flexy?.querySelector('ytd-comments#comments');
        if (commentsEl && !secondaryInner.contains(commentsEl)) {
          scheduleSync();
        }
      }
    });

    const observeTarget = () => {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['visibility', 'collapsed', 'hidden', 'src'],
      });
    };

    if (document.body) {
      observeTarget();
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          observeTarget();
          scheduleSync();
        },
        { once: true }
      );
    }
  }

  initStorage();
})();
