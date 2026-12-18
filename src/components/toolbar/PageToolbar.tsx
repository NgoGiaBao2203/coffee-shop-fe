import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import { useIsMobile } from '@/hooks/useIsMobile';

interface Props {
  // The page's SearchInput
  readonly search: ReactNode;
  // Filter dropdowns; pass nothing when the role has none, so no empty row is left on phones
  readonly filters?: ReactNode;
  // Page buttons such as CreateButton
  readonly actions?: ReactNode;
}

/**
 * Search + filters + buttons above a list page's table.
 * Desktop: one row (search, filters, buttons), each dropdown keeps its own width class.
 * Phone: search and the (icon-only) buttons share the first row, the dropdowns split the second
 * row evenly, and every control is antd "large" (40px) so heights match and are easy to tap.
 */
export function PageToolbar({ search, filters, actions }: Props) {
  const isMobile = useIsMobile();

  return (
    <ConfigProvider componentSize={isMobile ? 'large' : undefined}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="order-1 min-w-0 flex-1 md:min-w-48">{search}</div>
        {filters && (
          <div className="order-3 flex w-full gap-2 *:min-w-0 *:flex-1 md:order-2 md:w-auto md:*:flex-none">
            {filters}
          </div>
        )}
        {actions && <div className="order-2 flex shrink-0 gap-2 md:order-3">{actions}</div>}
      </div>
    </ConfigProvider>
  );
}
