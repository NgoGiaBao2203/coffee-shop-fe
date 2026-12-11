import { formatPrice } from '@/utils/formatPrice';
import { RUN_ERROR } from './constants';
import type { ForecastMonthlyRevenueItem, ForecastRange, ForecastRunError } from './types';

// Code of an AI errorMessage for forecasts.runErrors.<code>; a text not in RUN_ERROR is UNKNOWN
export function getRunError(errorMessage: string): ForecastRunError {
  const entry = Object.entries(RUN_ERROR).find(([, text]) => text === errorMessage);
  return entry ? (entry[0] as ForecastRunError) : 'UNKNOWN';
}

// "2026-11-01" -> "11/2026" (parsed by hand so the time zone can not shift the month)
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-');
  return `${monthNumber}/${year}`;
}

// Whole dong: forecasts are stored with decimals so the 3-month total stays exact
export function formatRevenue(value: number): string {
  return formatPrice(Math.round(value));
}

// Short axis values, e.g. 4.120.000 -> "4,1 Tr"
export function formatCompact(value: number): string {
  return new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

export function formatDateTime(value: string | null | undefined): string {
  return value
    ? new Date(value).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

// The BE sorts by month then value type; keep that order even if the response is shuffled
export function sortMonthlyRevenues(
  monthlyRevenues: ForecastMonthlyRevenueItem[],
): ForecastMonthlyRevenueItem[] {
  return [...monthlyRevenues].sort(
    (a, b) => a.monthStart.localeCompare(b.monthStart) || a.valueType.localeCompare(b.valueType),
  );
}

// -18.4 -> "-18,4%", 9.5 -> "+9,5%"
export function formatChangePct(value: number | null): string {
  if (value === null) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

// Backtest WAPE as a share (0.128) -> "12,8%"; lower means a more reliable forecast
export function formatWape(value: number | null): string {
  if (value === null) return '—';
  return `${(value * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

// Today as yyyy-MM-dd in Vietnam time, the same clock the AI service uses to split actual / forecast
export function todayInVietnam(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

// "2026-12-09" -> "2026-12-08"; parsed as UTC so the local time zone can not shift the day
export function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// "2026-12-09" -> "09/12/2026"
export function formatDay(day: string): string {
  const [year, month, date] = day.split('-');
  return `${date}/${month}/${year}`;
}

// "Last N months" windows offered only when the history is longer than the window
const RANGE_WINDOWS = [12, 24, 60];

// Range choices for the monthly revenues: the windows shorter than the history, "all", then each year newest first
export function buildRangeOptions(monthlyRevenues: ForecastMonthlyRevenueItem[]): ForecastRange[] {
  const actualMonths = monthlyRevenues.filter((p) => p.valueType === 'ACTUAL').length;
  const windows = RANGE_WINDOWS.filter((size) => actualMonths > size).map(
    (size): ForecastRange => `last-${size}`,
  );
  const years = [...new Set(monthlyRevenues.map((p) => p.monthStart.slice(0, 4)))].sort().reverse();
  const yearOptions = years.length > 1 ? years.map((year): ForecastRange => `year-${year}`) : [];
  return [...windows, 'all', ...yearOptions];
}

// Monthly revenues inside a range; a window keeps the last N actual months and every forecast month
export function filterByRange(
  monthlyRevenues: ForecastMonthlyRevenueItem[],
  range: ForecastRange,
): ForecastMonthlyRevenueItem[] {
  if (range.startsWith('year-')) {
    const year = range.slice('year-'.length);
    return monthlyRevenues.filter((p) => p.monthStart.startsWith(year));
  }
  if (range.startsWith('last-')) {
    const size = Number(range.slice('last-'.length));
    const actualMonths = [
      ...new Set(monthlyRevenues.filter((p) => p.valueType === 'ACTUAL').map((p) => p.monthStart)),
    ];
    const firstMonth = actualMonths.at(-size) ?? actualMonths[0];
    return firstMonth ? monthlyRevenues.filter((p) => p.monthStart >= firstMonth) : monthlyRevenues;
  }
  return monthlyRevenues;
}
