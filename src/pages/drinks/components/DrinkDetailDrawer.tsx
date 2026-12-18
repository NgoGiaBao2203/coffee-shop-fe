import { Button, Drawer, Empty, Spin, Tag, Typography } from 'antd';
import { ButtonTooltip } from '@/components/button/ButtonTooltip';
import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { resolveImageUrl } from '@/utils/image';
import { formatPrice } from '@/utils/formatPrice';
import { DRINK_SIZES, isDrinkActive } from '../constants';
import type { DrinkItem, DrinkVariantItem } from '../types';
import { CloseButton } from '@/components/button/CloseButton';
import { DeleteIconButton, EditIconButton } from '@/components/button/ActionIconButtons';

interface DrinkDetailDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly selected: DrinkItem | null;
  readonly detailLoading: boolean;
  readonly isStaff: boolean;
  // Branch of the drink, only passed for OWNER (who sees every branch)
  readonly shopName?: string;
  readonly onAdd?: () => void;
  readonly onEdit?: (record: DrinkVariantItem) => void;
  readonly onDelete?: (record: DrinkVariantItem) => void;
}

// Get display order for drink sizes
function getSizeOrder(size: string): number {
  const index = DRINK_SIZES.indexOf(size as (typeof DRINK_SIZES)[number]);

  return index === -1 ? DRINK_SIZES.length : index;
}

export function DrinkDetailDrawer({
  open,
  onClose,
  selected,
  detailLoading,
  isStaff,
  shopName,
  onAdd,
  onEdit,
  onDelete,
}: DrinkDetailDrawerProps) {
  const { t } = useTranslation();

  // Fallback image when drink image is unavailable
  const fallbackImage = 'https://placehold.co/600x600?text=No+Image';

  // Sort drink variants by configured size order
  const variants = [...(selected?.variants ?? [])].sort(
    (first, second) => getSizeOrder(first.size) - getSizeOrder(second.size),
  );

  // Get existing sizes to prevent duplicate variants
  const existingSizes = new Set(variants.map((variant) => variant.size.trim().toUpperCase()));

  // Check whether another size can still be added
  const hasAvailableSize = DRINK_SIZES.some((size) => !existingSizes.has(size));

  // Check current drink selling status
  const isActive = isDrinkActive(selected?.status);
  // Tooltips on disabled buttons (no reason while only loading)
  const inactiveReason = isActive ? undefined : t('drinkDetails.inactiveNotice');
  const addSizeDisabledReason =
    inactiveReason ?? (hasAvailableSize ? undefined : t('drinkDetails.allSizesAdded'));
  const isAddSizeDisabled = !isActive || detailLoading || !hasAvailableSize;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="min(520px, 100vw)"
      title={selected?.drinkName}
      footer={<CloseButton onClose={onClose} />}
    >
      {/* Show loading state while fetching drink detail */}
      <Spin spinning={detailLoading}>
        {selected && (
          <div className="flex flex-col gap-4">
            {/* Drink image: fixed 1:1 frame so the drawer layout does not change with the photo */}
            <img
              src={resolveImageUrl(selected.imageUrl) || fallbackImage}
              alt={selected.drinkName}
              className="block aspect-square w-full rounded-lg object-cover"
              onError={(event) => {
                const element = event.currentTarget;

                if (element.src !== fallbackImage) {
                  element.src = fallbackImage;
                }
              }}
            />

            {/* Drink name and variant count */}
            <div className="flex flex-wrap items-center gap-2">
              <Typography.Title level={4} className="mb-0!">
                {selected.drinkName}
              </Typography.Title>

              {variants.length > 0 && (
                <Tag color="green">
                  {t('drinkDetails.sizeCount', {
                    count: variants.length,
                  })}
                </Tag>
              )}
            </div>

            {/* Branch (OWNER only) and category on one row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {shopName && (
                <div className="flex items-center gap-1">
                  <Typography.Text strong className="text-sm">
                    {t('drinks.shopName')}:
                  </Typography.Text>
                  <Tag color="gold" className="mr-0!">
                    {shopName}
                  </Tag>
                </div>
              )}

              <div className="flex items-center gap-1">
                <Typography.Text strong className="text-sm">
                  {t('drinks.category')}:
                </Typography.Text>
                <Tag color="blue" className="mr-0!">
                  {selected.categoryName || t('drinks.noCategory')}
                </Tag>
              </div>
            </div>

            {/* Drink size and price management */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <Typography.Text strong>{t('drinkDetails.sizesAndPrices')}</Typography.Text>

                {/* Add new size for OWNER and MANAGER */}
                {!isStaff && onAdd && (
                  <ButtonTooltip title={addSizeDisabledReason} disabled={isAddSizeDisabled}>
                    <Button
                      type="primary"
                      size="small"
                      icon={<PlusOutlined />}
                      disabled={isAddSizeDisabled}
                      onClick={onAdd}
                    >
                      {t('drinkDetails.addSize')}
                    </Button>
                  </ButtonTooltip>
                )}
              </div>

              {!isStaff && !isActive && (
                <Typography.Paragraph type="secondary">
                  {t('drinkDetails.inactiveNotice')}
                </Typography.Paragraph>
              )}

              {/* Show empty state when no variants exist */}
              {variants.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('drinkDetails.empty')} />
              ) : (
                // Drink variant list
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  {variants.map((variant) => (
                    <div
                      key={variant.drinkDetailId}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 px-3 py-3 last:border-b-0"
                    >
                      {/* Variant size and price */}
                      <div className="flex min-w-0 items-center gap-4">
                        <Tag className="m-0! min-w-10 text-center">{variant.size}</Tag>

                        <Typography.Text strong>{formatPrice(variant.price)}</Typography.Text>
                      </div>

                      {/* Edit and delete actions for OWNER and MANAGER */}
                      {!isStaff && (onEdit || onDelete) && (
                        <div className="flex items-center gap-1">
                          {onEdit && (
                            <EditIconButton
                              disabled={!isActive || detailLoading}
                              disabledReason={inactiveReason}
                              onClick={() => onEdit(variant)}
                            />
                          )}

                          {onDelete && (
                            <DeleteIconButton
                              disabled={detailLoading}
                              onClick={() => onDelete(variant)}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Drink status */}
            <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-3">
              <div>
                <div className="text-sm text-gray-500">{t('drinks.status')}</div>

                <Tag color={isActive ? 'green' : 'default'} className="mt-1 mr-0">
                  {selected.status ?? '—'}
                </Tag>
              </div>
            </div>
          </div>
        )}
      </Spin>
    </Drawer>
  );
}
