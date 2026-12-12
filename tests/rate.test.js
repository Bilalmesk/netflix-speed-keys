'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRateModule } = require('../src/core/rate.js');

const rate = createRateModule();

test('clampRate keeps values inside 0.25x to 4x', () => {
  assert.equal(rate.clampRate(0), 0.25);
  assert.equal(rate.clampRate(5), 4);
  assert.equal(rate.clampRate(1.333), 1.33);
});

test('formatRate renders a compact multiplication sign', () => {
  assert.equal(rate.formatRate(1), '1×');
  assert.equal(rate.formatRate(1.5), '1.5×');
  assert.equal(rate.formatRate(1.25), '1.25×');
});

test('parseRate accepts finite positive numbers and rejects junk', () => {
  assert.equal(rate.parseRate('1.5'), 1.5);
  assert.equal(rate.parseRate('nope'), null);
  assert.equal(rate.parseRate('-1'), null);
  assert.equal(rate.parseRate('0'), null);
  assert.equal(rate.parseRate(null), null);
});

test('snapRate rounds to the nearest step while keeping common speeds reachable', () => {
  assert.equal(rate.snapRate(1.03, 0.1), 1);
  assert.equal(rate.snapRate(1.0, 0.25), 1);
  assert.equal(rate.snapRate(3.14, 0.25), 3.25);
  assert.equal(rate.snapRate(0.25, 0.5), 0.25);

  for (const step of [0.05, 0.1, 0.25, 0.5]) {
    for (const target of [1, 1.5, 2]) {
      assert.equal(rate.snapRate(target, step), target);
    }
  }
});

test('stepRate moves one step and clamps at both ends', () => {
  assert.equal(rate.stepRate(1, 1, 0.25), 1.25);
  assert.equal(rate.stepRate(4, 1, 0.25), 4);
  assert.equal(rate.stepRate(0.25, -1, 0.25), 0.25);
  assert.equal(rate.stepRate(1.03, 1, 0.1), 1.13);
});

test('presets are inside the supported range and include normal speed', () => {
  assert.ok(rate.PRESETS.includes(1));
  assert.ok(rate.PRESETS.includes(2));
  for (const preset of rate.PRESETS) {
    assert.ok(preset >= rate.MIN_RATE && preset <= rate.MAX_RATE);
  }
});

test('remaining time accounts for speed and hides unknown or live durations', () => {
  assert.equal(rate.formatRemaining(2700, 1.5), '30:00 left');
  assert.equal(rate.formatRemaining(3601, 0.5), '2:00:02 left');
  assert.equal(rate.formatRemaining(0.1, 2), '0:01 left');
  assert.equal(rate.formatRemaining(null, 1), '');
  assert.equal(rate.remainingSeconds({ duration: Infinity, currentTime: 3 }), null);
  assert.equal(rate.remainingSeconds({ duration: NaN, currentTime: 0 }), null);
});
