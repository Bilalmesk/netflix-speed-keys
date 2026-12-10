// Generated from src/ by build.js for the Playwright harness.

(() => {
  'use strict';

'use strict';

function createRateModule() {
  const DEFAULT_RATE = 1;
  const MIN_RATE = 0.25;
  const MAX_RATE = 4;
  const PRESETS = Object.freeze([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function clampRate(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return DEFAULT_RATE;
    return round2(Math.min(MAX_RATE, Math.max(MIN_RATE, numeric)));
  }

  function formatRate(value) {
    return `${Number(clampRate(value).toFixed(2))}×`;
  }

  function parseRate(raw) {
    if (raw === null || raw === undefined || raw === '') return null;

    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;

    return clampRate(numeric);
  }

  function snapRate(value, step) {
    const safeStep = Number(step) > 0 ? Number(step) : 0.25;
    const clamped = clampRate(value);
    if (clamped <= MIN_RATE) return MIN_RATE;

    const snapped = Math.round(clamped / safeStep) * safeStep;
    return clampRate(snapped);
  }

  function stepRate(current, direction, step) {
    const safeStep = Number(step) > 0 ? Number(step) : 0.25;
    return clampRate(clampRate(current) + (direction >= 0 ? safeStep : -safeStep));
  }

  return {
    DEFAULT_RATE,
    MIN_RATE,
    MAX_RATE,
    PRESETS,
    clampRate,
    formatRate,
    parseRate,
    snapRate,
    stepRate,
  };
}


'use strict';

function createSettingsModule() {
  const SETTINGS_KEY = 'speed-keys:settings';
  const VALID_STEPS = Object.freeze([0.05, 0.1, 0.25, 0.5]);

  const DEFAULT_SETTINGS = Object.freeze({
    step: 0.25,
    showDock: true,
    startCollapsed: true,
    perSite: Object.freeze({
      netflix: true,
      crunchyroll: true,
      primevideo: true,
      youtube: true,
    }),
    binge: Object.freeze({
      skipIntro: true,
      skipRecap: true,
      skipCredits: false,
      nextEpisode: false,
      dismissStillWatching: true,
    }),
    interactions: Object.freeze({
      wheelVolume: true,
      doubleClickFullscreen: true,
    }),
    householdBypass: false,
    position: Object.freeze({ x: null, y: null }),
    version: 3,
  });

  function normalizePosition(raw) {
    if (!raw || typeof raw !== 'object') return { x: null, y: null };

    return {
      x: Number.isFinite(raw.x) ? Number(raw.x) : null,
      y: Number.isFinite(raw.y) ? Number(raw.y) : null,
    };
  }

  function normalizePerSite(raw) {
    const result = { ...DEFAULT_SETTINGS.perSite };
    if (!raw || typeof raw !== 'object') return result;

    for (const [siteId, enabled] of Object.entries(raw)) {
      if (typeof enabled === 'boolean') result[siteId] = enabled;
    }

    return result;
  }

  function normalizeGroup(raw, defaults) {
    const result = { ...defaults };
    if (!raw || typeof raw !== 'object') return result;

    for (const [key, value] of Object.entries(raw)) {
      if (key in defaults && typeof value === 'boolean') result[key] = value;
    }

    return result;
  }

  const normalizeBinge = (raw) => normalizeGroup(raw, DEFAULT_SETTINGS.binge);
  const normalizeInteractions = (raw) => normalizeGroup(raw, DEFAULT_SETTINGS.interactions);

  function normalizeSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const step = Number(source.step);

    return {
      step: VALID_STEPS.includes(step) ? step : DEFAULT_SETTINGS.step,
      showDock: typeof source.showDock === 'boolean' ? source.showDock : DEFAULT_SETTINGS.showDock,
      startCollapsed:
        typeof source.startCollapsed === 'boolean'
          ? source.startCollapsed
          : DEFAULT_SETTINGS.startCollapsed,
      perSite: normalizePerSite(source.perSite),
      binge: normalizeBinge(source.binge),
      interactions: normalizeInteractions(source.interactions),
      householdBypass:
        typeof source.householdBypass === 'boolean'
          ? source.householdBypass
          : DEFAULT_SETTINGS.householdBypass,
      position: normalizePosition(source.position),
      version: 3,
    };
  }

  function mergeSettings(current, patch) {
    const base = normalizeSettings(current);
    const changes = patch && typeof patch === 'object' ? patch : {};

    const next = {
      ...base,
      ...changes,
      perSite: {
        ...base.perSite,
        ...(changes.perSite && typeof changes.perSite === 'object' ? changes.perSite : {}),
      },
      binge: {
        ...base.binge,
        ...(changes.binge && typeof changes.binge === 'object' ? changes.binge : {}),
      },
      interactions: {
        ...base.interactions,
        ...(changes.interactions && typeof changes.interactions === 'object'
          ? changes.interactions
          : {}),
      },
      householdBypass:
        typeof changes.householdBypass === 'boolean'
          ? changes.householdBypass
          : base.householdBypass,
      position: Object.hasOwn(changes, 'position')
        ? { ...base.position, ...(changes.position || {}) }
        : base.position,
    };

    return normalizeSettings(next);
  }

  function isSiteEnabled(settings, siteId) {
    const normalized = normalizeSettings(settings);
    return normalized.perSite[siteId] !== false;
  }

  function clampPosition(position, viewport, size) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) {
      return null;
    }

    const margin = 8;
    const viewportWidth = Number(viewport?.width) || 0;
    const viewportHeight = Number(viewport?.height) || 0;
    const width = Number(size?.width) || 0;
    const height = Number(size?.height) || 0;

    const maxX = Math.max(margin, viewportWidth - width - margin);
    const maxY = Math.max(margin, viewportHeight - height - margin);

    return {
      x: Math.round(Math.min(maxX, Math.max(margin, position.x))),
      y: Math.round(Math.min(maxY, Math.max(margin, position.y))),
    };
  }

  return {
    SETTINGS_KEY,
    VALID_STEPS,
    DEFAULT_SETTINGS,
    normalizeSettings,
    mergeSettings,
    isSiteEnabled,
    clampPosition,
  };
}


'use strict';

function createKeyboardModule() {
  const TEXT_INPUT_TYPES = new Set([
    'text',
    'search',
    'email',
    'password',
    'url',
    'tel',
    'number',
    'date',
    'datetime-local',
    'month',
    'week',
    'time',
  ]);

  function mapKeyEvent(event) {
    const source = event || {};
    if (source.ctrlKey || source.metaKey || source.altKey) return null;

    const key = source.key;
    const code = source.code;

    const isPlus =
      key === '+' || key === '=' || key === 'Add' || code === 'Equal' || code === 'NumpadAdd';
    if (isPlus) return 'plus';

    const isMinus =
      key === '-' ||
      key === '_' ||
      key === 'Subtract' ||
      code === 'Minus' ||
      code === 'NumpadSubtract';
    if (isMinus) return 'minus';

    const isReset = (key === '0' || code === 'Numpad0') && !source.shiftKey;
    if (isReset) return 'reset';

    const lowerKey = typeof key === 'string' ? key.toLowerCase() : '';
    if (lowerKey === 's' || code === 'KeyS') return 'skip';
    if (lowerKey === 'j' || code === 'KeyJ') return 'seekBack';
    if (lowerKey === 'l' || code === 'KeyL') return 'seekFwd';

    return null;
  }

  function shouldIgnoreTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    if (target.isContentEditable) return true;

    const editable = target.closest?.('input, textarea, select, [contenteditable]');
    if (!editable) return false;

    if (editable.tagName === 'INPUT') {
      const type = String(editable.type || 'text').toLowerCase();
      if (!TEXT_INPUT_TYPES.has(type)) return false;
    }

    if (editable.hidden || editable.getAttribute?.('aria-hidden') === 'true') return false;

    const style = globalThis.getComputedStyle?.(editable);
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;

    const rect = editable.getBoundingClientRect?.();
    return Boolean(rect && (rect.width > 0 || rect.height > 0));
  }

  return { mapKeyEvent, shouldIgnoreTarget };
}


'use strict';

