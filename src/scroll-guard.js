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
})();
