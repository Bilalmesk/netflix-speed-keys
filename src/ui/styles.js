'use strict';

function createStylesModule() {
  const DOCK_CSS = `
    *, *::before, *::after { box-sizing: border-box; }

    .sk-root {
      --sk-accent: #e50914;
      --sk-surface: rgba(14, 16, 21, 0.94);
      --sk-surface-raised: rgba(255, 255, 255, 0.055);
      --sk-line: rgba(255, 255, 255, 0.13);
      --sk-text: #ffffff;
      --sk-muted: rgba(255, 255, 255, 0.62);
      --sk-radius: 16px;
      color: var(--sk-text);
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 13px;
      line-height: 1.35;
      text-align: left;
      direction: ltr;
      -webkit-font-smoothing: antialiased;
    }

    .sk-pill,
    .sk-panel {
      background: var(--sk-surface);
      border: 1px solid var(--sk-line);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.46), 0 1px 0 rgba(255, 255, 255, 0.05) inset;
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);
    }

    .sk-pill {
      display: flex;
      align-items: center;
      gap: 4px;
      width: max-content;
      padding: 5px 9px 5px 22px;
      border-radius: 999px;
      position: relative;
    }

    .sk-pill::before {
      content: "";
      position: absolute;
      left: 9px;
      top: 50%;
      width: 7px;
      height: 7px;
      margin-top: -3.5px;
      border-radius: 50%;
      background: var(--sk-accent);
      box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.08);
    }

    .sk-grip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--sk-muted);
      cursor: grab;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
    }

    .sk-grip:hover { color: var(--sk-text); background: var(--sk-surface-raised); }
    .sk-grip:active { cursor: grabbing; }
    .sk-grip:focus-visible,
    .sk-pill-main:focus-visible,
    .sk-icon:focus-visible,
    .sk-preset:focus-visible,
    .sk-action:focus-visible,
    .sk-select:focus-visible,
    .sk-reset-settings:focus-visible,
    .sk-close-settings:focus-visible {
      outline: 2px solid var(--sk-accent);
      outline-offset: 2px;
    }

    .sk-grip svg { display: block; }

    .sk-pill-main {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      min-height: 26px;
      padding: 0 4px 0 2px;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    .sk-pill-rate {
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
    }



    .sk-chevron {
      color: var(--sk-muted);
      font-size: 10px;
      transition: transform 140ms ease;
    }

    .sk-root[data-collapsed="false"] .sk-chevron { transform: rotate(180deg); }

    .sk-panel {
      width: 292px;
      max-height: calc(100vh - 96px);
      max-height: calc(100dvh - 96px);
      margin-top: 8px;
      padding: 13px 14px 12px;
      border-radius: var(--sk-radius);
      overflow-y: auto;
    }

    .sk-panel[hidden],
    .sk-pill[hidden],
    .sk-settings[hidden] { display: none; }

    .sk-root[data-video="false"] :is(.sk-readout, .sk-slider, .sk-presets, .sk-actions, .sk-footer) {
      display: none;
    }

    .sk-header {
      display: flex;
      align-items: center;
      gap: 7px;
      min-height: 26px;
    }

    .sk-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .sk-site {
      margin-left: 6px;
      color: var(--sk-muted);
      font-size: 11px;
      font-weight: 500;
    }

    .sk-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--sk-muted);
      font: inherit;
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
    }

    .sk-icon:hover { color: var(--sk-text); background: var(--sk-surface-raised); }
    .sk-collapse { margin-left: auto; }

    .sk-readout {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 8px 0 2px;
    }

    .sk-rate {
      font-size: 34px;
      font-weight: 760;
      line-height: 1.05;
      letter-spacing: -0.035em;
      font-variant-numeric: tabular-nums;
    }

    .sk-hint {
      color: var(--sk-muted);
      font-size: 11px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sk-slider {
      --sk-slider-track: 6px;
      --sk-slider-thumb: 18px;
      --sk-slider-progress: 33%;
      display: block;
      width: 100%;
      height: 30px;
      margin: 3px 0 1px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: transparent;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
    }

    .sk-slider::-webkit-slider-runnable-track {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: linear-gradient(
        to right,
        var(--sk-accent) 0,
        var(--sk-accent) var(--sk-slider-progress),
        rgba(255, 255, 255, 0.16) var(--sk-slider-progress),
        rgba(255, 255, 255, 0.16) 100%
      );
    }

    .sk-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: var(--sk-slider-thumb);
      height: var(--sk-slider-thumb);
      margin-top: calc((var(--sk-slider-track) - var(--sk-slider-thumb)) / 2);
      border: 2px solid var(--sk-accent);
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }

    .sk-slider::-moz-range-track {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
    }

    .sk-slider::-moz-range-progress {
      height: var(--sk-slider-track);
      border: 0;
      border-radius: 999px;
      background: var(--sk-accent);
    }

    .sk-slider::-moz-range-thumb {
      width: var(--sk-slider-thumb);
      height: var(--sk-slider-thumb);
      border: 2px solid var(--sk-accent);
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }

    .sk-slider:focus-visible {
      outline: 2px solid var(--sk-accent);
      outline-offset: 3px;
    }

    .sk-presets {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 5px;
      margin: 6px 0 8px;
    }

    .sk-preset {
      min-height: 27px;
      padding: 3px 0;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    }

    .sk-preset:hover { background: rgba(255, 255, 255, 0.11); }

    .sk-root[data-enabled="false"] .sk-pill-rate,
    .sk-root[data-enabled="false"] .sk-rate {
      color: var(--sk-muted);
    }

    .sk-root[data-enabled="false"] .sk-slider,
    .sk-root[data-enabled="false"] .sk-preset,
    .sk-root[data-enabled="false"] .sk-action {
      opacity: 0.48;
    }

    .sk-preset:disabled,
    .sk-action:disabled,
    .sk-slider:disabled {
      cursor: not-allowed;
    }

    .sk-preset[aria-pressed="true"] {
      border-color: var(--sk-accent);
      background: var(--sk-accent);
      color: var(--sk-on-accent, #ffffff);
    }

    .sk-actions {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .sk-action {
      min-width: 38px;
      height: 30px;
      padding: 0 9px;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .sk-action:hover { background: rgba(255, 255, 255, 0.11); }
    .sk-action--wide { flex: 1; font-size: 11px; font-weight: 600; }
    .sk-settings-toggle { margin-left: auto; }

    .sk-settings {
      display: grid;
      gap: 8px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--sk-line);
    }

    .sk-field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      color: var(--sk-muted);
      font-size: 11px;
    }

    .sk-field input[type="checkbox"] {
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: var(--sk-accent);
    }

    .sk-select {
      min-width: 76px;
      padding: 4px 6px;
      border: 1px solid var(--sk-line);
      border-radius: 6px;
      background: #1b1e25;
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
    }

    .sk-settings-actions {
      display: flex;
      gap: 6px;
      margin-top: 2px;
    }

    .sk-reset-settings,
    .sk-close-settings {
      flex: 1;
      min-height: 28px;
      padding: 0 8px;
      border: 1px solid var(--sk-line);
      border-radius: 7px;
      background: var(--sk-surface-raised);
      color: var(--sk-text);
      font: inherit;
      font-size: 11px;
      cursor: pointer;
    }

    .sk-reset-settings:hover,
    .sk-close-settings:hover { background: rgba(255, 255, 255, 0.11); }

    .sk-footer {
      margin-top: 8px;
      color: var(--sk-muted);
      font-size: 10px;
      text-align: center;
      letter-spacing: 0.01em;
    }

    .sk-live,
    .sk-live-action {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    .sk-group {
      margin-top: 2px;
      border-top: 1px solid var(--sk-line);
      padding-top: 8px;
    }

    .sk-group summary {
      min-height: 24px;
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--sk-text);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      list-style: none;
    }

    .sk-group summary::-webkit-details-marker {
      display: none;
    }

    .sk-group summary::before {
      content: '+';
      width: 12px;
      text-align: center;
      color: var(--sk-muted);
    }

    .sk-group[open] summary::before {
      content: '−';
    }

    .sk-group[open] summary {
      margin-bottom: 4px;
    }

    .sk-group-title {
      min-height: 24px;
      display: flex;
      align-items: center;
      color: var(--sk-text);
      font-size: 11px;
      font-weight: 600;
    }

    .sk-group .sk-field {
      margin-left: 18px;
    }

    .sk-group-note {
      margin: 6px 0 0 18px;
      color: var(--sk-muted);
      font-size: 10px;
      line-height: 1.45;
    }

    .sk-household {
      margin-top: 2px;
      padding-top: 8px;
      border-top: 1px solid var(--sk-line);
    }

    .sk-household .sk-field,
    .sk-household .sk-group-note {
      margin-left: 0;
    }

    .sk-root[data-flash="true"] .sk-pill,
    .sk-root[data-flash="true"] .sk-panel {
      border-color: var(--sk-accent);
    }

    @media (prefers-reduced-motion: no-preference) {
      .sk-pill,
      .sk-panel {
        transition: border-color 160ms ease, box-shadow 160ms ease;
      }

      .sk-panel {
        animation: sk-panel-in 160ms ease-out;
      }

      .sk-root[data-flash="true"] .sk-rate {
        animation: sk-rate-pop 220ms ease-out;
      }
    }

    @keyframes sk-panel-in {
      from { opacity: 0; transform: translateY(-4px) scale(0.992); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    @keyframes sk-rate-pop {
      0% { transform: scale(0.94); }
      60% { transform: scale(1.04); }
      100% { transform: scale(1); }
    }
  `;

  return { DOCK_CSS };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createStylesModule };
}