function createSitesModule() {
  const SITES = Object.freeze({
    netflix: Object.freeze({
      id: 'netflix',
      label: 'Netflix',
      accent: '#e50914',
      onAccent: '#ffffff',
      videoStrategy: 'largest',
      isWatchPath: (path) => /(^|\/)watch(\/|$)/.test(path),
      playerContainer: '.watch-video',
      binge: Object.freeze(['intro', 'recap', 'next', 'stillWatching']),
      interactions: Object.freeze({ wheelVolume: true, doubleClickFullscreen: false }),
    }),
    crunchyroll: Object.freeze({
      id: 'crunchyroll',
      label: 'Crunchyroll',
      accent: '#f47521',
      onAccent: '#111318',
      videoStrategy: 'largest',
      isWatchPath: (path) => /\/watch\//.test(path),
      playerContainer: '#vilos-player',
      binge: Object.freeze(['intro', 'credits', 'next']),
      interactions: Object.freeze({ wheelVolume: true, doubleClickFullscreen: true }),
    }),
    primevideo: Object.freeze({
      id: 'primevideo',
      label: 'Prime Video',
      accent: '#00a8e1',
      onAccent: '#111318',
      videoStrategy: 'prime',
      isWatchPath: () => true,
      playerContainer: '#dv-web-player',
      binge: Object.freeze(['intro', 'recap', 'credits', 'next', 'stillWatching']),
      interactions: Object.freeze({ wheelVolume: true, doubleClickFullscreen: true }),
    }),
    youtube: Object.freeze({
      id: 'youtube',
      label: 'YouTube',
      accent: '#ff0000',
      onAccent: '#111318',
      videoStrategy: 'largest',
      isWatchPath: (path) => path === '/watch' || path.startsWith('/watch/'),
      playerContainer: '#movie_player',
      binge: Object.freeze([]),
      interactions: Object.freeze({ wheelVolume: false, doubleClickFullscreen: false }),
    }),
  });

  function hostMatches(host, domain) {
    return host === domain || host.endsWith(`.${domain}`);
  }

  function detectSite(hostname, pathname) {
    const host = String(hostname || '').toLowerCase();
    void pathname;

    if (hostMatches(host, 'netflix.com')) {
      return SITES.netflix;
    }

    if (hostMatches(host, 'crunchyroll.com')) {
      return SITES.crunchyroll;
    }

    if (hostMatches(host, 'primevideo.com')) {
      return SITES.primevideo;
    }

    if (hostMatches(host, 'youtube.com')) {
      return SITES.youtube;
    }

    return null;
  }

  return { SITES, detectSite };
}


'use strict';

