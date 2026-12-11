import { Table, Tag, type TableColumnType } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ForecastMonthlyRevenueItem } from '../types';
import { formatMonth, formatRevenue } from '../utils';
import { ForecastChangeText } from './ForecastChangeText';

const PAGE_SIZE = 15;

interface MonthlyRevenueRow extends ForecastMonthlyRevenueItem {
  // Change against the previous full month, null when it cannot be compared
  changePct: number | null;
}

interface ForecastMonthlyRevenueTableProps {
  // Monthly revenues sorted by month
  readonly monthlyRevenues: ForecastMonthlyRevenueItem[];
}

// Change against the last earlier full month; a month still running is not compared
function withChange(monthlyRevenues: ForecastMonthlyRevenueItem[]): MonthlyRevenueRow[] {
  return monthlyRevenues.map((monthlyRevenue, index) => {
    const previous = monthlyRevenues
      .slice(0, index)
      .filter((p) => !p.isPartial)
      .at(-1);
    const changePct =
      !monthlyRevenue.isPartial && previous && previous.revenue > 0
        ? Math.round(((monthlyRevenue.revenue - previous.revenue) / previous.revenue) * 1000) / 10
        : null;
    return { ...monthlyRevenue, changePct };
  });
}

// Monthly revenues as a table: month, value type, amount and the change month over month.
// Plain antd Table, not TableGrid: TableGrid keeps a screen-tall body and its own pagination bar,
// which suits a page list but not a short table inside the chart box.
export function ForecastMonthlyRevenueTable({ monthlyRevenues }: ForecastMonthlyRevenueTableProps) {
  const { t } = useTranslation();
  const rows = withChange(monthlyRevenues);

  const columns: TableColumnType<MonthlyRevenueRow>[] = [
    {
      key: 'monthStart',
      dataIndex: 'monthStart',
      title: t('forecasts.month'),
      // Just enough for the text columns, so each amount sits close to its month
      width: 110,
      render: (val: string) => <span className="font-medium">{formatMonth(val)}</span>,
    },
    {
      key: 'valueType',
      title: t('forecasts.valueType'),
      width: 190,
      render: (_, record) => (
        <div className="flex items-center gap-1">
          <Tag color={record.valueType === 'ACTUAL' ? 'blue' : 'default'} className="m-0">
            {record.valueType === 'ACTUAL'
              ? t('forecasts.valueTypeActual')
              : t('forecasts.valueTypeForecast')}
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
      render: (val: number) => <span className="tabular-nums">{formatRevenue(val)}</span>,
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
    <Table<MonthlyRevenueRow>
      rowKey={(record) => `${record.monthStart}-${record.valueType}`}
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
