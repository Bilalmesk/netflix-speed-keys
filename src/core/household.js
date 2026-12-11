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

  const HOUSEHOLD_MIRROR_KEY = 'speed-keys:household';

  // Read the opt-in flag from the page-side hooks. The dataset is set by the
  // content script once settings load; the localStorage mirror is written on
  // the previous page too, so the very first Netflix GraphQL request of a new
  // page can already see the preference.
  function readHouseholdFlag({ doc, storage } = {}) {
    try {
      if (doc?.documentElement?.dataset?.speedKeysHousehold === 'on') return true;
    } catch {
      // Fall through to storage.
    }

    try {
      return storage?.getItem?.(HOUSEHOLD_MIRROR_KEY) === '1';
    } catch {
      return false;
    }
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

  return {
    HOUSEHOLD_FIELDS,
    HOUSEHOLD_MIRROR_KEY,
    isNetflixGraphQL,
    transformHouseholdPayload,
    readHouseholdFlag,
    install,
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createHouseholdModule };
}