function createStoreModule() {
  const CHROME_SETTINGS_KEY = 'speedKeysSettings';

  function clone(value) {
    if (value === null || value === undefined) return value;
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function createMemoryStore(initial = null) {
    let value = clone(initial);
    const listeners = new Set();

    return {
      async get() {
        return clone(value);
      },
      async set(next) {
        value = clone(next);
        for (const listener of listeners) listener(clone(value));
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }

  function createLocalStore(storage, key, eventTarget = globalThis) {
    return {
      async get() {
        try {
          const raw = storage.getItem(key);
          return raw === null ? null : JSON.parse(raw);
        } catch {
          return null;
        }
      },
      async set(value) {
        storage.setItem(key, JSON.stringify(value));
      },
      subscribe(listener) {
        const handler = (event) => {
          if (!event || event.key !== key) return;
          if (event.newValue === null) {
            listener(null);
            return;
          }

          try {
            listener(JSON.parse(event.newValue));
          } catch {
            // Ignore malformed values written by another context.
          }
        };

        eventTarget.addEventListener('storage', handler);
        return () => eventTarget.removeEventListener('storage', handler);
      },
    };
  }

  function createChromeStore(chromeApi, key) {
    return {
      async get() {
        const result = await chromeApi.storage.sync.get(key);
        const value = result ? result[key] : undefined;
        return value === undefined ? null : value;
      },
      async set(value) {
        await chromeApi.storage.sync.set({ [key]: value });
      },
      subscribe(listener) {
        const handler = (changes, areaName) => {
          if (areaName !== 'sync' || !changes || !Object.hasOwn(changes, key)) return;
          listener(changes[key].newValue ?? null);
        };

        chromeApi.storage.onChanged.addListener(handler);
        return () => chromeApi.storage.onChanged.removeListener(handler);
      },
    };
  }

  return { CHROME_SETTINGS_KEY, createMemoryStore, createLocalStore, createChromeStore };
}


'use strict';

function createPlayerModule() {
  const MEDIA_EVENTS = [
    'loadstart',
    'loadedmetadata',
    'loadeddata',
    'canplay',
    'play',
    'playing',
    'seeking',
    'seeked',
    'durationchange',
    'emptied',
  ];

  function createPlayer({ getVideo, clampRate, initialRate = null, onRateChange, now = () => Date.now() }) {
    let desiredRate = initialRate === null ? null : clampRate(initialRate);
    let enabled = true;
    let lastRateKick = 0;
    const watchedVideos = new WeakSet();

    function apply(video) {
      if (!enabled || !video || desiredRate === null) return;

      try {
        if ('preservesPitch' in video) {
          video.preservesPitch = true;
        } else if ('webkitPreservesPitch' in video) {
          video.webkitPreservesPitch = true;
        }
      } catch {
        // Ignore unsupported browsers.
      }

      if (Math.abs(video.playbackRate - desiredRate) > 0.001) {
        try {
          video.playbackRate = desiredRate;
        } catch {
          // Some unusual rates are not supported; keep the player usable.
        }
      }

      if (Math.abs(video.defaultPlaybackRate - desiredRate) > 0.001) {
        try {
          video.defaultPlaybackRate = desiredRate;
        } catch {
          // Ignore.
        }
      }
    }

    function handleRateChange(video) {
      if (!enabled || desiredRate === null) return;
      if (Math.abs(video.playbackRate - desiredRate) <= 0.001) return;

      const time = now();
      if (time - lastRateKick < 1000) return;
      lastRateKick = time;
      apply(video);
    }

    function attach(video) {
      if (!video || watchedVideos.has(video)) return;
      watchedVideos.add(video);

      for (const eventName of MEDIA_EVENTS) {
        video.addEventListener(eventName, () => apply(video), { passive: true });
      }

      video.addEventListener('ratechange', () => handleRateChange(video), { passive: true });
    }

    function setEnabled(value) {
      enabled = Boolean(value);
      if (!enabled) return enabled;

      const video = getVideo();
      if (video) {
        attach(video);
        apply(video);
      }

      return enabled;
    }

    function isEnabled() {
      return enabled;
    }

    function setRate(rate) {
      desiredRate = clampRate(rate);

      const video = getVideo();
      if (video) {
        attach(video);
        apply(video);
      }

      if (typeof onRateChange === 'function') onRateChange(desiredRate);
      return desiredRate;
    }

    function getRate() {
      return desiredRate;
    }

    function reset() {
      return setRate(1);
    }

    function scan() {
      const video = getVideo();
      if (!video) return null;

      attach(video);
      if (desiredRate !== null) apply(video);
      return video;
    }

    return { attach, apply, getRate, isEnabled, reset, scan, setEnabled, setRate };
  }

  return { createPlayer, MEDIA_EVENTS };
}


'use strict';

// Opt-in Netflix household-check helper.
//
// Ported from lkmvip's MIT-licensed `netflix_skip_household.js` (v2): patch
// fetch/XHR in the page's main world, intercept Netflix GraphQL responses
// that carry the household interstitial payloads, and replace them with `{}`
// so the "looking for your household?" modal never reaches the player.
// Response patching (rather than request blocking) keeps the player UI and
// its controls working. Everything passes through untouched unless enabled.

function createHouseholdModule() {
  const HOUSEHOLD_FIELDS = Object.freeze(['clcsInterstitialLolomo', 'clcsInterstitialPlaybackV2']);
  const patchedPrototypes = new WeakSet();

  function isNetflixGraphQL(input) {
    let raw = null;

    if (typeof input === 'string') {
      raw = input;
    } else if (input && typeof input === 'object' && typeof input.url === 'string') {
      raw = input.url;
    }

    if (!raw) return false;

    let url = null;
    try {
      url = new URL(raw);
    } catch {
      return false;
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    if (url.pathname !== '/graphql') return false;

    const host = String(url.hostname || '').toLowerCase();
    return host === 'netflix.com' || host.endsWith('.netflix.com');
  }

  function hasHouseholdData(data) {
    if (!data || typeof data !== 'object') return false;
    return HOUSEHOLD_FIELDS.some((field) =>
      Object.prototype.hasOwnProperty.call(data, field),
    );
  }

  function transformHouseholdPayload(payload) {
    if (Array.isArray(payload)) {
      let changed = false;
      const value = payload.map((item) => {
        const result = transformHouseholdPayload(item);
        if (result.changed) changed = true;
        return result.value;
      });
      return { changed, value };
    }

    if (payload && typeof payload === 'object' && hasHouseholdData(payload.data)) {
      return { changed: true, value: {} };
    }

    return { changed: false, value: payload };
  }

  function cleanHeaders(headers) {
    const cleaned = new Headers(headers);
    for (const name of ['content-length', 'content-encoding', 'etag', 'if-none-match']) {
      cleaned.delete(name);
    }
    return cleaned;
  }

  function decoratePatchedResponse(patched, original) {
    try {
      Object.defineProperty(patched, 'url', { value: original.url });
      Object.defineProperty(patched, 'redirected', { value: original.redirected });
      Object.defineProperty(patched, 'type', { value: original.type });
    } catch {
      // Decoration is best-effort; the body is what matters.
    }
    return patched;
  }

  function install({ win, doc, isEnabled } = {}) {
    void doc;

    const target = win || globalThis;
    const enabled = typeof isEnabled === 'function' ? isEnabled : () => false;

    if (target.__speedKeysHousehold) {
      return { installed: false, fetch: false, xhr: false };
    }
    target.__speedKeysHousehold = true;

    let fetchPatched = false;
    let xhrPatched = false;

    if (typeof target.fetch === 'function') {
      const originalFetch = target.fetch;

      target.fetch = function patchedFetch(input, init) {
        const promise = originalFetch.call(this, input, init);

        try {
          if (!enabled() || !isNetflixGraphQL(input)) return promise;

          return promise
            .then(async (response) => {
              if (!response || typeof response.ok !== 'boolean' || !response.ok) {
                return response;
              }
              if (typeof response.clone !== 'function') return response;

              const text = await response.clone().text();
              let json = null;
              try {
                json = JSON.parse(text);
              } catch {
                return response;
              }

              const result = transformHouseholdPayload(json);
              if (!result.changed) return response;

              try {
                const patched = new Response(JSON.stringify(result.value), {
                  status: response.status,
                  statusText: response.statusText,
                  headers: cleanHeaders(response.headers),
                });
                return decoratePatchedResponse(patched, response);
              } catch {
                return response;
              }
            })
            .catch(() => promise);
        } catch {
          return promise;
        }
      };

      fetchPatched = true;
    }

    const XHR = target.XMLHttpRequest;
    if (XHR && XHR.prototype && !patchedPrototypes.has(XHR.prototype)) {
      const proto = XHR.prototype;
      patchedPrototypes.add(proto);
      const requestUrls = new WeakMap();

      const originalOpen = proto.open;
      if (typeof originalOpen === 'function') {
        proto.open = function patchedOpen(method, url, ...rest) {
          try {
            requestUrls.set(this, String(url || ''));
          } catch {
            // Tracking the URL is best-effort.
          }
          return originalOpen.call(this, method, url, ...rest);
        };
        xhrPatched = true;
      }

      for (const property of ['responseText', 'response']) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, property);
        if (!descriptor || typeof descriptor.get !== 'function') continue;

        Object.defineProperty(proto, property, {
          configurable: true,
          enumerable: descriptor.enumerable,
          get: function patchedResponseGet() {
            const value = descriptor.get.call(this);

            try {
              if (!enabled()) return value;
              if (this.readyState !== 4) return value;
              if (typeof this.status !== 'number' || this.status < 200 || this.status > 299) {
                return value;
              }
              const responseType = String(this.responseType || '');
              if (responseType && responseType !== 'text' && responseType !== 'json') {
                return value;
              }
              if (!isNetflixGraphQL(requestUrls.get(this) ?? this.responseURL)) return value;

              const isText = typeof value === 'string';
              const json = isText ? JSON.parse(value) : value;
              const result = transformHouseholdPayload(json);
              if (!result.changed) return value;

              return isText ? JSON.stringify(result.value) : result.value;
            } catch {
              return value;
            }
          },
        });
      }
    }

    return { installed: true, fetch: fetchPatched, xhr: xhrPatched };
  }

  return { HOUSEHOLD_FIELDS, isNetflixGraphQL, transformHouseholdPayload, install };
}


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


'use strict';

// Player mouse extras: wheel-over-player volume and double-click fullscreen.
// Listeners attach to the per-site player container (with a video-rect
// fallback), stay passive where possible, and respect the same site master
// switch as the speed dock. YouTube and Netflix's native double-click
// fullscreen are left untouched via the sites.js capability map.

function createInteractionsModule() {
  const VOLUME_STEP = 0.05;

  function clampVolume(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.min(1, Math.max(0, value));
  }

  function eventInsideElement(event, element) {
    if (!element) return false;

    if (element.contains?.(event.target)) return true;
    if (event.target === element) return true;

    const rect = element.getBoundingClientRect?.();
    if (!rect) return false;

    const { clientX, clientY } = event;
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;

    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }

  function createInteractions({
    doc,
    win,
    site,
    getVideo,
    isEnabled,
    getSettings,
    onVolumeChange,
  } = {}) {
    if (!doc) return { attach: () => {}, detach: () => {} };

    const containerSelector = site?.playerContainer;
    const capabilities = site?.interactions ?? {};

    function wheelEnabled() {
      return capabilities.wheelVolume === true && getSettings?.()?.interactions?.wheelVolume === true;
    }

    function fullscreenEnabled() {
      return (
        capabilities.doubleClickFullscreen === true &&
        getSettings?.()?.interactions?.doubleClickFullscreen === true
      );
    }

    function findContainer() {
      if (!containerSelector) return null;
      try {
        return doc.querySelector?.(containerSelector) ?? null;
      } catch {
        return null;
      }
    }

    function handleWheel(event) {
      try {
        if (!isEnabled?.()) return;
        if (!wheelEnabled()) return;
        if (event.defaultPrevented) return;

        const video = getVideo?.();
        if (!video) return;

        const container = findContainer();
        const inside = eventInsideElement(event, container ?? video);
        if (!inside) return;

        const direction = event.deltaY < 0 ? 1 : event.deltaY > 0 ? -1 : 0;
        if (direction === 0) return;

        const next = clampVolume(video.volume + direction * VOLUME_STEP);
        if (next === video.volume) return;

        event.preventDefault();

        try {
          video.volume = next;
        } catch {
          return;
        }

        try {
          onVolumeChange?.(next);
        } catch {
          // Feedback is best-effort.
        }
      } catch {
        // Never break the page's own wheel handling.
      }
    }

    function handleDblClick(event) {
      try {
        if (!isEnabled?.()) return;
        if (!fullscreenEnabled()) return;
        if (event.defaultPrevented) return;

        const video = getVideo?.();
        if (!video) return;

        const container = findContainer();
        if (!eventInsideElement(event, container ?? video)) return;

        const active = doc.fullscreenElement || doc.webkitFullscreenElement;
        event.preventDefault();

        if (active) {
          doc.exitFullscreen?.();
          doc.webkitExitFullscreen?.();
          return;
        }

        const target = container || video;
        try {
          const request = target.requestFullscreen?.() ?? target.webkitRequestFullscreen?.();
          if (request && typeof request.catch === 'function') request.catch(() => {});
        } catch {
          // Fullscreen can be denied; the page keeps working.
        }
      } catch {
        // Never break the page's own click handling.
      }
    }

    let attached = false;

    function attach() {
      if (attached) return;
      attached = true;

      if (capabilities.wheelVolume === true) {
        doc.addEventListener('wheel', handleWheel, { passive: false });
      }
      if (capabilities.doubleClickFullscreen === true) {
        doc.addEventListener('dblclick', handleDblClick, { capture: true });
      }
    }

    function detach() {
      if (!attached) return;
      attached = false;

      doc.removeEventListener('wheel', handleWheel, { passive: false });
      doc.removeEventListener('dblclick', handleDblClick, { capture: true });
    }

    return { attach, detach };
  }

  return { createInteractions, VOLUME_STEP };
}


'use strict';

function createAppModule() {
  const SEEK_SECONDS = 10;

  const KIND_MESSAGES = {
    intro: 'Intro skipped',
    recap: 'Recap skipped',
    credits: 'Credits skipped',
    next: 'Next episode',
    stillWatching: 'Still watching dismissed',
  };

  function createApp({
    site,
    settingsStore,
    player,
    rate,
    settings,
    keyboard,
    createDock,
    loadRate = () => null,
    saveRate = () => {},
    doc = globalThis.document,
    win = globalThis,
    now = () => Date.now(),
    binge = null,
    createInteractions = null,
  }) {
    let dock = null;
    let started = false;
    let intervalId = 0;
    let observer = null;
    let unsubscribeSettings = null;
    let lastPath = doc?.location?.pathname || '';
    let scanQueued = false;
    let interactions = null;

    const state = {
      settings: settings.normalizeSettings(null),
      rate: null,
      active: false,
    };

    function isEnabled() {
      return settings.isSiteEnabled(state.settings, site.id);
    }

    function settingsEqual(a, b) {
      return JSON.stringify(a) === JSON.stringify(b);
    }

    function syncDock() {
      player.setEnabled?.(isEnabled());

      const flag = doc?.documentElement?.dataset;
      if (flag) {
        flag.speedKeysHousehold =
          site?.id === 'netflix' && isEnabled() && state.settings.householdBypass === true
            ? 'on'
            : 'off';
      }

      if (!dock) return;
      dock.setSettings(state.settings);
      dock.setEnabled(isEnabled());
      dock.update(state.rate ?? rate.DEFAULT_RATE);
    }

    function setRate(value, source = 'api') {
      if (!isEnabled()) return null;

      const next = rate.clampRate(value);
      state.rate = next;
      player.setRate(next);
      saveRate(next);

      if (dock) {
        dock.update(next);
        if (source === 'key') dock.flash();
      }

      return next;
    }

    function changeRate(direction) {
      const current = state.rate ?? rate.parseRate(player.getRate()) ?? rate.DEFAULT_RATE;
      return setRate(rate.stepRate(current, direction, state.settings.step), 'key');
    }

    function handleKeyDown(event) {
      if (!started || event.isComposing || !isEnabled()) return;

      const target = event.composedPath?.()[0] || event.target;
      if (keyboard.shouldIgnoreTarget(target)) return;

      const action = keyboard.mapKeyEvent(event);
      if (!action) return;

      if (action === 'skip') {
        if (!player.scan()) return;
        const result = manualSkip();
        if (result) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      if (action === 'seekBack' || action === 'seekFwd') {
        if (site?.id === 'youtube') return;
        if (!player.scan()) return;

        const direction = action === 'seekFwd' ? 1 : -1;
        if (!seekBy(direction * SEEK_SECONDS)) return;

        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (!player.scan()) return;

      event.preventDefault();
      event.stopPropagation();

      if (action === 'reset') {
        setRate(rate.DEFAULT_RATE, 'key');
        return;
      }

      changeRate(action === 'plus' ? 1 : -1);
    }

    function manualSkip() {
      if (!started || !isEnabled() || !binge) return null;
      if (!player.scan()) return null;

      const result = binge.scan({ manual: true });
      if (!result) return null;

      const message = KIND_MESSAGES[result.kind] ?? result.label;
      dock?.notify?.(message);
      dock?.announce?.(message);
      return result;
    }

    function seekBy(seconds) {
      if (!started || !isEnabled()) return false;
      if (!Number.isFinite(seconds) || seconds === 0) return false;

      const video = player.scan();
      if (!video) return false;

      const current = typeof video.currentTime === 'number' ? video.currentTime : 0;
      let next = current + seconds;

      if (Number.isFinite(video.duration)) {
        next = Math.min(video.duration, next);
      }
      next = Math.max(0, next);

      try {
        video.currentTime = next;
      } catch {
        return false;
      }

      return true;
    }

    function autoSkip() {
      if (!started || !isEnabled() || !binge) return null;
      if (!player.scan()) return null;

      const result = binge.scan({ manual: false });
      if (!result) return null;

      dock?.notify?.(KIND_MESSAGES[result.kind] ?? result.label);
      return result;
    }

    function scan() {
      if (!started) return null;

      const video = player.scan();
      state.active = Boolean(video);

      if (dock) dock.setActive(state.active);
      return video;
    }

    function queueScan() {
      if (scanQueued) return;
      scanQueued = true;

      const schedule = win.setTimeout ? win.setTimeout.bind(win) : setTimeout;
      schedule(() => {
        scanQueued = false;
        scan();
      }, 150);
    }

    function tick() {
      const path = doc?.location?.pathname || '';
      if (path !== lastPath) {
        lastPath = path;
        scan();
        autoSkip();
        return;
      }

      scan();
      autoSkip();
    }

    function applyExternalSettings(value) {
      const next = settings.normalizeSettings(value);
      if (settingsEqual(next, state.settings)) return;

      state.settings = next;
      syncDock();
      scan();
    }

    async function updateSettings(patch, { persist = true } = {}) {
      state.settings = settings.mergeSettings(state.settings, patch);
      syncDock();

      if (persist) await settingsStore.set(state.settings);

      scan();
      return state.settings;
    }

    function createDockInstance() {
      if (dock) return dock;

      dock = createDock({
        site,
        settings: state.settings,
        rate: state.rate ?? rate.DEFAULT_RATE,
        rateModule: rate,
        stepOptions: settings.VALID_STEPS,
        clampPosition: settings.clampPosition,
        onChange: (value) => setRate(value, 'dock'),
        onStep: (direction) => {
          if (player.scan()) changeRate(direction);
        },
        onSettingsChange: (patch) => updateSettings(patch),
        onResetSettings: () => updateSettings(settings.DEFAULT_SETTINGS),
        doc,
        win,
      });

      return dock;
    }

    async function start() {
      if (started) return;

      const [storedSettings, storedRate] = await Promise.all([
        settingsStore.get().catch(() => null),
        Promise.resolve().then(() => loadRate()).catch(() => null),
      ]);

      state.settings = settings.normalizeSettings(storedSettings);
      state.rate = storedRate === null || storedRate === undefined ? null : rate.clampRate(storedRate);

      createDockInstance();
      syncDock();

      if (state.rate !== null) player.setRate(state.rate);

      if (createInteractions) {
        try {
          interactions = createInteractions({
            doc,
            win,
            site,
            getVideo: () => player.scan(),
            isEnabled,
            getSettings: () => state.settings,
            onVolumeChange: (value) => {
              dock?.notify?.(`Volume ${Math.round(value * 100)}%`);
            },
          });
          interactions.attach();
        } catch {
          interactions = null;
        }
      }

      win.addEventListener('keydown', handleKeyDown, true);
      intervalId = win.setInterval(tick, 1000);

      const Observer = win.MutationObserver || globalThis.MutationObserver;
      if (Observer && doc?.documentElement) {
        observer = new Observer((records) => {
          for (const record of records) {
            for (const node of record.addedNodes || []) {
              if (node.nodeType !== 1) continue;
              if (
                node.tagName === 'VIDEO' ||
                (typeof node.querySelector === 'function' && node.querySelector('video'))
              ) {
                queueScan();
                return;
              }
            }
          }
        });
        observer.observe(doc.documentElement, { childList: true, subtree: true });
      }

      if (typeof win.addEventListener === 'function') {
        win.addEventListener('popstate', queueScan);
        win.addEventListener('pageshow', queueScan);
      }

      if (typeof doc?.addEventListener === 'function') {
        doc.addEventListener('visibilitychange', () => {
          if (!doc.hidden) scan();
        });
      }

      unsubscribeSettings = settingsStore.subscribe(applyExternalSettings);
      started = true;
      scan();
    }

    function stop() {
      if (!started) return;

      win.removeEventListener?.('keydown', handleKeyDown, true);
      win.clearInterval?.(intervalId);
      observer?.disconnect();
      unsubscribeSettings?.();

      try {
        interactions?.detach();
      } catch {
        // Detach is best-effort.
      }
      interactions = null;

      if (dock) {
        dock.destroy?.();
        dock = null;
      }

      started = false;
    }

    function getState() {
      return {
        settings: state.settings,
        rate: state.rate,
        active: state.active,
        enabled: isEnabled(),
      };
    }

    return {
      start,
      stop,
      getState,
      setRate: (value) => setRate(value, 'api'),
      setRateFromKey: (value) => setRate(value, 'key'),
      updateSettings,
      scan,
      handleKeyDown,
      manualSkip,
      seekBy,
      autoSkip,
      tickForTest: tick,
    };
  }

  return { createApp };
}


'use strict';

function createStylesModule() {
  const DOCK_CSS = `
    *, *::before, *::after { box-sizing: border-box; }

    .sk-root {
      --sk-accent: #e50914;
      --sk-surface: rgba(14, 16, 21, 0.94);
      --sk-surface-raised: rgba(255, 255, 255, 0.055);
      --sk-line: rgba(255, 255, 255, 0.13);
      --sk-text: #ffffff;
      --sk-muted: rgba(255, 255, 255, 0.62);
      --sk-radius: 16px;
      color: var(--sk-text);
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 13px;
      line-height: 1.35;
      text-align: left;
      direction: ltr;
      -webkit-font-smoothing: antialiased;
    }

    .sk-pill,
    .sk-panel {
      background: var(--sk-surface);
      border: 1px solid var(--sk-line);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.46), 0 1px 0 rgba(255, 255, 255, 0.05) inset;
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);
    }

    .sk-pill {
      display: flex;
      align-items: center;
      gap: 4px;
      width: max-content;
      padding: 5px 9px 5px 22px;
      border-radius: 999px;
      position: relative;
    }

    .sk-pill::before {
      content: "";
      position: absolute;
      left: 9px;
      top: 50%;
      width: 7px;
      height: 7px;
      margin-top: -3.5px;
      border-radius: 50%;
      background: var(--sk-accent);
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.08);
    }

    .sk-grip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--sk-muted);
      cursor: grab;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
    }

    .sk-grip:hover { color: var(--sk-text); background: var(--sk-surface-raised); }
    .sk-grip:active { cursor: grabbing; }
    .sk-grip:focus-visible,
    .sk-pill-main:focus-visible,
    .sk-icon:focus-visible,
    .sk-preset:focus-visible,
    .sk-action:focus-visible,
    .sk-select:focus-visible,
    .sk-reset-settings:focus-visible,
    .sk-close-settings:focus-visible {
      outline: 2px solid var(--sk-accent);
      outline-offset: 2px;
    }

    .sk-grip svg { display: block; }

    .sk-pill-main {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      min-height: 26px;
      padding: 0 4px 0 2px;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    .sk-pill-rate {
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
    }

    .sk-chevron {
      color: var(--sk-muted);
      font-size: 10px;
      transition: transform 140ms ease;
    }

    .sk-root[data-collapsed="false"] .sk-chevron { transform: rotate(180deg); }

    .sk-panel {
      width: 292px;
      max-height: calc(100vh - 96px);
      max-height: calc(100dvh - 96px);
      margin-top: 8px;
      padding: 13px 14px 12px;
      border-radius: var(--sk-radius);
      overflow-y: auto;
    }

    .sk-panel[hidden],
    .sk-pill[hidden],
    .sk-settings[hidden] { display: none; }

    .sk-header {
      display: flex;
      align-items: center;
      gap: 7px;
      min-height: 26px;
    }

    .sk-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .sk-site {
      margin-left: 6px;
      color: var(--sk-muted);
      font-size: 11px;
      font-weight: 500;
    }

    .sk-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--sk-muted);
      font: inherit;
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
    }

    .sk-icon:hover { color: var(--sk-text); background: var(--sk-surface-raised); }
    .sk-collapse { margin-left: auto; }

    .sk-readout {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 8px 0 2px;
    }

    .sk-rate {
      font-size: 34px;
      font-weight: 760;
      line-height: 1.05;
      letter-spacing: -0.035em;
      font-variant-numeric: tabular-nums;
    }

    .sk-hint {
      color: var(--sk-muted);
      font-size: 11px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sk-slider {
      --sk-slider-track: 6px;
      --sk-slider-thumb: 18px;
      --sk-slider-progress: 33%;
      display: block;
      width: 100%;
      height: 30px;
      margin: 3px 0 1px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: transparent;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
    }

    .sk-slider::-webkit-slider-runnable-track {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: linear-gradient(
        to right,
        var(--sk-accent) 0,
        var(--sk-accent) var(--sk-slider-progress),
        rgba(255, 255, 255, 0.16) var(--sk-slider-progress),
        rgba(255, 255, 255, 0.16) 100%
      );
    }

    .sk-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: var(--sk-slider-thumb);
      height: var(--sk-slider-thumb);
      margin-top: calc((var(--sk-slider-track) - var(--sk-slider-thumb)) / 2);
      border: 2px solid var(--sk-accent);
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }

    .sk-slider::-moz-range-track {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
    }

    .sk-slider::-moz-range-progress {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: var(--sk-accent);
    }

    .sk-slider::-moz-range-thumb {
      width: var(--sk-slider-thumb);
      height: var(--sk-slider-thumb);
      border: 2px solid var(--sk-accent);
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }

    .sk-slider:focus-visible {
      outline: 2px solid var(--sk-accent);
      outline-offset: 3px;
    }

    .sk-presets {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 5px;
      margin: 6px 0 8px;
    }

    .sk-preset {
      min-height: 27px;
      padding: 3px 0;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    }

    .sk-preset:hover { background: rgba(255, 255, 255, 0.11); }

    .sk-root[data-enabled="false"] .sk-pill-rate,
    .sk-root[data-enabled="false"] .sk-rate {
      color: var(--sk-muted);
    }

    .sk-root[data-enabled="false"] .sk-slider,
    .sk-root[data-enabled="false"] .sk-preset,
    .sk-root[data-enabled="false"] .sk-action {
      opacity: 0.48;
    }

    .sk-preset:disabled,
    .sk-action:disabled,
    .sk-slider:disabled {
      cursor: not-allowed;
    }

    .sk-preset[aria-pressed="true"] {
      border-color: var(--sk-accent);
      background: var(--sk-accent);
      color: var(--sk-on-accent, #ffffff);
    }

    .sk-actions {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .sk-action {
      min-width: 38px;
      height: 30px;
      padding: 0 9px;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .sk-action:hover { background: rgba(255, 255, 255, 0.11); }
    .sk-action--wide { flex: 1; font-size: 11px; font-weight: 600; }
    .sk-settings-toggle { margin-left: auto; }

    .sk-settings {
      display: grid;
      gap: 8px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--sk-line);
    }

    .sk-field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      color: var(--sk-muted);
      font-size: 11px;
    }

    .sk-field input[type="checkbox"] {
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: var(--sk-accent);
    }

    .sk-select {
      min-width: 76px;
      padding: 4px 6px;
      border: 1px solid var(--sk-line);
      border-radius: 6px;
      background: #1b1e25;
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
    }

    .sk-settings-actions {
      display: flex;
      gap: 6px;
      margin-top: 2px;
    }

    .sk-reset-settings,
    .sk-close-settings {
      flex: 1;
      min-height: 28px;
      padding: 0 8px;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
      cursor: pointer;
    }

    .sk-reset-settings:hover,
    .sk-close-settings:hover { background: rgba(255, 255, 255, 0.11); }

    .sk-footer {
      margin-top: 8px;
      color: var(--sk-muted);
      font-size: 10px;
      text-align: center;
      letter-spacing: 0.01em;
    }

    .sk-live,
    .sk-live-action {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    .sk-group {
      margin-top: 2px;
      border-top: 1px solid var(--sk-line);
      padding-top: 8px;
    }

    .sk-group summary {
      min-height: 24px;
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--sk-text);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      list-style: none;
    }

    .sk-group summary::-webkit-details-marker {
      display: none;
    }

    .sk-group summary::before {
      content: '+';
      width: 12px;
      text-align: center;
      color: var(--sk-muted);
    }

    .sk-group[open] summary::before {
      content: '−';
    }

    .sk-group[open] summary {
      margin-bottom: 4px;
    }

    .sk-group .sk-field {
      margin-left: 18px;
    }

    .sk-group-note {
      margin: 6px 0 0 18px;
      color: var(--sk-muted);
      font-size: 10px;
      line-height: 1.45;
    }

    .sk-root[data-flash="true"] .sk-pill,
    .sk-root[data-flash="true"] .sk-panel {
      border-color: var(--sk-accent);
    }

    @media (prefers-reduced-motion: no-preference) {
      .sk-pill,
      .sk-panel {
        transition: border-color 160ms ease, box-shadow 160ms ease;
      }

      .sk-panel {
        animation: sk-panel-in 160ms ease-out;
      }

      .sk-root[data-flash="true"] .sk-rate {
        animation: sk-rate-pop 220ms ease-out;
      }
    }

    @keyframes sk-panel-in {
      from { opacity: 0; transform: translateY(-4px) scale(0.992); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    @keyframes sk-rate-pop {
      0% { transform: scale(0.94); }
      60% { transform: scale(1.04); }
      100% { transform: scale(1); }
    }
  `;

  return { DOCK_CSS };
}


'use strict';

function createDockModule() {
  function createDock({
    site,
    settings,
    rate,
    rateModule,
    stepOptions = [0.05, 0.1, 0.25, 0.5],
    clampPosition,
    onChange,
    onStep,
    onSettingsChange,
    onResetSettings,
    doc = globalThis.document,
    win = globalThis,
  }) {
    const css = createStylesModule().DOCK_CSS;
    const schedule = win.setTimeout ? win.setTimeout.bind(win) : setTimeout;
    const cancel = win.clearTimeout ? win.clearTimeout.bind(win) : clearTimeout;

    let currentSettings = settings;
    let currentRate = rateModule.clampRate(rate);
    let enabled = true;
    let active = false;
    let collapsed = Boolean(settings.startCollapsed);
    let flashing = false;
    let flashTimer = 0;
    let collapseTimer = 0;
    let positionSaveTimer = 0;
    let dragState = null;

    function element(tag, attrs = {}, children = []) {
      const node = doc.createElement(tag);

      for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;

        if (key === 'text') {
          node.textContent = String(value);
          continue;
        }
        if (key === 'className') {
          node.className = value;
          continue;
        }
        if (key === 'dataset') {
          Object.assign(node.dataset, value);
          continue;
        }
        if (key === 'checked' || key === 'value' || key === 'disabled') {
          node[key] = value;
          continue;
        }
        if (key.startsWith('on') && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
          continue;
        }

        node.setAttribute(key, value === true ? '' : String(value));
      }

      for (const child of children) {
        if (child) node.append(child);
      }

      return node;
    }

    function createGrip() {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 12 18');
      svg.setAttribute('width', '10');
      svg.setAttribute('height', '16');
      svg.setAttribute('aria-hidden', 'true');

      for (const [cx, cy] of [
        [3, 3],
        [9, 3],
        [3, 9],
        [9, 9],
        [3, 15],
        [9, 15],
      ]) {
        const circle = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', String(cx));
        circle.setAttribute('cy', String(cy));
        circle.setAttribute('r', '1.2');
        circle.setAttribute('fill', 'currentColor');
        svg.append(circle);
      }

      const grip = element(
        'button',
        {
          type: 'button',
          className: 'sk-grip',
          'aria-label': 'Move Speed Keys. Use arrow keys to move.',
        },
        [svg],
      );

      grip.addEventListener('pointerdown', (event) => beginDrag(event, grip));
      grip.addEventListener('pointermove', (event) => moveDrag(event, grip));
      grip.addEventListener('pointerup', (event) => endDrag(event, grip));
      grip.addEventListener('pointercancel', (event) => endDrag(event, grip));
      grip.addEventListener('lostpointercapture', (event) => endDrag(event, grip));
      grip.addEventListener('keydown', (event) => moveWithKeyboard(event));

      return grip;
    }

    const root = element('div', {
      className: 'sk-root',
      dataset: { collapsed: String(collapsed), visible: 'false', flash: 'false' },
    });
    root.style.setProperty('--sk-accent', site.accent || '#e50914');
    root.style.setProperty('--sk-on-accent', site.onAccent || '#ffffff');

    const pillRate = element('span', {
      className: 'sk-pill-rate',
      text: rateModule.formatRate(currentRate),
    });
    const chevron = element('span', { className: 'sk-chevron', text: '⌄', 'aria-hidden': 'true' });
    const pillMain = element(
      'button',
      {
        type: 'button',
        className: 'sk-pill-main',
        'aria-expanded': String(!collapsed),
        'aria-controls': 'sk-panel',
      },
      [pillRate, chevron],
    );
    const pillGrip = createGrip();
    const pill = element('div', { className: 'sk-pill' }, [pillGrip, pillMain]);

    const panelRate = element('strong', {
      className: 'sk-rate',
      text: rateModule.formatRate(currentRate),
    });
    const hint = element('span', { className: 'sk-hint', text: 'subtitles in sync' });
    const readout = element('div', { className: 'sk-readout' }, [panelRate, hint]);

    const slider = element('input', {
      type: 'range',
      className: 'sk-slider',
      min: String(rateModule.MIN_RATE),
      max: String(rateModule.MAX_RATE),
      step: '0.05',
      value: String(currentRate),
      'aria-label': 'Playback speed',
    });

    const presetButtons = new Map();
    const presets = element('div', { className: 'sk-presets' });
    for (const preset of rateModule.PRESETS) {
      const button = element('button', {
        type: 'button',
        className: 'sk-preset',
        'aria-pressed': 'false',
        text: rateModule.formatRate(preset),
      });
      button.addEventListener('click', () => {
        onChange(preset);
        updateRate(preset);
        announceRate(preset);
      });
      presetButtons.set(preset, button);
      presets.append(button);
    }

    const minus = element('button', {
      type: 'button',
      className: 'sk-action',
      'aria-label': 'Slow down',
      text: '−',
    });
    minus.addEventListener('click', () => onStep(-1));

    const reset = element('button', {
      type: 'button',
      className: 'sk-action sk-action--wide',
      text: 'Reset',
    });
    reset.addEventListener('click', () => {
      onChange(1);
      updateRate(1);
      announceRate(1);
    });

    const plus = element('button', {
      type: 'button',
      className: 'sk-action',
      'aria-label': 'Speed up',
      text: '+',
    });
    plus.addEventListener('click', () => onStep(1));

    const settingsToggle = element('button', {
      type: 'button',
      className: 'sk-icon sk-settings-toggle',
      'aria-label': 'Speed Keys settings',
      'aria-expanded': 'false',
      'aria-controls': 'sk-settings',
      text: '⚙',
    });

    const actions = element('div', { className: 'sk-actions' }, [
      minus,
      reset,
      plus,
      settingsToggle,
    ]);

    const stepSelect = element('select', {
      className: 'sk-select',
      'aria-label': 'Key step',
    });
    for (const step of stepOptions) {
      stepSelect.append(
        element('option', { value: String(step), text: `${step}×` }),
      );
    }
    stepSelect.value = String(currentSettings.step);
    stepSelect.addEventListener('change', () => {
      onSettingsChange({ step: Number(stepSelect.value) });
    });

    const siteEnabledInput = element('input', {
      type: 'checkbox',
      id: 'sk-site-enabled',
      checked: currentSettings.perSite[site.id] !== false,
    });
    siteEnabledInput.addEventListener('change', () => {
      onSettingsChange({ perSite: { [site.id]: siteEnabledInput.checked } });
    });

    const showDockInput = element('input', {
      type: 'checkbox',
      id: 'sk-show-dock',
      checked: currentSettings.showDock,
    });
    showDockInput.addEventListener('change', () => {
      onSettingsChange({ showDock: showDockInput.checked });
    });

    const startCollapsedInput = element('input', {
      type: 'checkbox',
      id: 'sk-start-collapsed',
      checked: currentSettings.startCollapsed,
    });
    startCollapsedInput.addEventListener('change', () => {
      onSettingsChange({ startCollapsed: startCollapsedInput.checked });
    });

    const resetSettings = element('button', {
      type: 'button',
      className: 'sk-reset-settings',
      text: 'Reset settings',
    });
    resetSettings.addEventListener('click', () => {
      setSettingsOpen(false);
      onResetSettings();
    });

    const BINGE_CHECKBOXES = [
      ['sk-binge-skip-intro', 'skipIntro', 'Skip intro'],
      ['sk-binge-skip-recap', 'skipRecap', 'Skip recap'],
      ['sk-binge-skip-credits', 'skipCredits', 'Skip credits'],
      ['sk-binge-next', 'nextEpisode', 'Next episode'],
      ['sk-binge-still', 'dismissStillWatching', 'Dismiss "still watching"'],
    ];
    const PLAYER_CHECKBOXES = [
      ['sk-wheel-volume', 'wheelVolume', 'Wheel volume'],
      ['sk-dblclick-fullscreen', 'doubleClickFullscreen', 'Double-click fullscreen'],
    ];

    function buildToggleRow(definition, groupSettings, group) {
      const [id, key, label] = definition;
      const input = element('input', {
        type: 'checkbox',
        id,
        checked: groupSettings?.[key] === true,
      });
      input.addEventListener('change', () => {
        onSettingsChange({ [group]: { [key]: input.checked } });
      });
      checkboxInputs.set(id, input);
      return element('label', { className: 'sk-field' }, [
        element('span', { text: label }),
        input,
      ]);
    }

    const checkboxInputs = new Map();

    function buildBingeGroups() {
      const groups = [];
      const bingeCaps = Array.isArray(site.binge) ? site.binge : [];
      const bingeSettings = currentSettings.binge ?? {};

      if (bingeCaps.length) {
        const rows = BINGE_CHECKBOXES.filter(([, key]) => {
          const kind = {
            skipIntro: 'intro',
            skipRecap: 'recap',
            skipCredits: 'credits',
            nextEpisode: 'next',
            dismissStillWatching: 'stillWatching',
          }[key];
          return bingeCaps.includes(kind);
        }).map((definition) => buildToggleRow(definition, bingeSettings, 'binge'));

        if (rows.length) {
          groups.push(
            element('details', { className: 'sk-group' }, [
              element('summary', { text: 'Binge' }),
              ...rows,
            ]),
          );
        }
      }

      if (site.interactions?.wheelVolume === true || site.interactions?.doubleClickFullscreen === true) {
        const rows = PLAYER_CHECKBOXES.filter(([, key]) => site.interactions[key] === true).map(
          (definition) => buildToggleRow(definition, currentSettings.interactions ?? {}, 'interactions'),
        );

        groups.push(
          element('details', { className: 'sk-group' }, [
            element('summary', { text: 'Player' }),
            ...rows,
          ]),
        );
      }

      if (site.id === 'netflix') {
        const input = element('input', {
          type: 'checkbox',
          id: 'sk-household-bypass',
          checked: currentSettings.householdBypass === true,
        });
        input.addEventListener('change', () => {
          onSettingsChange({ householdBypass: input.checked });
        });
        checkboxInputs.set('sk-household-bypass', input);

        groups.push(
          element('details', { className: 'sk-group' }, [
            element('summary', { text: 'Netflix' }),
            element('label', { className: 'sk-field' }, [
              element('span', { text: 'Skip household check' }),
              input,
            ]),
            element('p', {
              className: 'sk-group-note',
              text: 'Unofficial workaround. Patched responses only, but use at your own risk.',
            }),
          ]),
        );
      }

      return groups;
    }

    const closeSettings = element('button', {
      type: 'button',
      className: 'sk-close-settings',
      text: 'Close',
    });

    const settingsPanel = element(
      'div',
      { className: 'sk-settings', id: 'sk-settings', hidden: true },
      [
        element('label', { className: 'sk-field' }, [
          element('span', { text: `Enable on ${site.label}` }),
          siteEnabledInput,
        ]),
        element('label', { className: 'sk-field' }, [
          element('span', { text: 'Key step' }),
          stepSelect,
        ]),
        element('label', { className: 'sk-field' }, [
          element('span', { text: 'Show speed dock' }),
          showDockInput,
        ]),
        element('label', { className: 'sk-field' }, [
          element('span', { text: 'Start collapsed' }),
          startCollapsedInput,
        ]),
        ...buildBingeGroups(),
        element('div', { className: 'sk-settings-actions' }, [
          resetSettings,
          closeSettings,
        ]),
      ],
    );

    const settingsOpen = () => !settingsPanel.hidden;

    function setSettingsOpen(open) {
      settingsPanel.hidden = !open;
      settingsToggle.setAttribute('aria-expanded', String(open));
      if (!open) restoreFocus();
      if (!open && currentSettings.startCollapsed) collapse();
      renderVisibility();
    }

    settingsToggle.addEventListener('click', () => setSettingsOpen(settingsPanel.hidden));
    closeSettings.addEventListener('click', () => setSettingsOpen(false));

    const collapseButton = element('button', {
      type: 'button',
      className: 'sk-icon sk-collapse',
      'aria-label': 'Collapse speed controls',
      text: '⌄',
    });
    collapseButton.addEventListener('click', collapse);

    const siteLabel = element('span', { className: 'sk-site', text: site.label });
    const title = element('div', { className: 'sk-title' }, [
      element('span', { text: 'Speed Keys' }),
      siteLabel,
    ]);

    const panelGrip = createGrip();
    const header = element('div', { className: 'sk-header' }, [
      panelGrip,
      title,
      collapseButton,
    ]);

    const footer = element('div', {
      className: 'sk-footer',
      text: '+ / − adjust · 0 reset',
    });
    const live = element('div', {
      className: 'sk-live',
      role: 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    });
    const liveAction = element('div', {
      className: 'sk-live-action',
      role: 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    });

    const panel = element(
      'section',
      {
        className: 'sk-panel',
        id: 'sk-panel',
        'aria-label': 'Playback speed controls',
        hidden: collapsed,
      },
      [header, readout, slider, presets, actions, settingsPanel, footer, live, liveAction],
    );

    root.append(pill, panel);

    const host = doc.createElement('div');
    host.id = 'speed-keys-dock';
    host.style.cssText =
      'all: initial; position: fixed; top: 72px; right: 16px; z-index: 2147483647; display: none;';

    const shadow = host.attachShadow({ mode: 'open' });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      shadow.adoptedStyleSheets = [sheet];
    } catch {
      const style = doc.createElement('style');
      style.textContent = css;
      shadow.append(style);
    }
    shadow.append(root);

    function clampPositionSafe(position) {
      if (typeof clampPosition !== 'function') return position;
      const rect = host.getBoundingClientRect();
      return clampPosition(
        position,
        { width: win.innerWidth, height: win.innerHeight },
        { width: rect.width || host.offsetWidth, height: rect.height || host.offsetHeight },
      );
    }

    function applyPosition(position) {
      if (dragState) return;

      if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
        const next = clampPositionSafe(position);
        host.style.right = 'auto';
        host.style.left = `${next.x}px`;
        host.style.top = `${next.y}px`;
        return;
      }

      host.style.left = 'auto';
      host.style.right = '16px';
      host.style.top = '72px';
    }

    function renderVisibility() {
      const persistent = active && (currentSettings.showDock || !enabled);
      const transient = active && (flashing || settingsOpen());
      const visible = persistent || transient;

      host.style.display = visible ? 'block' : 'none';
      root.dataset.visible = String(visible);

      if (visible) applyPosition(currentSettings.position);
    }

    function renderCollapsed() {
      panel.hidden = collapsed;
      root.dataset.collapsed = String(collapsed);
      pillMain.setAttribute('aria-expanded', String(!collapsed));

      const stateLabel = enabled
        ? `Playback speed ${Number(currentRate.toFixed(2))} times`
        : `Speed Keys is off for ${site.label}`;
      pillMain.setAttribute(
        'aria-label',
        `${stateLabel}. ${collapsed ? 'Expand' : 'Collapse'} controls.`,
      );
    }

    function expand() {
      collapsed = false;
      renderCollapsed();
      cancel(collapseTimer);
      applyPosition(currentSettings.position);
    }

    function collapse() {
      collapsed = true;
      renderCollapsed();
      cancel(collapseTimer);
      restoreFocus();
      applyPosition(currentSettings.position);
    }

    function restoreFocus() {
      const active = shadow.activeElement;
      if (!active) return;

      if (settingsPanel.contains(active) && settingsPanel.hidden) {
        settingsToggle.focus();
        return;
      }

      if (panel.contains(active) && panel.hidden) {
        pillMain.focus();
      }
    }

    pillMain.addEventListener('click', () => {
      if (collapsed) expand();
      else collapse();
    });

    function announceRate(value = currentRate) {
      const text = `Playback speed ${Number(value.toFixed(2))} times`;
      live.textContent = '';
      schedule(() => {
        live.textContent = text;
      }, 0);
    }

    function renderRate() {
      const text = enabled ? rateModule.formatRate(currentRate) : 'Off';
      pillRate.textContent = text;
      panelRate.textContent = text;
      slider.setAttribute(
        'aria-valuetext',
        enabled ? `${Number(currentRate.toFixed(2))} times speed` : 'Speed Keys is off',
      );

      const stateLabel = enabled
        ? `Playback speed ${Number(currentRate.toFixed(2))} times`
        : `Speed Keys is off for ${site.label}`;
      pillMain.setAttribute(
        'aria-label',
        `${stateLabel}. ${collapsed ? 'Expand' : 'Collapse'} controls.`,
      );
    }

    function updateRate(value) {
      currentRate = rateModule.clampRate(value);
      slider.value = String(currentRate);

      const progress =
        ((currentRate - rateModule.MIN_RATE) / (rateModule.MAX_RATE - rateModule.MIN_RATE)) * 100;
      slider.style.setProperty('--sk-slider-progress', `${progress.toFixed(2)}%`);

      for (const [preset, button] of presetButtons) {
        button.setAttribute(
          'aria-pressed',
          String(Math.abs(preset - currentRate) < 0.001),
        );
      }

      renderRate();
    }

    function renderEnabledState() {
      root.dataset.enabled = String(enabled);

      const disabled = !enabled;
      for (const button of presetButtons.values()) button.disabled = disabled;
      minus.disabled = disabled;
      reset.disabled = disabled;
      plus.disabled = disabled;
      slider.disabled = disabled;
      siteEnabledInput.checked = enabled;

      hint.textContent = enabled
        ? 'subtitles in sync'
        : `Speed Keys is off for ${site.label}.`;

      updateRate(currentRate);
    }

    function flashVisual(message) {
      if (!enabled || !active) return;

      flashing = true;
      if (message) hint.textContent = message;
      renderVisibility();

      if (currentSettings.startCollapsed) {
        expand();
        cancel(collapseTimer);
        collapseTimer = schedule(function tryCollapse() {
          if (
            root.matches(':hover') ||
            root.matches(':focus-within') ||
            settingsOpen()
          ) {
            collapseTimer = schedule(tryCollapse, 800);
            return;
          }
          collapse();
        }, 2400);
      } else {
        expand();
      }

      root.dataset.flash = 'true';
      cancel(flashTimer);
      flashTimer = schedule(() => {
        flashing = false;
        root.dataset.flash = 'false';
        if (message) hint.textContent = 'subtitles in sync';
        renderVisibility();
      }, 2600);
    }

    function flash(message) {
      flashVisual(message);
      announceRate();
    }

    function notify(message) {
      // Visual flash only — automatic actions stay silent for screen readers.
      flashVisual(message);
    }

    function announce(message) {
      liveAction.textContent = '';
      schedule(() => {
        liveAction.textContent = message;
      }, 0);
    }

    function setEnabled(value) {
      enabled = Boolean(value);
      if (!enabled) {
        flashing = false;
        cancel(flashTimer);
        cancel(collapseTimer);
      }
      renderEnabledState();
      renderVisibility();
    }

    function setActive(value) {
      active = Boolean(value);
      if (!active) {
        flashing = false;
        cancel(flashTimer);
        cancel(collapseTimer);
      }
      renderVisibility();
    }

    function setSettings(next) {
      const previousStartCollapsed = currentSettings.startCollapsed;
      currentSettings = next;

      stepSelect.value = String(next.step);
      siteEnabledInput.checked = next.perSite[site.id] !== false;
      showDockInput.checked = next.showDock;
      startCollapsedInput.checked = next.startCollapsed;

      for (const [id, key] of [
        ['sk-binge-skip-intro', 'skipIntro'],
        ['sk-binge-skip-recap', 'skipRecap'],
        ['sk-binge-skip-credits', 'skipCredits'],
        ['sk-binge-next', 'nextEpisode'],
        ['sk-binge-still', 'dismissStillWatching'],
      ]) {
        const input = checkboxInputs.get(id);
        if (input) input.checked = next.binge?.[key] === true;
      }

      for (const [id, key] of [
        ['sk-wheel-volume', 'wheelVolume'],
        ['sk-dblclick-fullscreen', 'doubleClickFullscreen'],
      ]) {
        const input = checkboxInputs.get(id);
        if (input) input.checked = next.interactions?.[key] === true;
      }

      const householdInput = checkboxInputs.get('sk-household-bypass');
      if (householdInput) householdInput.checked = next.householdBypass === true;

      if (next.startCollapsed !== previousStartCollapsed && !settingsOpen()) {
        collapsed = next.startCollapsed;
        renderCollapsed();
      }

      renderVisibility();
    }

    function beginDrag(event, grip) {
      if (event.button !== 0) return;

      const control = event.target.closest?.('button, input, select, textarea, a');
      if (control && control !== grip) return;

      const rect = host.getBoundingClientRect();
      dragState = {
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
        pointerId: event.pointerId,
        moved: false,
        last: null,
      };

      try {
        grip.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is a progressive enhancement.
      }
    }

    function moveDrag(event, grip) {
      if (!dragState || dragState.pointerId !== event.pointerId) return;
      if (!grip.hasPointerCapture?.(event.pointerId)) return;

      const next = clampPositionSafe({
        x: event.clientX - dragState.offsetX,
        y: event.clientY - dragState.offsetY,
      });

      host.style.right = 'auto';
      host.style.left = `${next.x}px`;
      host.style.top = `${next.y}px`;
      dragState.last = next;
      dragState.moved = true;
    }

    function endDrag(event, grip) {
      if (!dragState || dragState.pointerId !== event.pointerId) return;

      const state = dragState;
      dragState = null;

      try {
        grip.releasePointerCapture?.(event.pointerId);
      } catch {
        // Ignore.
      }

      if (state.moved && state.last) {
        onSettingsChange({ position: state.last });
        live.textContent = 'Speed Keys moved';
      }
    }

    function queuePositionSave(position) {
      cancel(positionSaveTimer);
      positionSaveTimer = schedule(() => onSettingsChange({ position }), 300);
    }

    function moveWithKeyboard(event) {
      const distance = 15;
      let dx = 0;
      let dy = 0;

      if (event.key === 'ArrowLeft') dx = -distance;
      else if (event.key === 'ArrowRight') dx = distance;
      else if (event.key === 'ArrowUp') dy = -distance;
      else if (event.key === 'ArrowDown') dy = distance;
      else return;

      event.preventDefault();

      const rect = host.getBoundingClientRect();
      const next = clampPositionSafe({ x: rect.left + dx, y: rect.top + dy });

      host.style.right = 'auto';
      host.style.left = `${next.x}px`;
      host.style.top = `${next.y}px`;
      queuePositionSave(next);
      live.textContent = 'Speed Keys moved';
    }

    slider.addEventListener('input', () => {
      const next = Number(slider.value);
      updateRate(next);
      onChange(next);
    });

    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;

      if (settingsOpen()) {
        setSettingsOpen(false);
        event.stopPropagation();
        return;
      }

      collapse();
    });

    function mountHost() {
      const fullscreen = doc.fullscreenElement || doc.webkitFullscreenElement;
      const parent =
        fullscreen && fullscreen !== host && fullscreen.tagName !== 'VIDEO'
          ? fullscreen
          : doc.body || doc.documentElement;

      if (!parent) {
        doc.addEventListener('DOMContentLoaded', mountHost, { once: true });
        return;
      }

      if (host.parentNode !== parent) parent.append(host);
    }

    function handleResize() {
      if (host.style.display !== 'none') applyPosition(currentSettings.position);
    }

    mountHost();
    doc.addEventListener('fullscreenchange', mountHost, true);
    doc.addEventListener('webkitfullscreenchange', mountHost, true);
    win.addEventListener('resize', handleResize);

    updateRate(currentRate);
    renderCollapsed();
    renderVisibility();

    return {
      element: host,
      update(value) {
        updateRate(value);
      },
      flash,
      notify,
      announce,
      setSettings,
      setEnabled,
      setActive,
      expand,
      collapse,
      getRate() {
        return currentRate;
      },
      destroy() {
        cancel(flashTimer);
        cancel(collapseTimer);
        cancel(positionSaveTimer);
        doc.removeEventListener('fullscreenchange', mountHost, true);
        doc.removeEventListener('webkitfullscreenchange', mountHost, true);
        win.removeEventListener('resize', handleResize);
        host.remove();
      },
    };
  }

  return { createDock };
}


