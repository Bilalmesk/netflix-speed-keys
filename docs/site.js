'use strict';

(() => {
  const MIN_RATE = 0.25;
  const MAX_RATE = 4;
  const STEP = 0.25;

  const demo = document.getElementById('demo');
  if (!demo) return;

  const output = document.getElementById('demo-rate');
  const status = document.getElementById('demo-status');
  const slider = document.getElementById('demo-slider');
  const rail = demo.querySelector('.rail');
  const railPlayhead = demo.querySelector('.rail-playhead');
  const presetButtons = [...demo.querySelectorAll('[data-rate]')];
  const stepButtons = [...demo.querySelectorAll('[data-step]')];
  const resetButton = demo.querySelector('[data-reset]');

  let rate = 1.5;
  let statusTimer = 0;

  function clamp(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 1;
    return Math.round(Math.min(MAX_RATE, Math.max(MIN_RATE, numeric)) * 100) / 100;
  }

  function format(value) {
    return `${Number(value.toFixed(2))}×`;
  }

  function announce(value) {
    status.textContent = '';
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      status.textContent = `Playback speed ${Number(value.toFixed(2))} times`;
    }, 20);
  }

  function updateRail() {
    if (!rail || !railPlayhead) return;

    const progress = (rate - MIN_RATE) / (MAX_RATE - MIN_RATE);
    const width = rail.getBoundingClientRect().width;
    const playheadWidth = 9;
    const x = Math.max(0, Math.min(width - playheadWidth, progress * width - playheadWidth / 2));

    rail.style.setProperty('--rail-progress', String(progress));
    railPlayhead.style.setProperty('--rail-x', `${x}px`);
  }

  function render(announceChange) {
    output.textContent = format(rate);
    slider.value = String(rate);
    slider.setAttribute('aria-valuetext', `${Number(rate.toFixed(2))} times speed`);

    const progress = (rate - MIN_RATE) / (MAX_RATE - MIN_RATE);
    slider.style.setProperty('--slider-progress', `${(progress * 100).toFixed(2)}%`);

    for (const button of presetButtons) {
      const value = Number(button.dataset.rate);
      button.setAttribute('aria-pressed', String(Math.abs(value - rate) < 0.001));
      button.setAttribute('aria-label', `Set speed to ${format(value)}`);
    }

    updateRail();

    if (announceChange) announce(rate);
  }

  function setRate(value, announceChange = true) {
    const next = clamp(value);
    if (next === rate) {
      render(announceChange);
      return;
    }

    rate = next;
    render(announceChange);
  }

  slider.addEventListener('input', () => {
    setRate(Number(slider.value), false);
  });

  for (const button of presetButtons) {
    button.addEventListener('click', () => {
      setRate(Number(button.dataset.rate));
    });
  }

  for (const button of stepButtons) {
    button.addEventListener('click', () => {
      setRate(rate + Number(button.dataset.step) * STEP);
    });
  }

  resetButton.addEventListener('click', () => {
    setRate(1);
  });

  demo.addEventListener('keydown', (event) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;

    const key = event.key;
    const code = event.code;
    const isPlus =
      key === '+' || key === '=' || key === 'Add' || code === 'Equal' || code === 'NumpadAdd';
    const isMinus =
      key === '-' ||
      key === '_' ||
      key === 'Subtract' ||
      code === 'Minus' ||
      code === 'NumpadSubtract';
    const isReset = (key === '0' || code === 'Numpad0') && !event.shiftKey;

    if (!isPlus && !isMinus && !isReset) return;

    event.preventDefault();
    event.stopPropagation();

    if (isReset) {
      setRate(1);
      return;
    }

    setRate(rate + (isPlus ? STEP : -STEP));
  });

  if ('ResizeObserver' in window && rail) {
    new ResizeObserver(updateRail).observe(rail);
  } else {
    window.addEventListener('resize', updateRail, { passive: true });
  }

  render(false);
})();
