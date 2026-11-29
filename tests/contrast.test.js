'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSitesModule } = require('../src/core/sites.js');

const sites = createSitesModule();

function channel(value) {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

test('active preset text meets WCAG AA on every site accent', () => {
  for (const site of Object.values(sites.SITES)) {
    const ratio = contrast(site.onAccent, site.accent);
    assert.ok(
      ratio >= 4.5,
      `${site.label} accent contrast is ${ratio.toFixed(2)}:1; expected at least 4.5:1`,
    );
  }
});
