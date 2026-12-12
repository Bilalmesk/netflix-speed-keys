// Generated from src/core/rate.js by build.js. Do not edit directly.
'use strict';

function createRateModule() {
  const DEFAULT_RATE = 1;
  const MIN_RATE = 0.25;
  const MAX_RATE = 4;
  const PRESETS = Object.freeze([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function clampRate(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return DEFAULT_RATE;
    return round2(Math.min(MAX_RATE, Math.max(MIN_RATE, numeric)));
  }

  function formatRate(value) {
    return `${Number(clampRate(value).toFixed(2))}×`;
  }

  function remainingSeconds(video) {
    if (!Number.isFinite(video?.duration) || video.duration <= 0) return null;
    if (!Number.isFinite(video.currentTime)) return null;
    return Math.max(0, video.duration - Math.max(0, video.currentTime));
  }

  function formatRemaining(seconds, speed) {
    if (!Number.isFinite(seconds) || seconds < 0) return '';
    const total = Math.ceil(seconds / clampRate(speed));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    const pad = (value) => String(value).padStart(2, '0');
    const clock = hours ? `${hours}:${pad(minutes)}` : String(minutes);
    return `${clock}:${pad(total % 60)} left`;
  }

  function parseRate(raw) {
    if (raw === null || raw === undefined || raw === '') return null;

    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;

    return clampRate(numeric);
  }

  function snapRate(value, step) {
    const safeStep = Number(step) > 0 ? Number(step) : 0.25;
    const clamped = clampRate(value);
    if (clamped <= MIN_RATE) return MIN_RATE;

    const snapped = Math.round(clamped / safeStep) * safeStep;
    return clampRate(snapped);
  }

  function stepRate(current, direction, step) {
    const safeStep = Number(step) > 0 ? Number(step) : 0.25;
    return clampRate(clampRate(current) + (direction >= 0 ? safeStep : -safeStep));
  }

  return {
    DEFAULT_RATE,
    MIN_RATE,
    MAX_RATE,
    PRESETS,
    clampRate,
    formatRate,
    remainingSeconds,
    formatRemaining,
    parseRate,
    snapRate,
    stepRate,
  };
}


globalThis.SpeedKeysRate = createRateModule();
