'use strict';

(async () => {
  const rate = globalThis.SpeedKeysRate;
  const settingsApi = globalThis.SpeedKeysSettings;

  const ACTION_LABELS = {
    intro: 'Skip intro',
    recap: 'Skip recap',
    credits: 'Skip credits',
    next: 'Next episode',
    stillWatching: 'Dismiss "still watching"',
  };

  const BINGE_INPUTS = [
    ['bingeIntro', 'skipIntro', 'intro'],
    ['bingeRecap', 'skipRecap', 'recap'],
    ['bingeCredits', 'skipCredits', 'credits'],
    ['bingeNext', 'nextEpisode', 'next'],
    ['bingeStill', 'dismissStillWatching', 'stillWatching'],
  ];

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
    skipAction: document.getElementById('skip-action'),
    netflixPanel: document.getElementById('netflix-panel'),
    household: document.getElementById('household'),
    bingePanel: document.getElementById('binge-panel'),
    hint: document.getElementById('hint'),
    status: document.getElementById('status'),
    version: document.getElementById('version'),
    reload: document.getElementById('reload'),
  };

  for (const [key, , kind] of BINGE_INPUTS) {
    elements[key] = document.getElementById(
      `binge-${{ intro: 'intro', recap: 'recap', credits: 'credits', next: 'next', stillWatching: 'still' }[kind]}`,
    );
  }

  let tabId = null;
  let state = null;
  let statusTimer = 0;
  let refreshTimer = 0;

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

  function renderSkippable() {
    const skippable = state?.skippable ?? null;
    const kind = skippable?.kind ?? '';
    elements.skipAction.textContent = kind ? ACTION_LABELS[kind] ?? skippable.label : 'Nothing to skip';
    elements.skipAction.disabled = !kind;
    elements.skipAction.dataset.kind = kind;
  }

  function renderBinge() {
    const supported = Array.isArray(state?.binge) ? state.binge : [];
    elements.bingePanel.hidden = supported.length === 0;
    if (!supported.length) return;

    for (const [key, setting, kind] of BINGE_INPUTS) {
      const input = elements[key];
      if (!input) continue;
      input.checked = state.settings?.binge?.[setting] === true;
      input.disabled = !supported.includes(kind);
      input.closest('.toggle').hidden = !supported.includes(kind);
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

    const isNetflix = state.site.id === 'netflix';
    elements.netflixPanel.hidden = !isNetflix;
    elements.household.checked = state.settings?.householdBypass === true;

    renderBinge();
    renderSkippable();

    if (!enabled) {
      elements.hint.textContent = `BingeKit is off. Re-enable to apply ${rate.formatRate(current)}.`;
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

  elements.skipAction.addEventListener('click', async () => {
    if (!state) return;

    const kind = elements.skipAction.dataset.kind || '';
    elements.skipAction.disabled = true;
    try {
      const response = await send({ type: 'speedkeys:skip', kind });
      if (response?.ok && response.skipped) {
        setStatus(ACTION_LABELS[response.kind] ?? ACTION_LABELS[kind] ?? 'Skipped');
        await refresh();
      } else {
        setStatus('Nothing to skip');
        renderSkippable();
      }
    } catch {
      setStatus('Reload the video tab to reconnect.');
      renderSkippable();
    }
  });

  async function patchSettings(patch) {
    if (!state) return null;

    state.settings = settingsApi.mergeSettings(state.settings, patch);
    render();

    try {
      const response = await send({ type: 'speedkeys:set-settings', patch });
      if (response?.settings) {
        state.settings = response.settings;
        state.enabled = settingsApi.isSiteEnabled(response.settings, state.site.id);
      }
      render();
      return response;
    } catch {
      setStatus('Reload the video tab to reconnect.');
      await refresh();
      return null;
    }
  }

  elements.siteEnabled.addEventListener('change', async () => {
    if (!state) return;

    const enabled = elements.siteEnabled.checked;
    // Update the local view first: patchSettings renders immediately, and a
    // stale state would flip the checkbox back under the pointer.
    state.enabled = enabled;
    await patchSettings({ perSite: { [state.site.id]: enabled } });
    render();
    setStatus(enabled ? 'Enabled on this site.' : 'Disabled on this site.');
  });

  elements.household.addEventListener('change', async () => {
    const value = elements.household.checked;
    await patchSettings({ householdBypass: value });
    setStatus(value ? 'Household check bypass on.' : 'Household check bypass off.');
  });

  for (const [key, setting] of BINGE_INPUTS) {
    elements[key]?.addEventListener('change', async () => {
      await patchSettings({ binge: { [setting]: elements[key].checked } });
    });
  }

  async function refresh() {
    if (!tabId) return;
    try {
      const response = await send({ type: 'speedkeys:get-state' });
      if (response?.ok) {
        state = response;
        render();
      }
    } catch {
      // The tab may be navigating; the next poll retries.
    }
  }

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

    refreshTimer = setInterval(refresh, 1000);
    window.addEventListener('unload', () => clearInterval(refreshTimer));
  } catch {
    showState('unsupported');
  }
})();
