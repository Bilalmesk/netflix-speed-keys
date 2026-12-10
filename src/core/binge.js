'use strict';

// Binge automation: find and click the streaming sites' own skip buttons.
// Scanning is defensive on purpose — it must never click site navigation,
// ads, or unrelated "Skip …" controls, so it matches against a keyword
// table with a deny list, the per-site capability list from sites.js, and
// a visibility check, and clicks at most one highest-priority button per
// scan (intro > recap > credits > next > still-watching).

function createBingeModule() {
  const ACTION_ORDER = Object.freeze(['intro', 'recap', 'credits', 'next', 'stillWatching']);

  const SETTING_BY_KIND = Object.freeze({
    intro: 'skipIntro',
    recap: 'skipRecap',
    credits: 'skipCredits',
    next: 'nextEpisode',
    stillWatching: 'dismissStillWatching',
  });

  // Ordered: earlier entries win when several buttons are visible at once.
  const PATTERNS = Object.freeze({
    intro: Object.freeze([/\bskip\s+intro\b/i, /\bskip\s+opening\b/i, /\bintro\b/i]),
    recap: Object.freeze([/\bskip\s+recap\b/i, /\bskip\s+summary\b/i, /\brecap\b/i]),
    credits: Object.freeze([
      /\bskip\s+credits?\b/i,
      /\bskip\s+(?:outro|ending)\b/i,
      /\bskip\s+intro\s*&\s*credits?\b/i,
    ]),
    next: Object.freeze([
      /\bnext\s+episode\b/i,
      /\bnext\s+ep(?:isode)?\b/i,
      /\bautoplay\s+next\b/i,
    ]),
    stillWatching: Object.freeze([
      /\bstill\s+watching\b/i,
      /\bcontinue\s+watching\b/i,
      /\bkeep\s+watching\b/i,
      /\byes\b/i,
    ]),
  });

  // Buttons that must never be clicked even when they textually match.
  const DENY_PATTERNS = Object.freeze([
    /\bskip\s+navigation\b/i,
    /\bskip\s+to\s+(?:main\s+)?content\b/i,
    /\bskip\s+ad(?:vertisement)?s?\b/i,
    /\bskip\s+link\b/i,
    /\bskip\s+sign\s*in\b/i,
    /\bskip\s+login\b/i,
    /\bskip\s+survey\b/i,
  ]);

  const MANUAL_KINDS = Object.freeze(['intro', 'recap']);

  function isVisible(element, win) {
    if (!element) return false;

    try {
      const rect = element.getBoundingClientRect?.();
      if (!rect || rect.width <= 0 || rect.height <= 0) return false;
    } catch {
      return false;
    }

    if (typeof win?.getComputedStyle === 'function') {
      try {
        const style = win.getComputedStyle(element);
        if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
      } catch {
        // Keep going; the rect check already passed.
      }
    }

    return true;
  }

  function elementText(element) {
    const parts = [
      typeof element.textContent === 'string' ? element.textContent : '',
      element.getAttribute?.('aria-label') || '',
      element.getAttribute?.('title') || '',
      element.getAttribute?.('data-uia') || '',
    ];
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  function isDenied(text) {
    return DENY_PATTERNS.some((pattern) => pattern.test(text));
  }

  function findAction({ doc, site, kinds, clicked, win } = {}) {
    if (!doc || typeof doc.querySelectorAll !== 'function' || !site) return null;

    const allowed = new Set(Array.isArray(site.binge) ? site.binge : []);
    const wanted = (Array.isArray(kinds) ? kinds : []).filter(
      (kind) => allowed.has(kind) && PATTERNS[kind],
    );

    if (!wanted.length) return null;

    let candidates;
    try {
      candidates = doc.querySelectorAll('button, [role="button"]');
    } catch {
      return null;
    }

    for (const kind of wanted) {
      const patterns = PATTERNS[kind];

      for (const element of candidates) {
        if (clicked?.has?.(element)) continue;
        if (element.disabled === true || element.getAttribute?.('aria-disabled') === 'true') {
          continue;
        }
        if (!isVisible(element, win)) continue;

        const text = elementText(element);
        if (!text || isDenied(text)) continue;

        if (patterns.some((pattern) => pattern.test(text))) {
          return {
            kind,
            element,
            label: (element.textContent || text).replace(/\s+/g, ' ').trim().slice(0, 40),
          };
        }
      }
    }

    return null;
  }

  function createBinge({ site, doc, win, getSettings, onClicked } = {}) {
    const clicked = new WeakSet();

    function isAvailable(kind) {
      return Array.isArray(site?.binge) && site.binge.includes(kind);
    }

    function scan({ manual = false } = {}) {
      if (!site || !doc) return null;

      const settings = getSettings?.() ?? {};
      const bingeSettings = settings.binge ?? {};

      let kinds;
      if (manual) {
        kinds = MANUAL_KINDS;
      } else {
        kinds = ACTION_ORDER.filter((kind) => bingeSettings[SETTING_BY_KIND[kind]] === true);
      }

      const action = findAction({ doc, site, kinds, clicked, win });
      if (!action) return null;

      clicked.add(action.element);

      try {
        action.element.click();
      } catch {
        return null;
      }

      try {
        onClicked?.(action);
      } catch {
        // Listener errors must not break scanning.
      }

      return { kind: action.kind, label: action.label };
    }

    return { scan, isAvailable };
  }

  return { ACTION_ORDER, SETTING_BY_KIND, findAction, createBinge };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createBingeModule };
}
