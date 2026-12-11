import { api } from '@/api/api';
import { ENDPOINT } from '@/constants/endpoint';
import type {
  CreateForecastRunResponse,
  ForecastMonthlyRevenuesResponse,
  ForecastStatusResponse,
  ForecastTrendsResponse,
  SearchForecastMonthlyRevenuesRequest,
  SearchForecastTrendsRequest,
} from '../types';

export async function getForecastStatusApi(): Promise<ForecastStatusResponse> {
  const response = await api.get<ForecastStatusResponse>(ENDPOINT.GET_FORECAST_STATUS);
  return response.data;
}

// Convert empty string filters to undefined before sending payload
export async function getForecastTrendsApi(
  params: SearchForecastTrendsRequest,
): Promise<ForecastTrendsResponse> {
  const response = await api.post<ForecastTrendsResponse>(ENDPOINT.GET_FORECAST_TRENDS, {
    ...params,
    search: params.search?.trim() || undefined,
    shopId: params.shopId || undefined,
  });
  return response.data;
}

export async function getForecastMonthlyRevenuesApi(
  params: SearchForecastMonthlyRevenuesRequest,
): Promise<ForecastMonthlyRevenuesResponse> {
  const response = await api.post<ForecastMonthlyRevenuesResponse>(
    ENDPOINT.GET_FORECAST_MONTHLY_REVENUES,
    {
      shopId: params.shopId || undefined,
      drinkKey: params.drinkKey || undefined,
    },
  );
  return response.data;
}

export async function createForecastRunApi(): Promise<CreateForecastRunResponse> {
  const response = await api.post<CreateForecastRunResponse>(ENDPOINT.CREATE_FORECAST_RUN);
  return response.data;
}
