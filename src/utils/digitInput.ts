import type { ClipboardEvent, CompositionEvent, KeyboardEvent } from 'react';

const NON_DIGITS = /\D/g;
const DIGIT_KEY_CODE = /^Digit(\d)$/;

export function keepDigits(value: string | number | null | undefined): string {
  return String(value ?? '').replaceAll(NON_DIGITS, '');
}

// Digits without leading zeros ("007" → "7", "0" stays "0")
export function cleanWholeNumber(value: string | number | null | undefined): string {
  return keepDigits(value).replace(/^0+(?=\d)/, '');
}

// Type digits at the caret; the input event lets React see the change
function insertDigits(input: HTMLInputElement, digits: string) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const keptLength = input.value.length - (end - start);
  const room = input.maxLength >= 0 ? Math.max(input.maxLength - keptLength, 0) : digits.length;

  input.setRangeText(digits.slice(0, room), start, end, 'end');
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
}

function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
  const { key, nativeEvent } = event;
  const isTextKey = key.length === 1 || key === 'Dead';
  const isShortcut = (event.ctrlKey || event.metaKey) && !event.altKey;

  // Keys taken by the IME come as "Process"; the composition handlers clean them
  if (nativeEvent.isComposing || !isTextKey || isShortcut || /^\d$/.test(key)) return;

  event.preventDefault();

  // The number row of the Vietnamese layout gives "ă", "â"...: use the digit on the key
  const digit = DIGIT_KEY_CODE.exec(nativeEvent.code)?.[1];
  if (digit && !event.shiftKey && !event.altKey) insertDigits(event.currentTarget, digit);
}

function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
  event.preventDefault();
  const digits = keepDigits(event.clipboardData.getData('text'));
  if (digits) insertDigits(event.currentTarget, digits);
}

// Leave the box and come back: ends the IME composition and lets antd fix the value
export function refreshInput(input: HTMLInputElement) {
  setTimeout(() => {
    if (document.activeElement !== input) return;
    input.blur();
    input.focus();
  });
}

// A letter from the IME can not be blocked, so end the composition to clean it
function handleCompositionUpdate(event: CompositionEvent<HTMLInputElement>) {
  if (/\D/.test(event.data)) refreshInput(event.currentTarget);
}

// Shared by every box that accepts digits only
export const DIGIT_INPUT_PROPS = {
  inputMode: 'numeric',
  onKeyDown: handleKeyDown,
  onPaste: handlePaste,
  onCompositionUpdate: handleCompositionUpdate,
} as const;
