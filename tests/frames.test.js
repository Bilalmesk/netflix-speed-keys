'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createFrameBridgeModule } = require('../src/core/frames.js');

const frames = createFrameBridgeModule();

function createPeer(name, origin) {
  const listeners = new Set();
  const peer = {
    name,
    origin,
    parent: null,
    __source: null,
    addEventListener(type, listener) {
      if (type === 'message') listeners.add(listener);
    },
    removeEventListener(type, listener) {
      if (type === 'message') listeners.delete(listener);
    },
    receive(event) {
      for (const listener of [...listeners]) listener(event);
    },
    postMessage(data, targetOrigin) {
      // A window's postMessage delivers into that window; the peer is the sender.
      peer.receive({
        data,
        source: peer.__source,
        origin: peer.__source?.origin ?? '',
        targetOrigin,
      });
    },
  };
  return peer;
}

function pair() {
  const top = createPeer('top', 'https://www.crunchyroll.com');
  const player = createPeer('player', 'https://static.crunchyroll.com');
  top.__source = player;
  player.__source = top;
  top.parent = top;
  player.parent = top;
  return { top, player };
}

test('player publishes its state to the host frame', () => {
  const { top, player } = pair();
  const state = { active: true, rate: 1.5 };

  const bridge = frames.createPlayerBridge({
    win: player,
    getState: () => state,
    runCommand: () => null,
  });

  bridge.start();

  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: (event) => event.source === player,
  });
  host.start();

  bridge.publish();

  assert.deepEqual(host.getState(), state);
  assert.equal(host.hasPlayer(), true);
});

test('host commands run in the player frame and resolve with the result', async () => {
  const { top, player } = pair();
  const calls = [];
  let rate = 1.5;

  const playerBridge = frames.createPlayerBridge({
    win: player,
    getState: () => ({ active: true, rate }),
    runCommand: (command, payload) => {
      calls.push({ command, payload });
      if (command === 'set-rate') rate = payload.rate;
      return { rate };
    },
  });
  playerBridge.start();

  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: (event) => event.source === player,
  });
  host.start();
  playerBridge.publish();

  const response = await host.send('set-rate', { rate: 2 });

  assert.equal(response.ok, true);
  assert.deepEqual(response.result, { rate: 2 });
  assert.deepEqual(calls, [{ command: 'set-rate', payload: { rate: 2 } }]);
  assert.deepEqual(host.getState(), { active: true, rate: 2 });
});

test('messages from untrusted frames never become player state', async () => {
  const { top, player } = pair();
  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: (event) => event.source === player,
  });
  host.start();

  const evil = createPeer('evil', 'https://evil.example.com');
  evil.__source = top;
  top.receive({
    data: { channel: frames.CHANNEL, type: 'state', state: { active: true, rate: 4 } },
    source: evil,
    origin: evil.origin,
  });

  assert.equal(host.getState(), null);
  assert.equal(host.hasPlayer(), false);
});

test('bridge ignores unrelated window messages', () => {
  const { top, player } = pair();
  const bridge = frames.createPlayerBridge({
    win: player,
    getState: () => ({ active: true }),
    runCommand: () => null,
  });
  bridge.start();

  assert.doesNotThrow(() => {
    top.receive({ data: { type: 'unrelated' }, source: player, origin: player.origin });
  });
});

test('the host reports no player once the state goes stale', () => {
  const { top, player } = pair();
  let now = 1000;
  const playerBridge = frames.createPlayerBridge({
    win: player,
    getState: () => ({ active: true }),
    runCommand: () => null,
    now: () => now,
  });
  playerBridge.start();

  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: (event) => event.source === player,
    now: () => now,
    staleAfter: 2500,
  });
  host.start();
  playerBridge.publish();
  assert.equal(host.hasPlayer(), true);

  now += 3000;
  assert.equal(host.hasPlayer(), false);
  assert.equal(host.getState(), null);
});

test('a failed player command resolves with ok:false instead of throwing', async () => {
  const { top, player } = pair();
  const playerBridge = frames.createPlayerBridge({
    win: player,
    getState: () => ({ active: true }),
    runCommand: () => {
      throw new Error('boom');
    },
  });
  playerBridge.start();

  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: (event) => event.source === player,
    timeout: 200,
  });
  host.start();
  playerBridge.publish();

  const response = await host.send('skip');
  assert.equal(response.ok, false);
  assert.match(response.error, /boom/);
});

test('a command with no player resolves to null', async () => {
  const { top } = pair();
  const host = frames.createHostBridge({
    win: top,
    isTrustedFrame: () => false,
  });
  host.start();

  assert.equal(await host.send('skip'), null);
});
