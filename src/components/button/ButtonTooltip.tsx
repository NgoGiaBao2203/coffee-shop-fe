import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Tooltip } from 'antd';
import { canHover } from '@/utils/device';

interface DisabledButtonTooltipProps {
  readonly title?: ReactNode;
  // Layout of the button (e.g. "w-full sm:w-auto"), kept when it is wrapped while disabled
  readonly className?: string;
  readonly children: ReactElement;
}

interface ButtonTooltipProps extends DisabledButtonTooltipProps {
  // Tooltip text: the reason when the button is disabled, else its name
  readonly disabled?: boolean;
}

// A disabled button gets no mouse events, so a span around it opens the tooltip.
// iPhones send no mouse event when you tap outside, so a touch outside closes it here.
function DisabledButtonTooltip({ title, className, children }: DisabledButtonTooltipProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;

    const closeOnTouchOutside = (event: TouchEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener('touchstart', closeOnTouchOutside, true);
    return () => document.removeEventListener('touchstart', closeOnTouchOutside, true);
  }, [open]);

  return (
    <Tooltip title={title} open={open} onOpenChange={setOpen}>
      <span
        ref={wrapperRef}
        className={`inline-flex cursor-not-allowed *:pointer-events-none ${className ?? ''}`}
      >
        {children}
      </span>
    </Tooltip>
  );
}

// Tooltip for a button that also works on phones: only one is open at a time.
// An enabled button shows its name only with a mouse (a tap runs it at once).
export function ButtonTooltip({ title, disabled, className, children }: ButtonTooltipProps) {
  if (disabled) {
    return (
      <DisabledButtonTooltip title={title} className={className}>
        {children}
      </DisabledButtonTooltip>
    );
  }
  return <Tooltip title={canHover() ? title : undefined}>{children}</Tooltip>;
}
