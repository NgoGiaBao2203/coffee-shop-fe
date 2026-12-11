import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '@/store/hooks';
import { ROLES } from '@/permission/roles';
import { useShopOptions } from '@/hooks/useShopOptions';
import { useToast } from '@/components/toast/useToast';
import { RESPONSE_CODE } from '@/constants/messages';
import { getApiErrorCode } from '@/utils/apiError';
import type { PaginationInfo } from '@/types/api';
import {
  createForecastRunApi,
  getForecastMonthlyRevenuesApi,
  getForecastStatusApi,
  getForecastTrendsApi,
} from '../api/forecastsApi';
import type {
  ForecastMonthlyRevenueItem,
  ForecastStatusResponse,
  ForecastTrend,
  ForecastTrendItem,
  SearchForecastTrendsRequest,
} from '../types';
import { STATUS_POLL_MS } from '../constants';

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
  const { t } = useTranslation();
  const toast = useToast();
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
  // Bumped by the timer while a run is RUNNING to fetch only the status again
  const [statusPollKey, setStatusPollKey] = useState(0);
  // Status of the previous fetch, to reload everything once a run finishes
  const wasRunningRef = useRef(false);
  const [runLoading, setRunLoading] = useState(false);

  // No selected item = the chart shows every drink summed
  const [selectedItem, setSelectedItem] = useState<ForecastTrendItem | null>(null);
  const [monthlyRevenues, setMonthlyRevenues] = useState<ForecastMonthlyRevenueItem[]>([]);
  // Run date of the monthly revenues: actual months hold sales before this day
  const [monthlyRevenuesAsOf, setMonthlyRevenuesAsOf] = useState<string | null>(null);
  const [monthlyRevenuesLoading, setMonthlyRevenuesLoading] = useState(false);

  // Bumped by the reset button to clear the text left in the search box
  const [filterResetKey, setFilterResetKey] = useState(0);

  // Bumped by the reload button to fetch everything again
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchStatus = async () => {
      setStatusLoading(true);
      try {
        const response = await getForecastStatusApi();
        if (!isMounted) return;
        setStatus(response);
        const isRunning = response.latestRun?.status === 'RUNNING';
        // The run just finished: fetch the new trends and monthly revenues too
        if (wasRunningRef.current && !isRunning) setReloadKey((prev) => prev + 1);
        wasRunningRef.current = isRunning;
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
  }, [reloadKey, statusPollKey]);

  const isRunning = status?.latestRun?.status === 'RUNNING';

  // Ask again for the status until the run is over; a new status object restarts the timer
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setTimeout(() => setStatusPollKey((prev) => prev + 1), STATUS_POLL_MS);
    return () => clearTimeout(timer);
  }, [isRunning, status]);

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
  const drinkKey = selectedItem?.drinkKey;

  useEffect(() => {
    let isMounted = true;

    const fetchMonthlyRevenues = async () => {
      setMonthlyRevenuesLoading(true);
      try {
        const response = await getForecastMonthlyRevenuesApi({ shopId, drinkKey });
        if (isMounted) {
          setMonthlyRevenues(response.items ?? []);
          setMonthlyRevenuesAsOf(response.asOf ?? null);
        }
      } catch {
        // The api interceptor already shows the error notification
        if (isMounted) {
          setMonthlyRevenues([]);
          setMonthlyRevenuesAsOf(null);
        }
      } finally {
        if (isMounted) setMonthlyRevenuesLoading(false);
      }
    };

    void fetchMonthlyRevenues();

    return () => {
      isMounted = false;
    };
  }, [shopId, drinkKey, reloadKey]);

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
    setSelectedItem((prev) => (prev?.drinkKey === record.drinkKey ? null : record));
  };

  const handleClearItem = () => setSelectedItem(null);

  const handleResetFilter = () => {
    setSelectedItem(null);
    setParams(DEFAULT_PARAMS);
    setFilterResetKey((prev) => prev + 1);
  };

  // Something differs from the default view; otherwise the reset button has nothing to do
  const canResetFilter =
    !!params.search?.trim() || !!params.trend || !!params.shopId || selectedItem !== null;

  const handleReload = () => setReloadKey((prev) => prev + 1);

  // OWNER asks the AI service to recompute now; the status then shows the run as RUNNING
  const handleRunForecast = async () => {
    setRunLoading(true);
    try {
      await createForecastRunApi();
      toast.success(t('forecasts.runStarted'));
      handleReload();
    } catch (error) {
      // The api interceptor already shows the error; a run in progress is shown by the status
      if (getApiErrorCode(error) === RESPONSE_CODE.CONFLICT) handleReload();
    } finally {
      setRunLoading(false);
    }
  };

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
  };
}
