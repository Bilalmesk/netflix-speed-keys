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
  const presetButtons = [...demo.querySelectorAll('[data-rate]')];
  const stepButtons = [...demo.querySelectorAll('[data-step]')];
  const resetButton = demo.querySelector('[data-reset]');

  let rate = 1.5;

  function clamp(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 1;
    return Math.round(Math.min(MAX_RATE, Math.max(MIN_RATE, numeric)) * 100) / 100;
  }

  function format(value) {
    return `${Number(value.toFixed(2))}×`;
  }

  function render() {
    output.textContent = format(rate);
    slider.value = String(rate);
    slider.setAttribute('aria-valuetext', `${Number(rate.toFixed(2))} times speed`);

    const seconds = Math.round(45 * 60 / rate);
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    status.textContent = `45 min at ${format(rate)} takes ${minutes} min${remainder ? ' ' + remainder + ' sec' : ''}.`;

    for (const button of presetButtons) {
      const value = Number(button.dataset.rate);
      button.setAttribute('aria-pressed', String(Math.abs(value - rate) < 0.001));
      button.setAttribute('aria-label', `Set speed to ${format(value)}`);
    }
  }

  function setRate(value) {
    rate = clamp(value);
    render();
  }

  slider.addEventListener('input', () => {
    setRate(Number(slider.value));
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

  const services = {
    netflix: ['#e50914', '#fff', 'Skip intros and recaps or start the next episode. Outside watch pages, the dock shows only the household setting.'],
    crunchyroll: ['#f47521', '#111318', 'Skip intros and credits or start the next episode automatically.'],
    primevideo: ['#00a8e1', '#111318', 'Open the full player to skip intros, recaps and credits or dismiss the still-watching prompt.'],
    youtube: ['#ff0000', '#111318', 'Adjust speed and wheel volume. YouTube handles its own seek shortcuts.'],
  };
  const service = document.querySelector('#service');
  const preview = document.querySelector('#preview');
  const modes = document.querySelectorAll('[data-mode]');
  let mode = 'dock';

  function showPreview() {
    const id = service.value;
    const [accent, foreground, features] = services[id];
    const toolbar = mode === 'popup';
    const filename = toolbar && id === 'youtube' ? 'popup' : `${mode}-${id}`;
    preview.src = `screenshots/${filename}.png`;
    preview.width = toolbar ? 356 : 324;
    preview.alt = service.selectedOptions[0].text + (toolbar ? ' toolbar popup' : ' in-player dock');
    document.querySelector('#features').textContent = features;
    document.querySelector('#caption').textContent = toolbar
      ? 'The toolbar popup is available in the browser extension.'
      : 'The dock appears in both the Tampermonkey script and the extension.';
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    document.querySelector('#sites').style.setProperty('--service', accent);
    document.querySelector('#sites').style.setProperty('--foreground', foreground);
  }

  service.addEventListener('change', showPreview);
  for (const button of modes) {
    button.addEventListener('click', () => {
      mode = button.dataset.mode;
      showPreview();
    });
  }
  showPreview();
  render();
})();
