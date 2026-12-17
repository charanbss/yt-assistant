(() => {
  'use strict';

  const FLAG = 'ytCsPreventScroll';

  const origFocus = HTMLElement.prototype.focus;
  const origScrollIntoView = Element.prototype.scrollIntoView;
  const origScrollTo = window.scrollTo;
  const origScrollBy = window.scrollBy;

  function isGuarded() {
    return document.documentElement?.dataset?.[FLAG] === '1';
  }

  HTMLElement.prototype.focus = function focus(options) {
    if (isGuarded()) {
      const nextOptions = options && typeof options === 'object' ? { ...options, preventScroll: true } : { preventScroll: true };
      return origFocus.call(this, nextOptions);
    }
    return origFocus.apply(this, arguments);
  };

  Element.prototype.scrollIntoView = function scrollIntoView() {
    if (isGuarded()) {
      return;
    }
    return origScrollIntoView.apply(this, arguments);
  };

  window.scrollTo = function scrollTo() {
    if (isGuarded()) {
      return;
    }
    return origScrollTo.apply(this, arguments);
  };

  window.scrollBy = function scrollBy() {
    if (isGuarded()) {
      return;
    }
    return origScrollBy.apply(this, arguments);
  };

  function getCandidatePlayerResponses() {
    const list = [];
    try {
      const player = document.getElementById('movie_player');
      if (player && typeof player.getPlayerResponse === 'function') {
        const pr = player.getPlayerResponse();
        if (pr) {
          list.push(pr);
        }
      }
    } catch {
      // Ignore
    }

    try {
      const watchRoot =
        document.querySelector('ytd-watch-flexy:not([hidden])') ||
        document.querySelector('ytd-watch-grid:not([hidden])') ||
        document.querySelector('ytd-watch-flexy, ytd-watch-grid');
      if (watchRoot) {
        if (watchRoot.playerData) {
          list.push(watchRoot.playerData);
        }
        if (watchRoot.__data && watchRoot.__data.playerData) {
          list.push(watchRoot.__data.playerData);
        }
      }
    } catch {
      // Ignore
    }

    try {
      const app = document.querySelector('ytd-app');
      if (app && app.data && app.data.playerResponse) {
        list.push(app.data.playerResponse);
      }
    } catch {
      // Ignore
    }

    try {
      if (window.ytInitialPlayerResponse) {
        list.push(window.ytInitialPlayerResponse);
      }
    } catch {
      // Ignore
    }

    return list;
  }

  function isMusicPlayerResponse(pr) {
    if (!pr || typeof pr !== 'object') {
      return false;
    }
    const category = pr.microformat?.playerMicroformatRenderer?.category;
    if (typeof category === 'string' && category.trim().toLowerCase() === 'music') {
      return true;
    }
    const details = pr.videoDetails;
    if (details) {
      if (details.musicVideoType) {
        return true;
      }
      if (typeof details.author === 'string' && details.author.endsWith(' - Topic')) {
        return true;
      }
    }
    return false;
  }

  function probeCurrentMusicVideo() {
    const root = document.documentElement;
    if (!root) {
      return;
    }
    if (window.location.pathname !== '/watch') {
      delete root.dataset.ytAssistVideoId;
      delete root.dataset.ytAssistIsMusic;
      return;
    }
    const videoId = new URLSearchParams(window.location.search).get('v');
    if (!videoId) {
      return;
    }

    const candidates = getCandidatePlayerResponses();
    for (const pr of candidates) {
      const prVideoId = pr?.videoDetails?.videoId;
      if (prVideoId && prVideoId === videoId) {
        root.dataset.ytAssistVideoId = videoId;
        root.dataset.ytAssistIsMusic = isMusicPlayerResponse(pr) ? '1' : '0';
        return;
      }
    }

    try {
      const player = document.getElementById('movie_player');
      const vData = player && typeof player.getVideoData === 'function' ? player.getVideoData() : null;
      if (vData && vData.video_id === videoId && typeof vData.author === 'string' && vData.author.endsWith(' - Topic')) {
        root.dataset.ytAssistVideoId = videoId;
        root.dataset.ytAssistIsMusic = '1';
        return;
      }
    } catch {
      // Ignore
    }
  }

  window.addEventListener('yt-assist-probe-music', probeCurrentMusicVideo);
  window.addEventListener('yt-navigate-finish', probeCurrentMusicVideo, { passive: true });
  window.addEventListener('yt-page-data-updated', probeCurrentMusicVideo, { passive: true });
  window.addEventListener('yt-player-updated', probeCurrentMusicVideo, { passive: true });
})();
