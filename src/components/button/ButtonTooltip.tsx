import type { ReactElement, ReactNode } from 'react';
import { Tooltip } from 'antd';
import { canHover } from '@/utils/device';

interface ButtonTooltipProps {
  // Tooltip text: the reason when the button is disabled, else its name
  readonly title?: ReactNode;
  readonly disabled?: boolean;
  // Layout of the button (e.g. "w-full sm:w-auto"), kept when it is wrapped while disabled
  readonly className?: string;
  readonly children: ReactElement;
}

// Tooltip for a button that also works on phones.
// A disabled button gets no mouse events there, so its tooltip never closed: a span takes the
// events instead. An enabled button shows its name only with a mouse (a tap runs it at once).
export function ButtonTooltip({ title, disabled, className, children }: ButtonTooltipProps) {
  if (disabled) {
    return (
      <Tooltip title={title}>
        <span className={`inline-flex cursor-not-allowed *:pointer-events-none ${className ?? ''}`}>
          {children}
        </span>
      </Tooltip>
    );
  }
  return <Tooltip title={canHover() ? title : undefined}>{children}</Tooltip>;
}
