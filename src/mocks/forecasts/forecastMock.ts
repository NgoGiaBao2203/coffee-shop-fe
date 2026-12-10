// TEMPORARY: fake forecast responses until the BE has real forecast data.
// To remove: delete the src/mocks/forecasts/ folder and its import line in src/main.tsx.
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { api } from '@/api/api';
import { ENDPOINT } from '@/constants/endpoint';
import type {
  ForecastPointItem,
  ForecastTrendItem,
  SearchForecastSeriesRequest,
  SearchForecastTrendsRequest,
} from '@/pages/forecasts/types';
import statusJson from './status.json';
import trendsJson from './trends.json';
import seriesJson from './series.json';

const TOTAL_KEY = '__total__';
const trends = trendsJson as ForecastTrendItem[];
const series = seriesJson as Record<string, ForecastPointItem[]>;
const run = statusJson.latestRun;

function parseBody<T>(config: InternalAxiosRequestConfig): T {
  return (typeof config.data === 'string' ? JSON.parse(config.data) : (config.data ?? {})) as T;
}

function respond(config: InternalAxiosRequestConfig, data: unknown): Promise<AxiosResponse> {
  return Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config });
}

// Same filters, sort and paging as the BE; every shop shows the chain data
function mockTrends(config: InternalAxiosRequestConfig) {
  const body = parseBody<Partial<SearchForecastTrendsRequest>>(config);
  const page = body.page ?? 1;
  const size = body.size ?? 10;
  const search = body.search?.trim().toLowerCase();
  const filtered = trends
    .filter((item) => !body.trend || item.trend === body.trend)
    .filter((item) => !search || item.drinkName.toLowerCase().includes(search))
    .sort((a, b) => (a.changePct ?? Infinity) - (b.changePct ?? Infinity));
  if (body.sortDirection === 'DESC') filtered.reverse();
  return {
    code: 'S0001',
    message: filtered.length ? 'Get forecast trends successfully' : 'No forecast trends found',
    traceId: 'mock',
    forecastRunId: run.forecastRunId,
    asOf: run.asOf,
    lastUpdatedAt: run.finishedAt,
    items: filtered.slice((page - 1) * size, page * size),
    pagination: {
      page,
      size,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
    },
  };
}

function mockSeries(config: InternalAxiosRequestConfig) {
  const body = parseBody<SearchForecastSeriesRequest>(config);
  const itemKey = body.itemKey?.trim().toLowerCase() || null;
  const items = series[itemKey ?? TOTAL_KEY] ?? [];
  return {
    code: 'S0001',
    message: items.length ? 'Get forecast series successfully' : 'No forecast series found',
    traceId: 'mock',
    forecastRunId: run.forecastRunId,
    asOf: run.asOf,
    lastUpdatedAt: run.finishedAt,
    shopId: body.shopId ?? null,
    itemKey,
    items,
  };
}

const MOCKS: Record<string, (config: InternalAxiosRequestConfig) => unknown> = {
  [ENDPOINT.GET_FORECAST_STATUS]: () => statusJson,
  [ENDPOINT.GET_FORECAST_TRENDS]: mockTrends,
  [ENDPOINT.GET_FORECAST_SERIES]: mockSeries,
};

// Answer the 3 forecast endpoints locally; every other request still goes to the BE
api.interceptors.request.use((config) => {
  const mock = config.url ? MOCKS[config.url] : undefined;
  if (mock) {
    config.adapter = (request) => respond(request, mock(request));
  }
  return config;
});
