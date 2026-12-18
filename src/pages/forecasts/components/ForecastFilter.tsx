import { Button, Select } from 'antd';
import { ButtonTooltip } from '@/components/button/ButtonTooltip';
import { ReloadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { SearchInput } from '@/components/search/SearchInput';
import type { ForecastTrend } from '../types';

interface SelectOption {
  value: string;
  label: string;
}

const TRENDS: ForecastTrend[] = ['UP', 'DOWN', 'STABLE', 'INSUFFICIENT_DATA'];

interface ForecastFilterProps {
  readonly isOwner: boolean;
  readonly currentShopId?: string;
  readonly currentTrend?: ForecastTrend;
  readonly shopOptions: SelectOption[];
  readonly optionsLoading: boolean;
  readonly onShopFilter: (shopId: string) => void;
  readonly onTrendFilter: (trend?: ForecastTrend) => void;
  readonly onResetFilter: () => void;
  readonly canResetFilter: boolean;
  // Changes on reset so the search box is created again without the old text
  readonly filterResetKey: number;
  readonly onSearch: (search: string) => void;
  readonly searchLoading: boolean;
}

export function ForecastFilter({
  isOwner,
  currentShopId,
  currentTrend,
  shopOptions,
  optionsLoading,
  onShopFilter,
  onTrendFilter,
  onResetFilter,
  canResetFilter,
  filterResetKey,
  onSearch,
  searchLoading,
}: ForecastFilterProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full">
      <div className="w-full md:flex-1 md:max-w-md min-w-[200px]">
        <SearchInput
          key={filterResetKey}
          onSearch={onSearch}
          loading={searchLoading}
          placeholder={t('forecasts.searchPlaceholder')}
        />
      </div>

      <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end">
        <Select
          allowClear
          placeholder={t('forecasts.filterTrend')}
          value={currentTrend}
          onChange={(val?: ForecastTrend) => onTrendFilter(val)}
          options={TRENDS.map((trend) => ({ value: trend, label: t(`forecasts.trends.${trend}`) }))}
          className="w-[calc(50%-4px)] sm:w-40"
        />

        {/* No shop = the whole chain, which only OWNER may see */}
        {isOwner && (
          <Select
            allowClear
            placeholder={t('forecasts.filterShopAll')}
            options={shopOptions}
            loading={optionsLoading}
            value={currentShopId || undefined}
            onChange={(val) => onShopFilter(val ?? '')}
            className="w-[calc(50%-4px)] sm:w-40"
          />
        )}

        <ButtonTooltip
          title={t('forecasts.filterResetDisabled')}
          disabled={!canResetFilter}
          className="w-full sm:w-auto mt-1 sm:mt-0"
        >
          <Button
            icon={<ReloadOutlined />}
            onClick={onResetFilter}
            disabled={!canResetFilter}
            className="w-full sm:w-auto mt-1 sm:mt-0"
          >
            {t('forecasts.filterReset')}
          </Button>
        </ButtonTooltip>
      </div>
    </div>
  );
}
