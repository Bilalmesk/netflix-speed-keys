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

    function isInteractiveTarget(target) {
      if (!target || typeof target.closest !== 'function') return false;
      try {
        return Boolean(
          target.closest(
            'button, a, input, select, textarea, [role="button"], [role="link"], [contenteditable="true"]',
          ),
        );
      } catch {
        return false;
      }
    }

    function handleDblClick(event) {
      try {
        if (!isEnabled?.()) return;
        if (!fullscreenEnabled()) return;
        if (event.defaultPrevented) return;
        // Player controls own their double-clicks; hijacking them would break
        // the site's own buttons and skip controls.
        if (isInteractiveTarget(event.target)) return;

        const video = getVideo?.();
        if (!video) return;

        const container = findContainer();
        if (!eventInsideElement(event, container ?? video)) return;

        const active = doc.fullscreenElement || doc.webkitFullscreenElement;
        event.preventDefault();
        event.stopPropagation?.();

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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createInteractionsModule };
}
