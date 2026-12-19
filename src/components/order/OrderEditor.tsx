import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Segmented } from 'antd';
import { useIsMobile } from '@/hooks/useIsMobile';
import type { OrderEditorState } from '@/hooks/useOrderEditor';
import { DrinkMenu } from './DrinkMenu';
import { OrderCart } from './OrderCart';

interface Props {
  readonly editor: OrderEditorState;
}

type OrderView = 'menu' | 'cart';

// Order form: menu + order panel (table and cart).
// md+ shows both side by side. Phones show one at a time with tabs, so each list has full height.
export function OrderEditor({ editor }: Props) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  // An order that already has drinks (edit invoice) opens on the cart
  const [view, setView] = useState<OrderView>(() => (editor.cart.length > 0 ? 'cart' : 'menu'));

  const cupCount = editor.cart.reduce((sum, line) => sum + line.quantity, 0);

  // The other tab is only hidden, so its search and filters are kept
  const getPanelClass = (panel: OrderView) => (isMobile && view !== panel ? 'hidden' : 'contents');

  return (
    <div className="flex min-h-[300px] flex-1 flex-col gap-3 md:grid md:min-h-[360px] md:grid-cols-2 md:grid-rows-[minmax(0,1fr)] md:gap-4">
      {isMobile && (
        <Segmented<OrderView>
          block
          size="large"
          className="shrink-0"
          value={view}
          onChange={setView}
          options={[
            { value: 'menu', label: t('order.menu') },
            { value: 'cart', label: t('order.cartTab', { count: cupCount }) },
          ]}
        />
      )}
      <div className={getPanelClass('menu')}>
        <DrinkMenu editor={editor} />
      </div>
      <div className={getPanelClass('cart')}>
        <OrderCart editor={editor} />
      </div>
    </div>
  );
}
