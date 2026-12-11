'use strict';

// Cross-origin player bridge. Crunchyroll's Vilos player runs on
// static.crunchyroll.com, so the top page cannot touch its <video> directly.
// The player frame publishes compact state snapshots to its parent and accepts
// a small, fixed command vocabulary; the parent validates the frame before
// trusting anything it sends.

function createFrameBridgeModule() {
  const CHANNEL = 'bingekit:player';

  function createHostBridge({
    win,
    isTrustedFrame,
    now = () => Date.now(),
    staleAfter = 2500,
    timeout = 1500,
  } = {}) {
    let started = false;
    let player = null;
    let pending = new Map();
    let nextId = 1;

    function isStale() {
      return !player || now() - player.at > staleAfter;
    }

    function handleState(event) {
      if (typeof isTrustedFrame === 'function' && !isTrustedFrame(event)) return;
      player = {
        source: event.source,
        origin: event.origin || '*',
        state: event.data.state ?? null,
        at: now(),
      };
    }

    function handleResponse(message) {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      entry.resolve({
        ok: message.ok === true,
        result: message.result,
        error: typeof message.error === 'string' ? message.error : '',
      });
    }

    function onMessage(event) {
      const data = event?.data;
      if (!data || data.channel !== CHANNEL) return;

      if (data.type === 'state') {
        handleState(event);
      } else if (data.type === 'response') {
        handleResponse(data);
      }
    }

    function start() {
      if (started) return;
      started = true;
      win?.addEventListener?.('message', onMessage);
    }

    function stop() {
      if (!started) return;
      started = false;
      win?.removeEventListener?.('message', onMessage);
      for (const entry of pending.values()) {
        entry.resolve({ ok: false, result: null, error: 'stopped' });
      }
      pending = new Map();
    }

    function hasPlayer() {
      return !isStale();
    }

    function getState() {
      return isStale() ? null : player.state;
    }

    function send(command, payload) {
      if (isStale() || !player?.source) return null;

      const id = nextId;
      nextId += 1;
      const target = player;

      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          resolve({ ok: false, result: null, error: 'timeout' });
        }, timeout);

        pending.set(id, {
          resolve: (response) => {
            clearTimeout(timer);
            resolve(response);
          },
        });

        try {
          target.source.postMessage(
            { channel: CHANNEL, type: 'command', id, command, payload },
            target.origin || '*',
          );
        } catch {
          clearTimeout(timer);
          pending.delete(id);
          resolve({ ok: false, result: null, error: 'post failed' });
        }
      });
    }

    return { start, stop, hasPlayer, getState, send };
  }

  function createPlayerBridge({ win, getState, runCommand, now = () => Date.now() } = {}) {
    let started = false;

    function publish() {
      const state = typeof getState === 'function' ? getState() : null;
      const parent = win?.parent;
      if (!parent || parent === win) return;
      try {
        parent.postMessage({ channel: CHANNEL, type: 'state', state, at: now() }, '*');
      } catch {
        // Posting is best-effort; the next tick retries.
      }
    }

    function onMessage(event) {
      const data = event?.data;
      if (!data || data.channel !== CHANNEL || data.type !== 'command') return;

      let ok = true;
      let result = null;
      let error = '';
      try {
        result = typeof runCommand === 'function' ? runCommand(data.command, data.payload) : null;
      } catch (cause) {
        ok = false;
        error = String(cause?.message || cause || 'command failed');
      }

      const target = event.source || win?.parent;
      try {
        target?.postMessage?.(
          { channel: CHANNEL, type: 'response', id: data.id, ok, result, error },
          event.origin || '*',
        );
      } catch {
        // The host will time out and fall back to its own controls.
      }

      if (ok) publish();
    }

    function start() {
      if (started) return;
      started = true;
      win?.addEventListener?.('message', onMessage);
    }

    function stop() {
      if (!started) return;
      started = false;
      win?.removeEventListener?.('message', onMessage);
    }

    return { start, stop, publish };
  }

  return { CHANNEL, createHostBridge, createPlayerBridge };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createFrameBridgeModule };
}
