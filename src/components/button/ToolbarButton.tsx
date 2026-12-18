import { Button, type ButtonProps } from 'antd';
import { useIsMobile } from '@/hooks/useIsMobile';

interface ToolbarButtonProps extends Omit<ButtonProps, 'children'> {
  readonly label: string;
}

// Page toolbar button: icon + label on desktop, icon only on phones so it fits next to the
// search box. The label stays as aria-label for screen readers.
export function ToolbarButton({ label, ...buttonProps }: ToolbarButtonProps) {
  const isMobile = useIsMobile();

  return (
    <Button aria-label={label} {...buttonProps}>
      {isMobile ? null : label}
    </Button>
  );
}
