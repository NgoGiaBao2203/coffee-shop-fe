import { ConfigProvider, Pagination, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { useElementWidth } from '@/hooks/useElementWidth';
import { useIsMobile } from '@/hooks/useIsMobile';

interface Props {
  readonly current?: number;
  readonly pageSize: number;
  readonly total?: number;
  readonly onChange: (page: number, pageSize: number) => void;
}

const PAGE_SIZE_OPTIONS = [10, 15, 20];

// Small antd pagination (phones only): 24px minimum per item, ~7px per digit + 12px padding.
// The gap between items is cut from antd's 4px to 1px so the full page list fits more often.
const PAGE_ITEM_MIN = 24;
const PAGE_ITEM_GAP = 1;
const PAGE_DIGIT_WIDTH = 7;
const PAGE_ITEM_PADDING = 12;
// marginXXS is the item spacing of the small size only, so desktop (default size) is unaffected
const PAGINATION_THEME = { components: { Pagination: { marginXXS: PAGE_ITEM_GAP } } };

function pageItemWidth(page: number): number {
  return Math.max(PAGE_ITEM_MIN, String(page).length * PAGE_DIGIT_WIDTH + PAGE_ITEM_PADDING);
}

/**
 * antd's full pagination shows 11 items when the current page is in the middle
 * (‹ 1 … 4 5 6 7 8 … last ›). On a narrow phone that overflows, so switch to showLessItems
 * (‹ 1 … 5 6 7 … last ›) only when the measured row is too narrow for the full list.
 */
function shouldShowLessPages(
  isMobile: boolean,
  rowWidth: number,
  currentPage: number | undefined,
  total: number | undefined,
  pageSize: number,
): boolean {
  const current = currentPage ?? 1;
  const totalPages = Math.ceil((total ?? 0) / pageSize);
  const isMidRange = current >= 5 && current <= totalPages - 4;
  if (!isMobile || !isMidRange || rowWidth === 0) return false;
  // prev, next, first page and the two "…" are minimum width; 5 middle pages + last page vary
  const fullWidth =
    5 * PAGE_ITEM_MIN +
    5 * pageItemWidth(current + 2) +
    pageItemWidth(totalPages) +
    11 * PAGE_ITEM_GAP;
  return fullWidth > rowWidth;
}

// Page numbers + page size select, shared by every list page
export function PaginationBar({ current, pageSize, total, onChange }: Props) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  // Row width, to decide how many page links fit
  const { ref, width } = useElementWidth<HTMLDivElement>();

  return (
    <div ref={ref} className="flex flex-col md:flex-row items-center gap-2 mt-1 w-full">
      <span className="hidden md:block md:flex-1" />
      <ConfigProvider theme={PAGINATION_THEME}>
        <Pagination
          current={current}
          pageSize={pageSize}
          total={total}
          size={isMobile ? 'small' : undefined}
          showLessItems={shouldShowLessPages(isMobile, width, current, total, pageSize)}
          showSizeChanger={false}
          onChange={(page) => onChange(page, pageSize)}
        />
      </ConfigProvider>
      <div className="w-full md:w-auto md:flex-1 flex justify-end">
        <Select
          value={pageSize}
          onChange={(newSize) => onChange(1, newSize)}
          options={PAGE_SIZE_OPTIONS.map((size) => ({
            value: size,
            label: `${size} / ${t('table.perPage')}`,
          }))}
          style={{ width: 120 }}
        />
      </div>
    </div>
  );
}
