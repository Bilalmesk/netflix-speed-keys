'use strict';

(async () => {
  const rate = globalThis.SpeedKeysRate;
  const settingsApi = globalThis.SpeedKeysSettings;

  const elements = {
    loading: document.getElementById('loading'),
    unsupported: document.getElementById('unsupported'),
    supported: document.getElementById('supported'),
    siteDot: document.getElementById('site-dot'),
    siteLabel: document.getElementById('site-label'),
    activeBadge: document.getElementById('active-badge'),
    rate: document.getElementById('rate'),
    presets: document.getElementById('presets'),
    minus: document.getElementById('minus'),
    reset: document.getElementById('reset'),
    plus: document.getElementById('plus'),
    siteEnabled: document.getElementById('site-enabled'),
    siteEnabledLabel: document.getElementById('site-enabled-label'),
    skipIntro: document.getElementById('skip-intro'),
    hint: document.getElementById('hint'),
    status: document.getElementById('status'),
    version: document.getElementById('version'),
    reload: document.getElementById('reload'),
  };

  let tabId = null;
  let state = null;
  let statusTimer = 0;

  document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;

  function showState(name) {
    for (const key of ['loading', 'unsupported', 'supported']) {
      elements[key].hidden = key !== name;
    }
  }

  function setStatus(text) {
    elements.status.textContent = text;
    clearTimeout(statusTimer);
    if (text) {
      statusTimer = setTimeout(() => {
        elements.status.textContent = '';
      }, 2200);
    }
  }

  function send(message) {
    return chrome.tabs.sendMessage(tabId, message);
  }

  function presetButtons() {
    return [...elements.presets.querySelectorAll('button')];
  }

  function renderPresets() {
    if (elements.presets.childElementCount > 0) return;

    for (const preset of rate.PRESETS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset';
      button.dataset.rate = String(preset);
      button.textContent = rate.formatRate(preset);
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => applyRate(preset));
      elements.presets.append(button);
    }
  }

  function render() {
    if (!state) return;

    document.documentElement.style.setProperty('--sk-accent', state.site.accent);
    document.documentElement.style.setProperty(
      '--sk-on-accent',
      state.site.onAccent || '#ffffff',
    );
    elements.siteDot.style.background = state.site.accent;
    elements.siteLabel.textContent = state.site.label;

    const active = Boolean(state.active);
    elements.activeBadge.textContent = active ? 'Player ready' : 'Open a video';
    elements.activeBadge.dataset.active = String(active);

    renderPresets();

    const current = state.rate ?? 1;
    elements.rate.textContent = state.enabled ? rate.formatRate(current) : 'Off';

    for (const button of presetButtons()) {
      const value = Number(button.dataset.rate);
      button.setAttribute('aria-pressed', String(Math.abs(value - current) < 0.001));
      button.disabled = !state.enabled;
    }

    const enabled = Boolean(state.enabled);
    elements.minus.disabled = !enabled;
    elements.reset.disabled = !enabled;
    elements.plus.disabled = !enabled;
    elements.siteEnabled.checked = enabled;
    elements.siteEnabledLabel.textContent = `Enable on ${state.site.label}`;

    if (!enabled) {
      elements.hint.textContent = `Speed Keys is off. Re-enable to apply ${rate.formatRate(current)}.`;
    } else if (!active) {
      elements.hint.textContent = 'Open a video to apply speed.';
    } else {
      elements.hint.textContent = 'Subtitles follow the video clock.';
    }
  }

  async function applyRate(value) {
    if (!state || !state.enabled) return;

    const next = rate.clampRate(value);
    state.rate = next;
    render();

    try {
      await send({ type: 'speedkeys:set-rate', rate: next });
      setStatus('');
    } catch {
      setStatus('Reload the video tab to reconnect.');
    }
  }

  elements.minus.addEventListener('click', () => {
    applyRate(rate.stepRate(state.rate ?? 1, -1, state.settings.step));
  });

  elements.plus.addEventListener('click', () => {
    applyRate(rate.stepRate(state.rate ?? 1, 1, state.settings.step));
  });

  elements.reset.addEventListener('click', () => applyRate(1));

  elements.skipIntro?.addEventListener('click', async () => {
    if (!state) return;

    elements.skipIntro.disabled = true;
    try {
      const response = await send({ type: 'speedkeys:skip' });
      if (response?.ok && response.skipped) {
        setStatus('Intro skipped');
      } else {
        setStatus('Nothing to skip');
      }
    } catch {
      setStatus('Reload the video tab to reconnect.');
    } finally {
      elements.skipIntro.disabled = false;
    }
  });

  elements.siteEnabled.addEventListener('change', async () => {
    if (!state) return;

    const enabled = elements.siteEnabled.checked;
    const patch = { perSite: { [state.site.id]: enabled } };
    state.settings = settingsApi.mergeSettings(state.settings, patch);
    state.enabled = enabled;
    render();

    try {
      const response = await send({ type: 'speedkeys:set-settings', patch });
      if (response?.settings) state.settings = response.settings;
      setStatus(enabled ? 'Enabled on this site.' : 'Disabled on this site.');
      render();
    } catch {
      state.enabled = !enabled;
      render();
      setStatus('Reload the video tab to reconnect.');
    }
  });

  function openOptions() {
    chrome.runtime.openOptionsPage();
    window.close();
  }

  document.getElementById('options').addEventListener('click', openOptions);
  document.getElementById('options-unsupported').addEventListener('click', openOptions);

  elements.reload.addEventListener('click', async () => {
    if (!tabId) return;
    await chrome.tabs.reload(tabId);
    window.close();
  });

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      showState('unsupported');
      return;
    }

    tabId = tab.id;
    elements.reload.hidden = false;

    const response = await chrome.tabs.sendMessage(tabId, { type: 'speedkeys:get-state' });
    if (!response?.ok) throw new Error('No state from content script');

    state = response;
    render();
    showState('supported');
  } catch {
    showState('unsupported');
  }
})();
