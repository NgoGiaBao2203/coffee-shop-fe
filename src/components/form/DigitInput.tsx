import { useLayoutEffect, useRef, useState, type ChangeEvent, type CompositionEvent } from 'react';
import { Input, type InputProps, type InputRef } from 'antd';
import { DIGIT_INPUT_PROPS, keepDigits } from '@/utils/digitInput';

interface DigitInputProps extends Omit<InputProps, 'value' | 'onChange' | 'type'> {
  /** Text to show; may hold separators, e.g. "35.000" */
  readonly value?: string;
  /** Receives digits only */
  readonly onChange?: (digits: string) => void;
}

// Caret index that keeps `digitsAfter` digits on its right
function getCaretIndex(text: string, digitsAfter: number): number {
  let index = text.length;

  for (let count = 0; index > 0 && count < digitsAfter; index -= 1) {
    if (keepDigits(text[index - 1])) count += 1;
  }
  while (index > 0 && !keepDigits(text[index - 1])) index -= 1;

  return index;
}

// Text box for digits only (phone, price, table number); use inside Form.Item
export function DigitInput({ value = '', onChange, ...inputProps }: DigitInputProps) {
  const inputRef = useRef<InputRef>(null);
  const isComposingRef = useRef(false);
  // Raw text while an IME is typing; changing it then makes the IME repeat digits
  const [composingText, setComposingText] = useState<string | null>(null);
  // New object on every edit, so the caret is restored even when the value stays the same
  const [caret, setCaret] = useState<{ digitsAfter: number } | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current?.input;
    if (!caret || !input || document.activeElement !== input) return;

    const index = getCaretIndex(input.value, caret.digitsAfter);
    input.setSelectionRange(index, index);
  }, [caret]);

  const commitText = (input: HTMLInputElement) => {
    const caretIndex = input.selectionStart ?? input.value.length;

    setComposingText(null);
    setCaret({ digitsAfter: keepDigits(input.value.slice(caretIndex)).length });
    onChange?.(keepDigits(input.value));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isComposingRef.current) setComposingText(event.target.value);
    else commitText(event.target);
  };

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    commitText(event.currentTarget);
  };

  return (
    <Input
      {...inputProps}
      {...DIGIT_INPUT_PROPS}
      ref={inputRef}
      type="text"
      value={composingText ?? value}
      onChange={handleChange}
      onCompositionStart={() => {
        isComposingRef.current = true;
      }}
      onCompositionEnd={handleCompositionEnd}
    />
  );
}
