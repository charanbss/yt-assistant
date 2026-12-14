(() => {
  'use strict';

  const EXT_ENABLED_KEY = 'ytExtensionEnabled';
  const BTN_CLASS = 'yt-assist-wl-btn';
  const HOST_CLASS = 'yt-assist-wl-host';

  const THUMB_SELECTOR = [
    'ytd-thumbnail',
    'yt-thumbnail-view-model',
    'a.yt-lockup-view-model__content-image',
  ].join(', ');

  const CARD_SELECTOR = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-playlist-video-renderer',
    'yt-lockup-view-model',
  ].join(', ');

  let scanScheduled = false;

  function getClockPlusSvg() {
    return `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <polyline points="12 7 12 12 15 13.5"></polyline>
      </svg>
    `;
  }

  function getCheckSvg() {
    return `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;
  }

  function isVideoThumbnailHost(host) {
    if (!(host instanceof Element)) {
      return false;
    }
    // Skip nested thumbnail inside another already-handled host
    const parentHost = host.parentElement?.closest(THUMB_SELECTOR);
    if (parentHost) {
      return false;
    }
    // Skip miniplayer / avatar / non-video thumbnails
    if (host.closest('ytd-miniplayer, ytd-topbar-menu-button-renderer, #avatar-btn, ytd-guide-renderer')) {
      return false;
    }
    const link = host.matches('a[href]') ? host : host.querySelector('a[href]');
    const cardLink = link || host.closest(CARD_SELECTOR)?.querySelector('a[href*="/watch"], a[href*="/shorts/"]');
    if (!cardLink) {
      return false;
    }
    const href = cardLink.getAttribute('href') || '';
    return href.includes('/watch') || href.includes('/shorts/');
  }

  function findNativeWatchLaterToggle(card) {
    if (!card) {
      return null;
    }
    const toggles = card.querySelectorAll(
      'ytd-thumbnail-overlay-toggle-button-renderer button, button[aria-label*="Watch later" i], tp-yt-paper-tooltip'
    );
    for (const el of toggles) {
      if (el.tagName === 'BUTTON') {
        const label = (el.getAttribute('aria-label') || '').toLowerCase();
        if (label.includes('watch later')) {
          return el;
        }
      }
    }
    return null;
  }

  function findCardMenuButton(card) {
    if (!card) {
      return null;
    }
    const candidates = card.querySelectorAll(
      '#menu button, ytd-menu-renderer button, button[aria-label*="Action menu" i], button[aria-label*="More actions" i]'
    );
    for (const btn of candidates) {
      if (btn.offsetParent !== null || btn.closest('#menu, ytd-menu-renderer')) {
        return btn;
      }
    }
    return null;
  }

  function clickWatchLaterFromMenu(menuBtn, onResult) {
    const popupContainer = document.querySelector('ytd-popup-container');
    if (popupContainer) {
      popupContainer.classList.add('yt-assist-hide-popup');
    }

    menuBtn.click();

    let attempts = 0;
    const maxAttempts = 12;

    const pollMenu = () => {
      attempts += 1;
      const items = document.querySelectorAll(
        'ytd-popup-container ytd-menu-service-item-renderer, ytd-popup-container yt-list-item-view-model, ytd-popup-container tp-yt-paper-item'
      );

      for (const item of items) {
        const text = (item.textContent || '').trim().toLowerCase();
        if (text.includes('watch later')) {
          const isRemoving = text.includes('remove');
          item.click();
          if (popupContainer) {
            setTimeout(() => popupContainer.classList.remove('yt-assist-hide-popup'), 120);
          }
          onResult(!isRemoving);
          return;
        }
      }

      if (attempts < maxAttempts) {
        setTimeout(pollMenu, 40);
      } else {
        // Close menu if Watch Later item wasn't found
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (popupContainer) {
          popupContainer.classList.remove('yt-assist-hide-popup');
        }
      }
    };

    setTimeout(pollMenu, 30);
  }

  function handleWatchLaterClick(btn, host) {
    const card = host.closest(CARD_SELECTOR);
    const nativeBtn = findNativeWatchLaterToggle(card);

    if (nativeBtn) {
      nativeBtn.click();
      const nowSaved = !btn.classList.contains('saved');
      updateBtnState(btn, nowSaved);
      return;
    }

    const menuBtn = findCardMenuButton(card);
    if (menuBtn) {
      clickWatchLaterFromMenu(menuBtn, (saved) => {
        updateBtnState(btn, saved);
      });
    }
  }

  function updateBtnState(btn, saved) {
    btn.classList.toggle('saved', saved);
    btn.innerHTML = saved ? getCheckSvg() : getClockPlusSvg();
    btn.title = saved ? 'Added to Watch later' : 'Add to Watch later';
    btn.setAttribute('aria-label', btn.title);
  }

  function attachButtonToHost(host) {
    if (!isVideoThumbnailHost(host)) {
      return;
    }
    if (host.querySelector(`:scope > .${BTN_CLASS}`)) {
      return;
    }

    host.classList.add(HOST_CLASS);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BTN_CLASS;
    updateBtnState(btn, false);

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleWatchLaterClick(btn, host);
    });

    host.appendChild(btn);
  }

  function scanThumbnails() {
    scanScheduled = false;
    const hosts = document.querySelectorAll(THUMB_SELECTOR);
    for (const host of hosts) {
      attachButtonToHost(host);
    }
  }

  function scheduleScan() {
    if (scanScheduled) {
      return;
    }
    scanScheduled = true;
    requestAnimationFrame(scanThumbnails);
  }

  function init() {
    try {
      chrome.storage.sync.get([EXT_ENABLED_KEY], (res) => {
        const enabled = Object.prototype.hasOwnProperty.call(res, EXT_ENABLED_KEY)
          ? Boolean(res[EXT_ENABLED_KEY])
          : true;
        if (!enabled) {
          return;
        }

        scheduleScan();
        window.addEventListener('yt-navigate-finish', scheduleScan, { passive: true });
        window.addEventListener('yt-page-data-updated', scheduleScan, { passive: true });

        const observer = new MutationObserver(scheduleScan);
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: true });
        } else {
          document.addEventListener(
            'DOMContentLoaded',
            () => {
              observer.observe(document.body, { childList: true, subtree: true });
              scheduleScan();
            },
            { once: true }
          );
        }
      });
    } catch {
      // Ignore if storage unavailable
    }
  }

  init();
})();
