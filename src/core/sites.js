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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createSitesModule };
}
