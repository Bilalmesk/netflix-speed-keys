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
    let lastRateKick = 0;
    const watchedVideos = new WeakSet();

    function apply(video) {
      if (!video || desiredRate === null) return;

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
      if (desiredRate === null) return;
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

    return { attach, apply, getRate, reset, scan, setRate };
  }

  return { createPlayer, MEDIA_EVENTS };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createPlayerModule };
}
