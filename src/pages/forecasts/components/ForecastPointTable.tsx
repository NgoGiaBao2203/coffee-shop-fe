import { Table, Tag, type TableColumnType } from 'antd';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/utils/formatPrice';
import type { ForecastPointItem } from '../types';
import { formatMonth } from '../utils';
import { ForecastChangeText } from './ForecastChangeText';

const PAGE_SIZE = 15;

interface PointRow extends ForecastPointItem {
  // Change against the previous full month, null when it cannot be compared
  changePct: number | null;
}

interface ForecastPointTableProps {
  // Points sorted by month
  readonly points: ForecastPointItem[];
}

// Change against the last earlier full month; a month still running is not compared
function withChange(points: ForecastPointItem[]): PointRow[] {
  return points.map((point, index) => {
    const previous = points
      .slice(0, index)
      .filter((p) => !p.isPartial)
      .at(-1);
    const changePct =
      !point.isPartial && previous && previous.revenue > 0
        ? Math.round(((point.revenue - previous.revenue) / previous.revenue) * 1000) / 10
        : null;
    return { ...point, changePct };
  });
}

// Monthly points as a table: month, kind, amount and the change month over month.
// Plain antd Table, not TableGrid: TableGrid keeps a screen-tall body and its own pagination bar,
// which suits a page list but not a short table inside the chart box.
export function ForecastPointTable({ points }: ForecastPointTableProps) {
  const { t } = useTranslation();
  const rows = withChange(points);

  const columns: TableColumnType<PointRow>[] = [
    {
      key: 'month',
      dataIndex: 'month',
      title: t('forecasts.month'),
      // Just enough for the text columns, so each amount sits close to its month
      width: 110,
      render: (val: string) => <span className="font-medium">{formatMonth(val)}</span>,
    },
    {
      key: 'kind',
      title: t('forecasts.kind'),
      width: 190,
      render: (_, record) => (
        <div className="flex items-center gap-1">
          <Tag color={record.kind === 'ACTUAL' ? 'blue' : 'default'} className="m-0">
            {record.kind === 'ACTUAL' ? t('forecasts.kindActual') : t('forecasts.kindForecast')}
          </Tag>
          {record.isPartial && (
            <span className="text-xs text-gray-500">{t('forecasts.partialShort')}</span>
          )}
        </div>
      ),
    },
    {
      key: 'revenue',
      dataIndex: 'revenue',
      title: t('forecasts.revenue'),
      align: 'right',
      render: (val: number) => <span className="tabular-nums">{formatPrice(val)}</span>,
    },
    {
      key: 'change',
      dataIndex: 'changePct',
      title: t('forecasts.changeVsPrevious'),
      align: 'right',
      render: (val: number | null) => <ForecastChangeText value={val} />,
    },
  ];

  return (
    <Table<PointRow>
      rowKey={(record) => `${record.month}-${record.kind}`}
      columns={columns}
      dataSource={rows}
      pagination={
        rows.length > PAGE_SIZE
          ? { pageSize: PAGE_SIZE, size: 'small', showSizeChanger: false }
          : false
      }
      size="small"
      // Scrolls inside the chart box on a phone instead of widening the page
      scroll={{ x: 'max-content' }}
    />
  );
}
