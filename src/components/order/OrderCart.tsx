import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Empty, Input, InputNumber, Typography } from 'antd';
import type { OrderEditorState } from '@/hooks/useOrderEditor';
import { formatPrice } from '@/utils/formatPrice';
import { DeleteIconButton } from '@/components/button/ActionIconButtons';
import { TablePicker } from './TablePicker';

// Quantity range of one line (items[].quantity in POST /invoice/create, PUT /invoice/edit)
const ORDER_MIN_QUANTITY = 1;
const ORDER_MAX_QUANTITY = 100;
// The quantity has at most 3 digits ("100")
const QUANTITY_MAX_DIGITS = 3;
// Keys still allowed in the quantity box besides digits
const QUANTITY_EDIT_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Home',
  'End',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]);

// Block letters and symbols in the quantity box (copy / paste shortcuts still work)
function blockNonDigitKey(event: KeyboardEvent<HTMLInputElement>) {
  const isShortcut = event.ctrlKey || event.metaKey;

  if (!isShortcut && !/^\d$/.test(event.key) && !QUANTITY_EDIT_KEYS.has(event.key)) {
    event.preventDefault();
  }
}

// Keep only the first 3 digits of a typed or pasted value (empty box = NaN, not 0)
function parseQuantity(text?: string): number {
  const digits = (text ?? '').replaceAll(/\D/g, '').slice(0, QUANTITY_MAX_DIGITS);

  return digits ? Number(digits) : Number.NaN;
}

interface Props {
  readonly editor: OrderEditorState;
}

// Order panel: table picker and cart lines (quantity stepper + note); the total is OrderTotal
export function OrderCart({ editor }: Props) {
  const { t } = useTranslation();
  const {
    tableOptions,
    cart,
    tableId,
    loading,
    itemErrors,
    setTableId,
    handleQuantityChange,
    handleNoteChange,
    handleRemoveItem,
  } = editor;

  return (
    // Phones: the whole panel scrolls. md+: only the cart lines scroll, a border splits it from the menu
    <div className="flex min-h-0 flex-1 flex-col gap-2 border-gray-200 max-md:overflow-y-auto md:border-l md:pl-4">
      <div className="flex items-center justify-between">
        <Typography.Text strong className="max-md:hidden">
          {t('order.cart')}
        </Typography.Text>
        <Typography.Text type="secondary" className="text-xs">
          {t('order.tableAvailableCount', { count: tableOptions.length })}
        </Typography.Text>
      </div>
      <TablePicker options={tableOptions} value={tableId} loading={loading} onChange={setTableId} />

      <div className="flex flex-col gap-1.5 md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-1">
        {cart.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('order.cartEmpty')} />
        ) : (
          cart.map((line) => {
            const error = itemErrors[line.drinkDetailId];

            return (
              <div
                key={line.drinkDetailId}
                className="flex shrink-0 flex-col gap-1 rounded-md border border-gray-200 bg-white px-2 py-1.5"
              >
                {/* One row: name + unit price, quantity stepper, line total, delete */}
                <div className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 flex-col leading-tight">
                    <Typography.Text strong className="md:truncate">
                      {line.drinkName} ({line.size})
                    </Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                      {formatPrice(line.unitPrice)}
                    </Typography.Text>
                  </div>
                  {/* antd spinner mode: built-in − / + buttons around the number */}
                  <InputNumber
                    mode="spinner"
                    size="small"
                    min={ORDER_MIN_QUANTITY}
                    max={ORDER_MAX_QUANTITY}
                    maxLength={QUANTITY_MAX_DIGITS}
                    precision={0}
                    value={line.quantity}
                    formatter={(val) =>
                      `${val ?? ''}`.replace(/\D/g, '').slice(0, QUANTITY_MAX_DIGITS)
                    }
                    parser={parseQuantity}
                    onKeyDown={blockNonDigitKey}
                    status={error ? 'error' : undefined}
                    onChange={(value) =>
                      handleQuantityChange(line.drinkDetailId, value ?? ORDER_MIN_QUANTITY)
                    }
                    // `!` beats antd's spinner `width: auto`; min-w-0 lets the inner <input> shrink;
                    // smaller − / + padding; 80px still shows "100" in full
                    className="w-20! shrink-0 [&_.ant-input-number-action]:px-1! [&_input]:min-w-0 [&_input]:px-0! [&_input]:text-center"
                  />
                  <Typography.Text
                    strong
                    className="shrink-0 whitespace-nowrap text-right sm:min-w-24"
                  >
                    {formatPrice(line.unitPrice * line.quantity)}
                  </Typography.Text>
                  <DeleteIconButton
                    onClick={() => handleRemoveItem(line.drinkDetailId)}
                    className="shrink-0"
                  />
                </div>

                {error && (
                  <Typography.Text type="danger" className="text-xs">
                    {error}
                  </Typography.Text>
                )}
                <Input
                  size="small"
                  maxLength={255}
                  value={line.note}
                  placeholder={t('order.notePlaceholder')}
                  onChange={(event) => handleNoteChange(line.drinkDetailId, event.target.value)}
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
