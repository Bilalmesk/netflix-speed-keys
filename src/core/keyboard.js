'use strict';

function createKeyboardModule() {
  const TEXT_INPUT_TYPES = new Set([
    'text',
    'search',
    'email',
    'password',
    'url',
    'tel',
    'number',
    'date',
    'datetime-local',
    'month',
    'week',
    'time',
  ]);

  function mapKeyEvent(event) {
    const source = event || {};
    if (source.ctrlKey || source.metaKey || source.altKey) return null;

    const key = source.key;
    const code = source.code;

    const isPlus =
      key === '+' || key === '=' || key === 'Add' || code === 'Equal' || code === 'NumpadAdd';
    if (isPlus) return 'plus';

    const isMinus =
      key === '-' ||
      key === '_' ||
      key === 'Subtract' ||
      code === 'Minus' ||
      code === 'NumpadSubtract';
    if (isMinus) return 'minus';

    const isReset = (key === '0' || code === 'Numpad0') && !source.shiftKey;
    if (isReset) return 'reset';

    const lowerKey = typeof key === 'string' ? key.toLowerCase() : '';
    if (lowerKey === 's' || code === 'KeyS') return 'skip';
    if (lowerKey === 'j' || code === 'KeyJ') return 'seekBack';
    if (lowerKey === 'l' || code === 'KeyL') return 'seekFwd';

    return null;
  }

  function shouldIgnoreTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    if (target.isContentEditable) return true;

    const editable = target.closest?.('input, textarea, select, [contenteditable]');
    if (!editable) return false;

    if (editable.tagName === 'INPUT') {
      const type = String(editable.type || 'text').toLowerCase();
      if (!TEXT_INPUT_TYPES.has(type)) return false;
    }

    if (editable.hidden || editable.getAttribute?.('aria-hidden') === 'true') return false;

    const style = globalThis.getComputedStyle?.(editable);
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;

    const rect = editable.getBoundingClientRect?.();
    return Boolean(rect && (rect.width > 0 || rect.height > 0));
  }

  return { mapKeyEvent, shouldIgnoreTarget };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createKeyboardModule };
}