'use strict';

function createVideoHostModule() {
  function isVisibleVideo(video, doc = globalThis.document) {
    if (!video) return false;

    const rect = video.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;

    const view = doc.defaultView || globalThis;
    const style = view.getComputedStyle?.(video);
    return !style || (style.display !== 'none' && style.visibility !== 'hidden');
  }

  function allVideos(doc) {
    const videos = Array.from(doc.querySelectorAll('video'));
    if (videos.some((video) => isVisibleVideo(video, doc))) return videos;

    // A few players keep the video inside an open shadow root.
    for (const element of doc.querySelectorAll('*')) {
      if (!element.shadowRoot) continue;
      videos.push(...element.shadowRoot.querySelectorAll('video'));
    }
    return videos;
  }

  function findLargestVisibleVideo(doc = globalThis.document) {
    const videos = allVideos(doc).filter((video) => isVisibleVideo(video, doc));
    if (videos.length === 0) return null;
    if (videos.length === 1) return videos[0];

    let best = null;
    let bestScore = -Infinity;

    for (const video of videos) {
      const rect = video.getBoundingClientRect();
      const area = Math.max(0, rect.width) * Math.max(0, rect.height);
      const playing = !video.paused && !video.ended ? 1e9 : 0;
      const ready = video.readyState >= 2 ? 1e6 : 0;
      const score = area + playing + ready;

      if (score > bestScore) {
        best = video;
        bestScore = score;
      }
    }

    return best;
  }

  function findPrimeVideo(doc = globalThis.document) {
    const player = doc.querySelector('#dv-web-player');
    const video = player ? player.querySelector('video') : null;
    return isVisibleVideo(video, doc) ? video : null;
  }

  function findVideo(site, doc = globalThis.document) {
    if (!site) return null;

    const path = doc.location?.pathname || '';
    if (typeof site.isWatchPath === 'function' && !site.isWatchPath(path)) return null;

    if (site.videoStrategy === 'prime') return findPrimeVideo(doc);
    return findLargestVisibleVideo(doc);
  }

  return { isVisibleVideo, allVideos, findLargestVisibleVideo, findPrimeVideo, findVideo };
}


