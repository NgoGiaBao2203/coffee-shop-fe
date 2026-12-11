import { useEffect, type ReactNode } from 'react';
import { Tag, Typography } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { TableGrid, type AppColumnType } from '@/components/table/TableGrid';
import { useNotifyModal } from '@/components/modal/NotifyModal';
import { useConfirmModal } from '@/components/modal/ConfirmModal';
import { useSearchValidation } from '@/hooks/useSearchValidation';
import { useForecasts } from './hooks/useForecasts';
import { useForecastChartFocus } from './hooks/useForecastChartFocus';
import { ForecastFilter } from './components/ForecastFilter';
import { ForecastChart } from './components/ForecastChart';
import { ForecastHeader } from './components/ForecastHeader';
import type { ForecastTrend, ForecastTrendItem } from './types';
import { formatChangePct, formatWape } from './utils';

// The label always shows next to the color, so the trend never relies on color alone
const TREND_COLORS: Record<ForecastTrend, string> = {
  UP: 'green',
  DOWN: 'red',
  STABLE: 'blue',
  INSUFFICIENT_DATA: 'default',
};

const TREND_ICONS: Partial<Record<ForecastTrend, ReactNode>> = {
  UP: <ArrowUpOutlined />,
  DOWN: <ArrowDownOutlined />,
};

export function ForecastsPage() {
  const { t } = useTranslation();
  const { showError } = useNotifyModal();
  const validateSearch = useSearchValidation();

  const {
    isOwner,
    items,
    pagination,
    currentPage,
    currentPageSize,
    searchKeyword,
    currentShopId,
    currentTrend,
    loading,
    searchLoading,
    showEmptyModal,
    closeEmptyModal,
    status,
    statusLoading,
    isRunning,
    runLoading,
    selectedItem,
    monthlyRevenues,
    monthlyRevenuesAsOf,
    monthlyRevenuesLoading,
    shopOptions,
    optionsLoading,
    handleSearch,
    handleShopFilter,
    handleTrendFilter,
    handlePageChange,
    handleSelectItem,
    handleClearItem,
    handleResetFilter,
    canResetFilter,
    filterResetKey,
    handleReload,
    handleRunForecast,
  } = useForecasts();
  const { confirm } = useConfirmModal();

  useEffect(() => {
    if (showEmptyModal) {
      showError(t('forecasts.emptySearch'), t('common.error'));
      closeEmptyModal();
    }
  }, [showEmptyModal, closeEmptyModal, showError, t]);

  const selectedKey = selectedItem?.drinkKey ?? null;
  const { pageRef, chartRef, revealChart } = useForecastChartFocus(selectedKey);

  // The run covers every shop and takes a few minutes, so ask first
  const handleRunClick = () =>
    confirm({
      title: t('forecasts.runConfirmTitle'),
      content: t('forecasts.runConfirmDesc'),
      okText: t('forecasts.runConfirmOk'),
      cancelText: t('forecasts.runConfirmCancel'),
      onConfirm: handleRunForecast,
    });

  const handleRowClick = (record: ForecastTrendItem) => {
    handleSelectItem(record);
    revealChart();
  };

  const shopLabel =
    shopOptions.find((option) => option.value === currentShopId)?.label ??
    (isOwner ? t('forecasts.wholeChain') : null);

  const columns: AppColumnType<ForecastTrendItem>[] = [
    {
      key: 'drinkName',
      dataIndex: 'drinkName',
      title: t('forecasts.drinkName'),
      width: 180,
      render: (val: string, record) => (
        <span className={record.drinkKey === selectedKey ? 'font-semibold' : undefined}>{val}</span>
      ),
    },
    {
      key: 'trend',
      dataIndex: 'trend',
      title: t('forecasts.trend'),
      width: 140,
      render: (val: ForecastTrend) => (
        <Tag color={TREND_COLORS[val]} icon={TREND_ICONS[val]}>
          {t(`forecasts.trends.${val}`)}
        </Tag>
      ),
    },
    {
      key: 'changePct',
      dataIndex: 'changePct',
      title: t('forecasts.changePct'),
      width: 120,
      align: 'right',
      render: (val: number | null) => <span className="tabular-nums">{formatChangePct(val)}</span>,
    },
    {
      key: 'backtestWape',
      dataIndex: 'backtestWape',
      title: t('forecasts.backtestWape'),
      width: 140,
      align: 'right',
      // Average backtest error: lower means the forecast of this drink is more reliable
      render: (val: number | null) => <span className="tabular-nums">{formatWape(val)}</span>,
    },
  ];

  // The layout Content does not scroll, and the chart plus table are taller than the screen
  return (
    <div
      ref={pageRef}
      className="flex flex-col gap-3 rounded-xl p-3 sm:p-4 bg-white shadow-sm w-full h-full overflow-y-auto"
    >
      <ForecastHeader
        status={status}
        statusLoading={statusLoading}
        shopLabel={shopLabel}
        onReload={handleReload}
        isOwner={isOwner}
        isRunning={isRunning}
        runLoading={runLoading}
        onRunForecast={handleRunClick}
      />

      <ForecastFilter
        isOwner={isOwner}
        currentShopId={currentShopId}
        currentTrend={currentTrend}
        shopOptions={shopOptions}
        optionsLoading={optionsLoading}
        onShopFilter={handleShopFilter}
        onTrendFilter={handleTrendFilter}
        onResetFilter={handleResetFilter}
        canResetFilter={canResetFilter}
        filterResetKey={filterResetKey}
        onSearch={(keyword) => validateSearch(keyword) && handleSearch(keyword)}
        searchLoading={searchLoading}
      />

      {/* Chart: every drink summed, or the drink clicked in the table */}
      <div
        ref={chartRef}
        className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3 scroll-mt-3"
      >
        {/* The tag says what the chart shows; its close button goes back to all drinks */}
        <div className="flex flex-wrap items-center gap-2">
          <Typography.Text strong>{t('forecasts.chartTitle')}</Typography.Text>
          {selectedItem ? (
            <Tag
              color="blue"
              className="m-0"
              closable={{ 'aria-label': t('forecasts.showTotal') }}
              onClose={(e) => {
                e.preventDefault();
                handleClearItem();
              }}
            >
              {selectedItem.drinkName}
            </Tag>
          ) : (
            <Tag className="m-0">{t('forecasts.allDrinks')}</Tag>
          )}
        </div>
        <ForecastChart
          monthlyRevenues={monthlyRevenues}
          asOf={monthlyRevenuesAsOf}
          loading={monthlyRevenuesLoading}
        />
      </div>

      <Typography.Text type="secondary" className="text-xs">
        {t('forecasts.tableHint')}
      </Typography.Text>

      <TableGrid<ForecastTrendItem>
        rowKey="drinkKey"
        columns={columns}
        dataSource={items}
        loading={loading}
        emptyText={searchKeyword.trim() ? t('table.emptySearch') : t('forecasts.emptyData')}
        total={pagination?.totalElements}
        currentPage={currentPage}
        currentPageSize={currentPageSize}
        onPageChange={handlePageChange}
        onRowClick={handleRowClick}
        // antd's own selected-row look, so the drink on the chart stays marked in the table
        rowClassName={(record) => (record.drinkKey === selectedKey ? 'ant-table-row-selected' : '')}
        // Read-only list under a chart: denser rows show more drinks without scrolling
        size="middle"
      />
    </div>
  );
}
