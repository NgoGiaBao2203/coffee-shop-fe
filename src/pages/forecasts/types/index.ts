import type { ApiResponse, PaginationInfo, SortDirection } from '@/types/api';

// Codes written by coffee-shop-ai and returned unchanged by the BE
export type ForecastTrend = 'UP' | 'DOWN' | 'STABLE' | 'INSUFFICIENT_DATA';
export type ForecastRunStatus = 'RUNNING' | 'SUCCESS' | 'FAILED';
export type ForecastValueType = 'ACTUAL' | 'FORECAST';
// Why the latest run failed, from its errorMessage (forecasts.runErrors.<code>)
export type ForecastRunError = 'NO_SALES' | 'TRAINING_FAILED' | 'INTERRUPTED' | 'UNKNOWN';
// Months shown in the chart and its table: all, the last N actual months (+ forecast), or one year
export type ForecastRange = 'all' | `last-${number}` | `year-${string}`;
export type ForecastTrendSortBy = 'drinkName' | 'trend' | 'changePct' | 'backtestWape';

export interface ForecastRunItem {
  forecastRunId: string;
  status: ForecastRunStatus;
  // yyyy-MM-dd: sales before this day were used
  asOf: string;
  horizonMonths: number;
  trendCount: number;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

// Run started by OWNER; the AI service trains in the background, status follows the run
export interface CreateForecastRunResponse extends ApiResponse {
  forecastRunId: string;
  status: ForecastRunStatus;
  asOf: string;
  horizonMonths: number;
}

export interface ForecastStatusResponse extends ApiResponse {
  // finishedAt of the last successful run, the one the page shows; null = no forecast yet
  lastUpdatedAt: string | null;
  latestRun: ForecastRunItem | null;
}

// One drink of one shop (shopId null = whole chain)
export interface ForecastTrendItem {
  shopId: string | null;
  shopName: string | null;
  drinkId: string | null;
  drinkKey: string;
  drinkName: string;
  trend: ForecastTrend;
  changePct: number | null;
  model: string;
  backtestWape: number | null;
}

export interface SearchForecastTrendsRequest {
  page: number;
  size: number;
  search?: string;
  shopId?: string;
  trend?: ForecastTrend;
  sortBy?: ForecastTrendSortBy;
  sortDirection?: SortDirection;
}

export interface ForecastTrendsResponse extends ApiResponse {
  forecastRunId: string | null;
  asOf: string | null;
  lastUpdatedAt: string | null;
  items: ForecastTrendItem[];
  pagination: PaginationInfo;
}

export interface SearchForecastMonthlyRevenuesRequest {
  shopId?: string;
  // No drink key = every drink summed per month
  drinkKey?: string;
}

export interface ForecastMonthlyRevenueItem {
  // yyyy-MM-dd, first day of the month
  monthStart: string;
  valueType: ForecastValueType;
  revenue: number;
  // The month is not over (or is the first month with sales), so its actual revenue is incomplete
  isPartial: boolean;
}

export interface ForecastMonthlyRevenuesResponse extends ApiResponse {
  forecastRunId: string | null;
  asOf: string | null;
  lastUpdatedAt: string | null;
  shopId: string | null;
  drinkKey: string | null;
  items: ForecastMonthlyRevenueItem[];
}
