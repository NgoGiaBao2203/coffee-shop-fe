import { useEffect, useState } from 'react';
import { useAppSelector } from '@/store/hooks';
import { ROLES } from '@/permission/roles';
import { useShopOptions } from '@/hooks/useShopOptions';
import type { PaginationInfo } from '@/types/api';
import {
  getForecastSeriesApi,
  getForecastStatusApi,
  getForecastTrendsApi,
} from '../api/forecastsApi';
import type {
  ForecastPointItem,
  ForecastStatusResponse,
  ForecastTrend,
  ForecastTrendItem,
  SearchForecastTrendsRequest,
} from '../types';

// Biggest drops first, so the drinks that need action are on top
const DEFAULT_PARAMS: SearchForecastTrendsRequest = {
  page: 1,
  size: 10,
  search: '',
  shopId: '',
  trend: undefined,
  sortBy: 'changePct',
  sortDirection: 'ASC',
};

export function useForecasts() {
  const roleName = useAppSelector((state) => state.auth.profile?.roleName);
  const isOwner = roleName === ROLES.OWNER;
  // Only OWNER picks a shop; the BE always uses a MANAGER's own shop
  const { shopOptions, optionsLoading } = useShopOptions(isOwner);

  const [params, setParams] = useState<SearchForecastTrendsRequest>(DEFAULT_PARAMS);
  const [items, setItems] = useState<ForecastTrendItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showEmptyModal, setShowEmptyModal] = useState(false);

  const [status, setStatus] = useState<ForecastStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  // No selected item = the chart shows every drink summed
  const [selectedItem, setSelectedItem] = useState<ForecastTrendItem | null>(null);
  const [points, setPoints] = useState<ForecastPointItem[]>([]);
  // Run date of the series: actual months hold sales before this day
  const [seriesAsOf, setSeriesAsOf] = useState<string | null>(null);
  const [seriesLoading, setSeriesLoading] = useState(false);

  // Bumped by the reload button to fetch everything again
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchStatus = async () => {
      setStatusLoading(true);
      try {
        const response = await getForecastStatusApi();
        if (isMounted) setStatus(response);
      } catch {
        // The api interceptor already shows the error notification
        if (isMounted) setStatus(null);
      } finally {
        if (isMounted) setStatusLoading(false);
      }
    };

    void fetchStatus();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let isMounted = true;

    const fetchTrends = async () => {
      setLoading(true);
      try {
        const response = await getForecastTrendsApi(params);
        if (!isMounted) return;
        setItems(response.items ?? []);
        setPagination(response.pagination ?? null);
        if (params.search?.trim() && response.items?.length === 0) {
          setShowEmptyModal(true);
        }
      } catch {
        // The api interceptor already shows the error notification
        if (isMounted) {
          setItems([]);
          setPagination(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          setSearchLoading(false);
        }
      }
    };

    void fetchTrends();

    return () => {
      isMounted = false;
    };
  }, [params, reloadKey]);

  const shopId = params.shopId;
  const itemKey = selectedItem?.itemKey;

  useEffect(() => {
    let isMounted = true;

    const fetchSeries = async () => {
      setSeriesLoading(true);
      try {
        const response = await getForecastSeriesApi({ shopId, itemKey });
        if (isMounted) {
          setPoints(response.items ?? []);
          setSeriesAsOf(response.asOf ?? null);
        }
      } catch {
        // The api interceptor already shows the error notification
        if (isMounted) {
          setPoints([]);
          setSeriesAsOf(null);
        }
      } finally {
        if (isMounted) setSeriesLoading(false);
      }
    };

    void fetchSeries();

    return () => {
      isMounted = false;
    };
  }, [shopId, itemKey, reloadKey]);

  const handleSearch = (search: string) => {
    setSearchLoading(true);
    setParams((prev) => ({ ...prev, search, page: 1 }));
  };

  // A drink of another shop is not in the new list, so the chart goes back to the total
  const handleShopFilter = (nextShopId: string) => {
    setSelectedItem(null);
    setParams((prev) => ({ ...prev, shopId: nextShopId, page: 1 }));
  };

  const handleTrendFilter = (trend?: ForecastTrend) => {
    setParams((prev) => ({ ...prev, trend, page: 1 }));
  };

  const handlePageChange = (page: number, size: number) => {
    setParams((prev) => ({ ...prev, page, size }));
  };

  // Clicking the selected drink again goes back to the total
  const handleSelectItem = (record: ForecastTrendItem) => {
    setSelectedItem((prev) => (prev?.itemKey === record.itemKey ? null : record));
  };

  const handleClearItem = () => setSelectedItem(null);

  const handleResetFilter = () => {
    setSelectedItem(null);
    setParams(DEFAULT_PARAMS);
  };

  const handleReload = () => setReloadKey((prev) => prev + 1);

  return {
    isOwner,
    items,
    pagination,
    currentPage: params.page,
    currentPageSize: params.size,
    searchKeyword: params.search ?? '',
    currentShopId: params.shopId ?? '',
    currentTrend: params.trend,
    loading,
    searchLoading,
    showEmptyModal,
    closeEmptyModal: () => setShowEmptyModal(false),
    status,
    statusLoading,
    selectedItem,
    points,
    seriesAsOf,
    seriesLoading,
    shopOptions,
    optionsLoading,
    handleSearch,
    handleShopFilter,
    handleTrendFilter,
    handlePageChange,
    handleSelectItem,
    handleClearItem,
    handleResetFilter,
    handleReload,
  };
}
