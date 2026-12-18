import { Alert, Button, Typography } from 'antd';
import { ButtonTooltip } from '@/components/button/ButtonTooltip';
import { CloudSyncOutlined, SyncOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { ForecastStatusResponse } from '../types';
import { formatDateTime, getRunError } from '../utils';

interface ForecastHeaderProps {
  readonly status: ForecastStatusResponse | null;
  readonly statusLoading: boolean;
  // Shop the page shows (the whole-chain label for OWNER without a shop); null hides it
  readonly shopLabel: string | null;
  readonly onReload: () => void;
  // Only OWNER may start a run (BE: Authority.OWNER); hidden for MANAGER
  readonly isOwner: boolean;
  readonly isRunning: boolean;
  readonly runLoading: boolean;
  readonly onRunForecast: () => void;
}

// Title, "updated at" line and the state of the latest AI run
export function ForecastHeader({
  status,
  statusLoading,
  shopLabel,
  onReload,
  isOwner,
  isRunning,
  runLoading,
  onRunForecast,
}: ForecastHeaderProps) {
  const { t } = useTranslation();
  const runStatus = status?.latestRun?.status;
  // BE sends errorMessage to OWNER only (null for MANAGER)
  const errorMessage = status?.latestRun?.errorMessage;
  const updatedText = status?.lastUpdatedAt
    ? t('forecasts.lastUpdated', { time: formatDateTime(status.lastUpdatedAt) })
    : t('forecasts.noForecastYet');

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div className="flex flex-col">
          <Typography.Title level={4} className="mb-0!">
            {t('forecasts.title')}
          </Typography.Title>
          <Typography.Text type="secondary" className="text-sm">
            {shopLabel ? `${updatedText} · ${shopLabel}` : updatedText}
          </Typography.Text>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button
            icon={<SyncOutlined spin={statusLoading} />}
            onClick={onReload}
            className="w-full sm:w-auto"
          >
            {t('forecasts.reload')}
          </Button>
          {isOwner && (
            <ButtonTooltip
              title={t('forecasts.runInProgress')}
              disabled={isRunning}
              className="w-full sm:w-auto"
            >
              <Button
                type="primary"
                icon={<CloudSyncOutlined />}
                loading={runLoading}
                disabled={isRunning}
                onClick={onRunForecast}
                className="w-full sm:w-auto"
              >
                {t('forecasts.runForecast')}
              </Button>
            </ButtonTooltip>
          )}
        </div>
      </div>

      {/* The page keeps showing the last successful run while a new one runs or after it fails */}
      {runStatus === 'RUNNING' && <Alert type="info" showIcon title={t('forecasts.runningNote')} />}
      {runStatus === 'FAILED' && (
        <Alert
          type="warning"
          showIcon
          title={t('forecasts.failedNote')}
          description={
            errorMessage ? t(`forecasts.runErrors.${getRunError(errorMessage)}`) : undefined
          }
        />
      )}
    </>
  );
}
