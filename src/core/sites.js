'use strict';

function createSitesModule() {
  const SITES = Object.freeze({
    netflix: Object.freeze({
      id: 'netflix',
      label: 'Netflix',
      accent: '#e50914',
      videoStrategy: 'largest',
      isWatchPath: (path) => /(^|\/)watch(\/|$)/.test(path),
    }),
    crunchyroll: Object.freeze({
      id: 'crunchyroll',
      label: 'Crunchyroll',
      accent: '#f47521',
      videoStrategy: 'largest',
      isWatchPath: (path) => /\/watch\//.test(path),
    }),
    primevideo: Object.freeze({
      id: 'primevideo',
      label: 'Prime Video',
      accent: '#00a8e1',
      videoStrategy: 'prime',
      isWatchPath: () => true,
    }),
    youtube: Object.freeze({
      id: 'youtube',
      label: 'YouTube',
      accent: '#ff0000',
      videoStrategy: 'largest',
      isWatchPath: (path) => path === '/watch' || path.startsWith('/watch/'),
    }),
  });

  function hostMatches(host, domain) {
    return host === domain || host.endsWith(`.${domain}`);
  }

  function detectSite(hostname, pathname) {
    const host = String(hostname || '').toLowerCase();
    const path = String(pathname || '');

    if (hostMatches(host, 'netflix.com')) {
      return /(^|\/)watch(\/|$)/.test(path) ? SITES.netflix : null;
    }

    if (hostMatches(host, 'crunchyroll.com')) {
      return /\/watch\//.test(path) ? SITES.crunchyroll : null;
    }

    if (hostMatches(host, 'primevideo.com')) {
      return SITES.primevideo;
    }

    if (hostMatches(host, 'youtube.com')) {
      return path === '/watch' || path.startsWith('/watch/') ? SITES.youtube : null;
    }

    return null;
  }

  return { SITES, detectSite };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createSitesModule };
}
