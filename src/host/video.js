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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createVideoHostModule };
}
