import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchOutlined } from '@ant-design/icons';
import { Empty, Input, Spin } from 'antd';
import { OptionTagGroup } from './OptionTagGroup';

// Show the filter box once the grid gets long
const FILTER_MIN_OPTIONS = 12;

// Same amber as reserved tables on the Tables page. Once selected, the tile is green like the others.
// `.ant-tag` makes these rules stronger than the default tag colors
const RESERVED_TILE =
  '[&.ant-tag:not(.ant-tag-checkable-checked)]:border-amber-400! ' +
  '[&.ant-tag:not(.ant-tag-checkable-checked)]:bg-amber-50! ' +
  '[&.ant-tag:not(.ant-tag-checkable-checked)]:text-amber-700! ' +
  '[&.ant-tag:not(.ant-tag-checkable-checked):hover]:border-amber-500! ' +
  '[&.ant-tag:not(.ant-tag-checkable-checked):hover]:bg-amber-100! ' +
  '[&.ant-tag:not(.ant-tag-checkable-checked):hover]:text-amber-700!';

interface TablePickerOption {
  value: string;
  label: string;
  // Reserved tables are amber with a small note under the number
  isReserved: boolean;
}

interface Props {
  readonly options: TablePickerOption[];
  readonly value?: string;
  readonly loading?: boolean;
  readonly onChange: (tableId: string) => void;
}

// Grid of selectable table tiles (replaces a dropdown so the free and reserved tables are visible at a glance)
export function TablePicker({ options, value, loading, onChange }: Props) {
  const { t } = useTranslation();
  const [keyword, setKeyword] = useState('');

  const visibleOptions = useMemo(() => {
    const text = keyword.trim().toLowerCase();

    return options
      .filter((option) => option.label.toLowerCase().includes(text))
      .map(({ value: optionValue, label, isReserved }) => ({
        value: optionValue,
        className: isReserved ? RESERVED_TILE : undefined,
        label: isReserved ? (
          <span className="flex flex-col items-center">
            <span className="leading-4">{label}</span>
            <span className="text-[11px] leading-3 whitespace-nowrap">
              {t('tables.statusShortOptions.reserved')}
            </span>
          </span>
        ) : (
          label
        ),
      }));
  }, [options, keyword, t]);

  return (
    <div className="flex shrink-0 flex-col gap-1.5 rounded-lg bg-gray-50 p-2">
      {options.length > FILTER_MIN_OPTIONS && (
        <Input
          allowClear
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder={t('order.tableFilterPlaceholder')}
        />
      )}
      <Spin spinning={loading}>
        {visibleOptions.length === 0 && !loading ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('order.tableEmpty')} />
        ) : (
          // Clicking the selected table again returns null, which keeps the selection
          <OptionTagGroup
            variant="tile"
            value={value}
            onChange={(tableId) => tableId && onChange(tableId)}
            options={visibleOptions}
            className="grid! max-h-36 min-h-9 auto-rows-[2.25rem] grid-cols-4 gap-1.5 overflow-y-auto pr-1 xl:grid-cols-6"
          />
        )}
      </Spin>
    </div>
  );
}
