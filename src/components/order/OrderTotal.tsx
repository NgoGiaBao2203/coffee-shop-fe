import { useTranslation } from 'react-i18next';
import { Typography } from 'antd';
import { formatPrice } from '@/utils/formatPrice';

interface Props {
  readonly totalAmount: number;
  readonly inline?: boolean;
}

// Order total shown next to the submit buttons (above them on phones)
export function OrderTotal({ totalAmount, inline = false }: Props) {
  const { t } = useTranslation();

  return (
    // Aligned right and as wide as its content, so a bigger amount widens the box (full width on phones)
    <div
      className={`flex w-full items-center justify-between gap-3 self-end rounded-lg bg-emerald-50 py-3 sm:w-auto ${
        inline ? 'px-1 sm:self-stretch sm:px-3 sm:py-0' : 'px-1'
      }`}
    >
      <Typography.Text strong className="font-bold!">
        {t('order.total')}:
      </Typography.Text>
      <Typography.Text strong className="whitespace-nowrap text-lg font-bold! text-emerald-700!">
        {formatPrice(totalAmount)}
      </Typography.Text>
    </div>
  );
}