'use strict';

function createHostModule() {
  function startSpeedKeys({
    storageKind = 'local',
    storage = globalThis.localStorage,
    doc = globalThis.document,
    win = globalThis,
  } = {}) {
    const sites = createSitesModule();
    const site = sites.detectSite(doc?.location?.hostname || '', doc?.location?.pathname || '');
    if (!site) return null;

    const rate = createRateModule();
    const settings = createSettingsModule();
    const keyboard = createKeyboardModule();
    const stores = createStoreModule();
    const players = createPlayerModule();
    const apps = createAppModule();
    const docks = createDockModule();
    const videos = createVideoHostModule();
    const household = createHouseholdModule();
    const binge = createBingeModule();
    const interactions = createInteractionsModule();

    // Opt-in household-check helper: the flag is written by the app from
    // settings; the patch only acts while it reads 'on'.
    try {
      household.install({
        win,
        isEnabled: () => doc?.documentElement?.dataset?.speedKeysHousehold === 'on',
      });
    } catch {
      // The page keeps working if the patch cannot install.
    }

    const settingsStore =
      storageKind === 'chrome'
        ? stores.createChromeStore(storage, stores.CHROME_SETTINGS_KEY)
        : stores.createLocalStore(storage, settings.SETTINGS_KEY, win);

    const player = players.createPlayer({
      getVideo: () => videos.findVideo(site, doc),
      clampRate: rate.clampRate,
      initialRate: null,
    });

    const bingeModule = binge;
    const interactionsModule = interactions;
    const videosModule = videos;

    const app = apps.createApp({
      site,
      settingsStore,
      player,
      rate,
      settings,
      keyboard,
      createDock: docks.createDock,
      binge: bingeModule.createBinge({
        site,
        doc,
        win,
        getSettings: () => {
          try {
            return app?.getState().settings ?? null;
          } catch {
            return null;
          }
        },
      }),
      createInteractions: interactionsModule.createInteractions,
      loadRate: () => {
        try {
          const current = win.localStorage.getItem('speed-keys:rate');
          const legacy = win.localStorage.getItem('nf-speed-keys:rate');

          if (current === null && legacy !== null) {
            win.localStorage.setItem('speed-keys:rate', legacy);
            win.localStorage.removeItem('nf-speed-keys:rate');
            return rate.parseRate(legacy);
          }

          return rate.parseRate(current ?? legacy);
        } catch {
          return null;
        }
      },
      saveRate: (value) => {
        try {
          win.localStorage.setItem('speed-keys:rate', String(value));
          win.localStorage.removeItem('nf-speed-keys:rate');
        } catch {
          // Storage can be unavailable; the in-memory rate still works for this page.
        }
      },
      doc,
      win,
    });

    const ready = app.start().catch((error) => {
      if (globalThis.console?.warn) console.warn('[Speed Keys] start failed', error);
    });

    return { app, site, rate, settings, player, ready };
  }

  return { startSpeedKeys };
}


