import { useMemo } from 'react';
import { Divider } from 'antd';
import { AppModal } from '@/components/modal/AppModal';
import { SubmitButtons } from '@/components/button/SubmitButtons';
import { useTranslation } from 'react-i18next';
import { OrderEditor } from '@/components/order/OrderEditor';
import { OrderTotal } from '@/components/order/OrderTotal';
import { useOrderEditor } from '@/hooks/useOrderEditor';
import type { OrderInitialValues } from '@/types/order';
import type { InvoiceItem, EditInvoiceRequest } from '../types';

interface InvoiceEditModalProps {
  open: boolean;
  onClose: () => void;
  record: InvoiceItem | null;
  onSubmit: (values: EditInvoiceRequest) => Promise<void> | void;
  loading?: boolean;
}

interface BodyProps extends Omit<InvoiceEditModalProps, 'record'> {
  record: InvoiceItem;
}

// Mounted only while the modal is open, so the form starts from the selected invoice every time
function InvoiceEditModalBody({ open, onClose, record, onSubmit, loading = false }: BodyProps) {
  const { t } = useTranslation();

  const initialOrder = useMemo<OrderInitialValues | undefined>(
    () =>
      record.tableId
        ? {
            tableId: record.tableId,
            tableNumber: record.tableNumber,
            lines: (record.items ?? []).map((item) => ({
              drinkDetailId: item.drinkDetailId,
              drinkName: item.drinkName,
              size: item.size,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              note: item.note ?? undefined,
            })),
          }
        : undefined,
    [record],
  );

  const editor = useOrderEditor(open, record.shopId, initialOrder);

  const handleSubmit = async () => {
    const order = editor.buildOrderPayload();

    if (!order) return;

    try {
      await onSubmit({ invoiceId: record.invoiceId, ...order });
      onClose();
    } catch (error) {
      // ER008 is shown by the order editor, other codes by the interceptor
      editor.handleOrderError(error);
    }
  };

  return (
    <AppModal
      open={open}
      onCancel={onClose}
      title={t('invoices.editTitle')}
      width={1280}
      mask={{ closable: !loading }}
      // The modal follows the screen height: header and footer stay, the lists inside scroll
      classNames={{
        container: 'flex! max-h-[calc(100dvh-32px)] flex-col md:h-[calc(100dvh-32px)]',
        body: 'flex min-h-0 flex-1 flex-col overflow-y-auto',
      }}
      footer={
        // Total right above the submit buttons
        <div className="flex flex-col gap-2">
          <OrderTotal totalAmount={editor.totalAmount} />
          <div className="flex justify-end gap-2">
            <SubmitButtons
              onCancel={onClose}
              onSubmit={handleSubmit}
              loading={loading}
              disabled={!editor.canSubmit}
              disabledReason={editor.submitDisabledReason}
            />
          </div>
        </div>
      }
    >
      <div className="grid shrink-0 grid-cols-1 gap-x-4 gap-y-1 bg-gray-50 rounded-lg px-4 py-3 text-sm sm:grid-cols-3">
        <div>
          <span className="text-gray-500">{t('invoices.shopName')}: </span>
          <span className="font-medium">{record.shopName}</span>
        </div>
        <div>
          <span className="text-gray-500">{t('invoices.staffName')}: </span>
          <span className="font-medium">{record.staffName}</span>
        </div>
        <div>
          <span className="text-gray-500">{t('invoices.invoiceCode')}: </span>
          <span className="font-medium">{record.invoiceCode || '—'}</span>
        </div>
      </div>

      <Divider className="my-3!" />

      <OrderEditor editor={editor} />
    </AppModal>
  );
}

export function InvoiceEditModal({ record, ...props }: InvoiceEditModalProps) {
  if (!props.open || !record) return null;

  return <InvoiceEditModalBody key={record.invoiceId} record={record} {...props} />;
}
