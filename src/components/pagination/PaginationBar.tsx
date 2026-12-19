import { ConfigProvider, Pagination, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { useIsMobile } from '@/hooks/useIsMobile';

interface Props {
  readonly current?: number;
  readonly pageSize: number;
  readonly total?: number;
  readonly onChange: (page: number, pageSize: number) => void;
}

const PAGE_SIZE_OPTIONS = [10, 15, 20];

// Small gap between page numbers, so they fit on one row on a phone
const PAGINATION_THEME = { components: { Pagination: { marginXXS: 1 } } };

// Page numbers + page size select, shared by every list page.
export function PaginationBar({ current, pageSize, total, onChange }: Props) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();

  return (
    <div className="flex flex-col md:flex-row items-center gap-2 mt-1 w-full">
      <span className="hidden md:block md:flex-1" />
      <ConfigProvider theme={PAGINATION_THEME}>
        <Pagination
          // antd hides the numbers next to "..." under 992px. Show them again (... 9 10 11 ...)
          className="[&_.ant-pagination-item]:inline-block!"
          current={current}
          pageSize={pageSize}
          total={total}
          size={isMobile ? 'small' : undefined}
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
