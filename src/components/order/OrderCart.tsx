import type { CompositionEvent, InputEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Empty, Input, InputNumber, Typography } from 'antd';
import type { OrderEditorState } from '@/hooks/useOrderEditor';
import { DIGIT_INPUT_PROPS, keepDigits, refreshInput } from '@/utils/digitInput';
import { formatPrice } from '@/utils/formatPrice';
import { DeleteIconButton } from '@/components/button/ActionIconButtons';
import { TablePicker } from './TablePicker';

// Quantity range of one line (items[].quantity in POST /invoice/create, PUT /invoice/edit)
const ORDER_MIN_QUANTITY = 1;
const ORDER_MAX_QUANTITY = 100;

// Drop letters left by the IME before antd reads the box
function cleanComposedQuantity(event: CompositionEvent<HTMLInputElement>) {
  event.currentTarget.value = keepDigits(event.currentTarget.value);
}

// Block text sent without a key press (late IME text, screen keyboards)
function blockNonDigitText(event: InputEvent<HTMLInputElement>) {
  if (/\D/.test(event.data)) event.preventDefault();
}

// Keep only the digits of a typed or pasted value (empty box = NaN, not 0)
function parseQuantity(text?: string): number {
  const digits = keepDigits(text);

  return digits ? Number(digits) : Number.NaN;
}

interface Props {
  readonly editor: OrderEditorState;
  readonly alignWithHeader?: boolean;
}

// Order panel: table picker and cart lines (quantity stepper + note); the total is OrderTotal
export function OrderCart({ editor, alignWithHeader = false }: Props) {
  const { t } = useTranslation();
  const {
    tableOptions,
    cart,
    tableId,
    loading,
    itemErrors,
    setTableId,
    handleQuantityChange,
    handleQuantityOverMax,
    handleNoteChange,
    handleRemoveItem,
  } = editor;

  return (
    // Phones: the whole panel scrolls. md+: only the cart lines scroll, a border splits it from the menu
    <div className="flex min-h-0 flex-1 flex-col gap-2 border-gray-200 max-md:overflow-y-auto md:border-l md:pl-4">
      <div
        className={`flex shrink-0 items-center justify-between ${alignWithHeader ? 'md:min-h-6' : ''}`}
      >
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
                {/* One row: name + unit price, quantity stepper, line total, delete (tablets: name on its own row) */}
                <div className="flex items-center gap-2 md:max-lg:flex-wrap md:max-lg:justify-between">
                  <div className="flex min-w-0 flex-1 flex-col leading-tight md:max-lg:basis-full">
                    <Typography.Text strong className="md:truncate">
                      {line.drinkName} ({line.size})
                    </Typography.Text>
                    <Typography.Text type="secondary" className="text-xs whitespace-nowrap">
                      {formatPrice(line.unitPrice)}
                    </Typography.Text>
                  </div>
                  {/* antd spinner mode: built-in − / + buttons around the number */}
                  <InputNumber
                    mode="spinner"
                    size="small"
                    min={ORDER_MIN_QUANTITY}
                    max={ORDER_MAX_QUANTITY}
                    precision={0}
                    value={line.quantity}
                    parser={parseQuantity}
                    {...DIGIT_INPUT_PROPS}
                    // Over the max: warn, then antd puts the max back when the box is left
                    onInputCapture={({ currentTarget }) => {
                      if (!(parseQuantity(currentTarget.value) > ORDER_MAX_QUANTITY)) return;
                      handleQuantityOverMax();
                      refreshInput(currentTarget);
                    }}
                    onBeforeInput={blockNonDigitText}
                    onCompositionEnd={cleanComposedQuantity}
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
