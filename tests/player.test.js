'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlayerModule } = require('../src/core/player.js');
const { createRateModule } = require('../src/core/rate.js');

const playerModule = createPlayerModule();
const rate = createRateModule();

class FakeVideo {
  constructor() {
    this.playbackRate = 1;
    this.defaultPlaybackRate = 1;
    this.preservesPitch = false;
    this.paused = false;
    this.ended = false;
    this.readyState = 4;
    this.handlers = {};
  }

  addEventListener(type, handler) {
    (this.handlers[type] ||= []).push(handler);
  }

  emit(type) {
    for (const handler of this.handlers[type] || []) handler();
  }
}

function createPlayer(overrides = {}) {
  const video = overrides.video || new FakeVideo();
  let clock = overrides.clock ?? 2000;
  const changes = [];
  const player = playerModule.createPlayer({
    getVideo: () => video,
    clampRate: rate.clampRate,
    initialRate: overrides.initialRate ?? null,
    now: () => clock,
    onRateChange: (value) => changes.push(value),
  });

  return {
    video,
    player,
    changes,
    setClock(value) {
      clock = value;
    },
  };
}

test('scan attaches once and leaves speed alone before a choice is made', () => {
  const { player, video } = createPlayer();
  player.scan();
  player.scan();
  assert.equal(video.playbackRate, 1);
  assert.equal(video.defaultPlaybackRate, 1);
});

test('setRate applies the rate, default rate, and pitch preservation', () => {
  const { player, video, changes } = createPlayer();
  player.setRate(1.5);

  assert.equal(video.playbackRate, 1.5);
  assert.equal(video.defaultPlaybackRate, 1.5);
  assert.equal(video.preservesPitch, true);
  assert.deepEqual(changes, [1.5]);
  assert.equal(player.getRate(), 1.5);
});

test('setRate clamps extreme values', () => {
  const { player, video } = createPlayer();
  player.setRate(99);
  assert.equal(video.playbackRate, 4);

  player.setRate(0);
  assert.equal(video.playbackRate, 0.25);
});

test('media events restore the chosen rate', () => {
  const { player, video } = createPlayer();
  player.setRate(1.75);
  video.playbackRate = 1;
  video.emit('playing');
  assert.equal(video.playbackRate, 1.75);
});

test('ratechange retries at most once per second', () => {
  const { player, video, setClock } = createPlayer({ initialRate: 1.5 });
  player.scan();
  assert.equal(video.playbackRate, 1.5);

  video.playbackRate = 1;
  setClock(2000);
  video.emit('ratechange');
  assert.equal(video.playbackRate, 1.5);

  video.playbackRate = 1;
  setClock(2100);
  video.emit('ratechange');
  assert.equal(video.playbackRate, 1);

  setClock(3200);
  video.emit('ratechange');
  assert.equal(video.playbackRate, 1.5);
});

test('reset returns to normal speed', () => {
  const { player, video } = createPlayer({ initialRate: 2 });
  player.scan();
  assert.equal(player.reset(), 1);
  assert.equal(video.playbackRate, 1);
});

test('a disabled player does not apply or enforce a rate', () => {
  const { player, video } = createPlayer({ initialRate: 2 });

  player.setEnabled(false);
  player.scan();
  assert.equal(video.playbackRate, 1);

  player.setRate(1.5);
  video.playbackRate = 1;
  video.emit('playing');
  assert.equal(video.playbackRate, 1);

  player.setEnabled(true);
  assert.equal(video.playbackRate, 1.5);
  assert.equal(player.isEnabled(), true);
});
