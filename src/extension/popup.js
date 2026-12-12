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
    timeline: document.getElementById('timeline'),
    timeLeft: document.getElementById('time-left'),
    slider: document.getElementById('speed-slider'),
    presets: document.getElementById('presets'),
    minus: document.getElementById('minus'),
    reset: document.getElementById('reset'),
    plus: document.getElementById('plus'),
    siteEnabled: document.getElementById('site-enabled'),
    siteEnabledLabel: document.getElementById('site-enabled-label'),
    skipAction: document.getElementById('skip-action'),
    playerPanel: document.getElementById('player-panel'),
    netflixPanel: document.getElementById('netflix-panel'),
    householdDetails: document.querySelector('#netflix-panel details'),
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
  let rateRevision = 0;
  let confirmedRate = 1;
  let pendingRates = 0;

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

    const isNetflix = state.site.id === 'netflix';
    const householdOnly = isNetflix && state.watchPage === false;
    const focusInPlayer = elements.playerPanel.contains(document.activeElement);
    elements.netflixPanel.hidden = !isNetflix;
    elements.household.checked = state.settings?.householdBypass === true;
    if (householdOnly && !elements.playerPanel.hidden) {
      elements.householdDetails.open = true;
    }
    elements.playerPanel.hidden = householdOnly;
    elements.activeBadge.hidden = householdOnly;
    elements.hint.hidden = householdOnly || (active && state.enabled);
    elements.skipAction.hidden = !state.binge?.length && !state.skippable;
    if (householdOnly) {
      if (focusInPlayer) elements.household.focus();
      return;
    }

    renderPresets();

    const current = state.rate ?? 1;
    elements.rate.textContent = state.enabled ? rate.formatRate(current) : 'Off';

    for (const button of presetButtons()) {
      const value = Number(button.dataset.rate);
      button.setAttribute('aria-pressed', String(Math.abs(value - current) < 0.001));
      button.disabled = !state.enabled;
    }

    const enabled = Boolean(state.enabled);
    const timeLeft = rate.formatRemaining(state.remaining, current);
    elements.timeline.hidden = !enabled || !active || !timeLeft;
    elements.timeLeft.textContent = timeLeft;
    elements.slider.disabled = !enabled;
    elements.slider.value = String(current);
    elements.slider.setAttribute('aria-valuetext', rate.formatRate(current));
    const progress = (current - rate.MIN_RATE) / (rate.MAX_RATE - rate.MIN_RATE);
    elements.slider.style.setProperty('--progress', `${progress * 100}%`);
    elements.minus.disabled = !enabled || current <= rate.MIN_RATE;
    elements.reset.disabled = !enabled;
    elements.plus.disabled = !enabled || current >= rate.MAX_RATE;
    elements.siteEnabled.checked = enabled;
    elements.siteEnabledLabel.textContent = `Enable on ${state.site.label}`;

    renderBinge();
    renderSkippable();

    if (!enabled) {
      elements.hint.textContent = `StreamCue is off. Re-enable to apply ${rate.formatRate(current)}.`;
    } else if (!active) {
      elements.hint.textContent = 'Open a video to apply speed.';
    }
  }

  async function applyRate(value) {
    if (!state || !state.enabled) return;

    const next = rate.clampRate(value);
    const revision = ++rateRevision;
    pendingRates++;
    state.rate = next;
    render();

    try {
      const result = await send({ type: 'speedkeys:set-rate', rate: next });
      if (!result?.ok) throw new Error('Rate rejected');
      if (revision === rateRevision) {
        confirmedRate = result.rate;
        setStatus('');
      }
    } catch {
      if (revision === rateRevision) {
        state.rate = confirmedRate;
        render();
        setStatus('Speed change failed. Reload the video tab.');
      }
    } finally {
      pendingRates--;
    }
  }

  async function seek(seconds) {
    try {
      const result = await send({ type: 'speedkeys:seek', seconds });
      if (!result?.ok) setStatus('Unable to seek.');
    } catch {
      setStatus('Reload the video tab to reconnect.');
    }
  }

  document.getElementById('seek-back').addEventListener('click', () => seek(-10));
  document.getElementById('seek-forward').addEventListener('click', () => seek(10));

  elements.slider.addEventListener('input', () => applyRate(elements.slider.valueAsNumber));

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

    try {
      const response = await send({ type: 'speedkeys:set-settings', patch });
      if (!response?.ok || !response.settings) {
        render();
        setStatus('Could not save settings. Try again.');
        return false;
      }
      state.settings = response.settings;
      state.enabled = settingsApi.isSiteEnabled(response.settings, state.site.id);
      render();
      return true;
    } catch {
      render();
      setStatus('Reload the tab to reconnect.');
      return false;
    }
  }

  elements.siteEnabled.addEventListener('change', async () => {
    if (!state) return;

    const enabled = elements.siteEnabled.checked;
    if (await patchSettings({ perSite: { [state.site.id]: enabled } })) {
      setStatus(enabled ? 'Enabled on this site.' : 'Disabled on this site.');
    }
  });

  elements.household.addEventListener('change', async () => {
    const value = elements.household.checked;
    if (await patchSettings({ householdBypass: value })) {
      setStatus(value ? 'Household check bypass on.' : 'Household check bypass off.');
    }
  });

  for (const [key, setting] of BINGE_INPUTS) {
    elements[key]?.addEventListener('change', async () => {
      await patchSettings({ binge: { [setting]: elements[key].checked } });
    });
  }

  async function refresh() {
    if (!tabId || pendingRates || elements.slider.matches(':active')) return;
    const revision = rateRevision;
    try {
      const response = await send({ type: 'speedkeys:get-state' });
      if (response?.ok && revision === rateRevision) {
        confirmedRate = response.rate ?? 1;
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
    confirmedRate = response.rate ?? 1;
    render();
    showState('supported');

    refreshTimer = setInterval(refresh, 1000);
    window.addEventListener('unload', () => clearInterval(refreshTimer));
  } catch {
    showState('unsupported');
  }
})();
