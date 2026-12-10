'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createKeyboardModule } = require('../src/core/keyboard.js');

const keyboard = createKeyboardModule();

test('maps the top-row plus and equal keys', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '+', code: 'Equal' }), 'plus');
  assert.equal(keyboard.mapKeyEvent({ key: '=', code: 'Equal' }), 'plus');
});

test('maps numpad plus and minus', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '+', code: 'NumpadAdd' }), 'plus');
  assert.equal(keyboard.mapKeyEvent({ key: '-', code: 'NumpadSubtract' }), 'minus');
});

test('maps minus and underscore', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '-', code: 'Minus' }), 'minus');
  assert.equal(keyboard.mapKeyEvent({ key: '_', code: 'Minus' }), 'minus');
});

test('maps zero and numpad zero to reset', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '0', code: 'Digit0' }), 'reset');
  assert.equal(keyboard.mapKeyEvent({ key: '0', code: 'Numpad0' }), 'reset');
});

test('ignores reset when shift is held', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '0', code: 'Digit0', shiftKey: true }), null);
});

test('ignores modified keys and unrelated keys', () => {
  assert.equal(keyboard.mapKeyEvent({ key: '+', code: 'Equal', ctrlKey: true }), null);
  assert.equal(keyboard.mapKeyEvent({ key: '-', code: 'Minus', metaKey: true }), null);
  assert.equal(keyboard.mapKeyEvent({ key: '0', code: 'Digit0', altKey: true }), null);
  assert.equal(keyboard.mapKeyEvent({ key: 'a', code: 'KeyA' }), null);
});

test('S, J, L map to binge and seek actions', () => {
  const keyboard = createKeyboardModule();
  assert.equal(keyboard.mapKeyEvent({ key: 's', code: 'KeyS' }), 'skip');
  assert.equal(keyboard.mapKeyEvent({ key: 'S', code: 'KeyS', shiftKey: true }), 'skip');
  assert.equal(keyboard.mapKeyEvent({ key: 'j', code: 'KeyJ' }), 'seekBack');
  assert.equal(keyboard.mapKeyEvent({ key: 'L', code: 'KeyL' }), 'seekFwd');
  assert.equal(keyboard.mapKeyEvent({ key: 's', code: 'KeyS', ctrlKey: true }), null);
});
