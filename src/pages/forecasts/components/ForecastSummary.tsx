import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ForecastMonthlyRevenueItem } from '../types';
import { dayBefore, formatDay, formatMonth, formatRevenue, todayInVietnam } from '../utils';
import { ForecastChangeText } from './ForecastChangeText';

interface ForecastSummaryProps {
  // Monthly revenues sorted by month
  readonly monthlyRevenues: ForecastMonthlyRevenueItem[];
  // Run date (yyyy-MM-dd): actual revenue covers sales before this day
  readonly asOf: string | null;
}

// One column per tile on wide screens, so a hidden tile never leaves an empty slot
const WIDE_COLUMNS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

interface Tile {
  key: string;
  label: string;
  value: string;
  note?: ReactNode;
}

// Headline numbers above the chart: the last full month, this month so far and what comes next
export function ForecastSummary({ monthlyRevenues, asOf }: ForecastSummaryProps) {
  const { t } = useTranslation();
  // "This month" is the month of the run, not of today: the numbers were frozen when the run started
  const runDay = asOf ?? todayInVietnam();
  const runMonth = `${runDay.slice(0, 7)}-01`;

  const actual = monthlyRevenues.filter((p) => p.valueType === 'ACTUAL');
  const forecast = monthlyRevenues.filter((p) => p.valueType === 'FORECAST');
  const lastFull = actual.filter((p) => !p.isPartial).at(-1);
  const current = actual.find((p) => p.monthStart === runMonth);
  const next = forecast.at(0);
  const forecastTotal = forecast.reduce((sum, p) => sum + p.revenue, 0);

  const tiles: Tile[] = [];
  if (lastFull) {
    tiles.push({
      key: 'lastFull',
      label: t('forecasts.summaryLastFull', { month: formatMonth(lastFull.monthStart) }),
      value: formatRevenue(lastFull.revenue),
    });
  }
  if (current) {
    tiles.push({
      key: 'current',
      label: t('forecasts.summaryCurrent', { month: formatMonth(current.monthStart) }),
      value: formatRevenue(current.revenue),
      note: t('forecasts.summaryUntil', { date: formatDay(dayBefore(runDay)) }),
    });
  }
  if (next) {
    const pct =
      lastFull && lastFull.revenue > 0
        ? ((next.revenue - lastFull.revenue) / lastFull.revenue) * 100
        : null;
    tiles.push({
      key: 'next',
      label: t('forecasts.summaryNext', { month: formatMonth(next.monthStart) }),
      value: formatRevenue(next.revenue),
      note:
        pct !== null && lastFull ? (
          <ForecastChangeText
            value={Math.round(pct * 10) / 10}
            suffix={t('forecasts.summaryVs', { month: formatMonth(lastFull.monthStart) })}
          />
        ) : undefined,
    });
  }
  if (forecast.length > 0) {
    tiles.push({
      key: 'total',
      label: t('forecasts.summaryTotal', { count: forecast.length }),
      value: formatRevenue(forecastTotal),
      note: `${formatMonth(forecast[0].monthStart)} – ${formatMonth(forecast[forecast.length - 1].monthStart)}`,
    });
  }

  if (tiles.length === 0) return null;

  // One tile per row on a phone: two columns there are too narrow for a full amount
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${WIDE_COLUMNS[tiles.length]} gap-3`}>
      {tiles.map((tile) => (
        <div key={tile.key} className="rounded-lg border border-gray-200 px-4 py-3">
          <div className="text-xs text-gray-500">{tile.label}</div>
          <div className="text-lg font-semibold text-gray-900">{tile.value}</div>
          {tile.note && <div className="text-xs text-gray-500">{tile.note}</div>}
        </div>
      ))}
    </div>
  );
}