'use strict';

const harnessWindow = globalThis;
const rate = createRateModule();
const settings = createSettingsModule();
const keyboard = createKeyboardModule();
const stores = createStoreModule();
const players = createPlayerModule();
const apps = createAppModule();
const docks = createDockModule();
const videos = createVideoHostModule();
const bingeModule = createBingeModule();
const interactionsModule = createInteractionsModule();

const site = Object.freeze({
  id: 'test',
  label: 'Test Site',
  accent: '#7c3aed',
  onAccent: '#ffffff',
  videoStrategy: 'largest',
  isWatchPath: () => true,
  playerContainer: 'main',
  binge: Object.freeze(['intro', 'recap', 'next']),
  interactions: Object.freeze({ wheelVolume: true, doubleClickFullscreen: true }),
});

const settingsStore = stores.createLocalStore(
  harnessWindow.localStorage,
  settings.SETTINGS_KEY,
  harnessWindow,
);

const player = players.createPlayer({
  getVideo: () => videos.findLargestVisibleVideo(document),
  clampRate: rate.clampRate,
  initialRate: null,
});

const app = apps.createApp({
  site,
  settingsStore,
  player,
  rate,
  settings,
  keyboard,
  createDock: docks.createDock,
  binge: bingeModule.createBinge({
    site,
    doc: document,
    win: harnessWindow,
    getSettings: () => app.getState().settings,
  }),
  createInteractions: interactionsModule.createInteractions,
  loadRate: () => {
    try {
      return rate.parseRate(harnessWindow.localStorage.getItem('speed-keys:rate'));
    } catch {
      return null;
    }
  },
  saveRate: (value) => {
    try {
      harnessWindow.localStorage.setItem('speed-keys:rate', String(value));
    } catch {
      // Ignore storage failures in the harness.
    }
  },
  doc: document,
  win: harnessWindow,
});

harnessWindow.__speedKeysHarness = { app, site };

// Optional ?skips fixture: visible skip buttons for binge E2E tests.
if (new URLSearchParams(harnessWindow.location?.search || '').has('skips')) {
  harnessWindow.__skipClicks = { intro: 0, recap: 0, next: 0 };

  function makeSkipButton(id, label, kind) {
    const button = document.createElement('button');
    button.id = id;
    button.textContent = label;
    button.style.cssText =
      'position: fixed; right: 16px; bottom: 120px; z-index: 2147483000; padding: 10px 16px;';
    button.addEventListener('click', () => {
      harnessWindow.__skipClicks[kind] += 1;
    });
    document.body.append(button);
    return button;
  }

  makeSkipButton('skip-intro', 'Skip Intro', 'intro');
  makeSkipButton('skip-recap', 'Skip Recap', 'recap');
  makeSkipButton('skip-next', 'Next Episode', 'next');
}
app.start();

})();
