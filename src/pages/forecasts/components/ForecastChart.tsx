import { lazy, Suspense, useMemo, useState } from 'react';
import { Empty, Segmented, Select, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ForecastMonthlyRevenueItem, ForecastRange } from '../types';
import { buildRangeOptions, filterByRange, sortMonthlyRevenues } from '../utils';
import { ForecastMonthlyRevenueTable } from './ForecastMonthlyRevenueTable';
import { ForecastSummary } from './ForecastSummary';
import { CHART_HEIGHT, FORECAST_DASH, SERIES_COLOR, SURFACE_COLOR } from '../constants';

// The chart library is large, so it loads only when the chart is shown
const ForecastLinePlot = lazy(() =>
  import('./ForecastLinePlot').then((module) => ({ default: module.ForecastLinePlot })),
);

const LEGEND_ITEM_CLASS = 'flex items-center gap-1';
const DEFAULT_RANGE: ForecastRange = 'last-12';

type ViewMode = 'chart' | 'table';

interface ForecastChartProps {
  readonly monthlyRevenues: ForecastMonthlyRevenueItem[];
  // Run date (yyyy-MM-dd) of the monthly revenues, null when there is no forecast yet
  readonly asOf: string | null;
  readonly loading: boolean;
}

export function ForecastChart({ monthlyRevenues, asOf, loading }: ForecastChartProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<ViewMode>('chart');
  const [range, setRange] = useState<ForecastRange>(DEFAULT_RANGE);

  const sorted = useMemo(() => sortMonthlyRevenues(monthlyRevenues), [monthlyRevenues]);
  const rangeOptions = useMemo(() => buildRangeOptions(sorted), [sorted]);
  // A short history (e.g. a new drink) has no 12-month window: fall back to all months
  const activeRange = rangeOptions.includes(range) ? range : 'all';
  const visible = useMemo(() => filterByRange(sorted, activeRange), [sorted, activeRange]);
  const hasPartial = visible.some((p) => p.isPartial);

  const rangeLabel = (option: ForecastRange) => {
    if (option.startsWith('last-')) {
      const months = Number(option.slice('last-'.length));
      return months > 24
        ? t('forecasts.rangeLastYears', { count: months / 12 })
        : t('forecasts.rangeLast', { count: months });
    }
    if (option.startsWith('year-')) {
      return t('forecasts.rangeYear', { year: option.slice('year-'.length) });
    }
    return t('forecasts.rangeAll');
  };

  const renderBody = () => {
    if (!loading && sorted.length === 0) {
      return <Empty description={t('forecasts.chartEmpty')} className="py-8" />;
    }
    if (view === 'table') {
      return <ForecastMonthlyRevenueTable monthlyRevenues={visible} />;
    }
    return (
      <Suspense fallback={<div style={{ height: CHART_HEIGHT }} />}>
        <ForecastLinePlot monthlyRevenues={visible} asOf={asOf} />
      </Suspense>
    );
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {sorted.length > 0 && <ForecastSummary monthlyRevenues={sorted} asOf={asOf} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Line keys mirror the marks: solid = actual, dashed = forecast */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
          <span className={LEGEND_ITEM_CLASS}>
            <svg width={20} height={4} aria-hidden="true">
              <line x1={0} x2={20} y1={2} y2={2} stroke={SERIES_COLOR} strokeWidth={2} />
            </svg>
            {t('forecasts.valueTypeActual')}
          </span>
          <span className={LEGEND_ITEM_CLASS}>
            <svg width={20} height={4} aria-hidden="true">
              <line
                x1={0}
                x2={20}
                y1={2}
                y2={2}
                stroke={SERIES_COLOR}
                strokeWidth={2}
                strokeDasharray={FORECAST_DASH.join(' ')}
              />
            </svg>
            {t('forecasts.valueTypeForecast')}
          </span>
          {hasPartial && (
            <span className={LEGEND_ITEM_CLASS}>
              <svg width={12} height={12} aria-hidden="true">
                <circle
                  cx={6}
                  cy={6}
                  r={4}
                  fill={SURFACE_COLOR}
                  stroke={SERIES_COLOR}
                  strokeWidth={2}
                />
              </svg>
              {t('forecasts.partialLegend')}
            </span>
          )}
        </div>
        {/* On a phone the controls take a row of their own and the range select fills it */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {rangeOptions.length > 1 && (
            <Select<ForecastRange>
              size="small"
              className="flex-1 min-w-0 sm:flex-none sm:w-44"
              popupMatchSelectWidth={false}
              value={activeRange}
              onChange={setRange}
              options={rangeOptions.map((option) => ({ value: option, label: rangeLabel(option) }))}
              aria-label={t('forecasts.rangeLabel')}
            />
          )}
          <Segmented<ViewMode>
            size="small"
            value={view}
            onChange={setView}
            options={[
              { value: 'chart', label: t('forecasts.viewChart') },
              { value: 'table', label: t('forecasts.viewTable') },
            ]}
          />
        </div>
      </div>
      <Spin spinning={loading}>{renderBody()}</Spin>
    </div>
  );
}
