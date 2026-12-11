import { useMemo } from 'react';
import { Line, type LineConfig } from '@ant-design/charts';
import { useTranslation } from 'react-i18next';
import type { ForecastMonthlyRevenueItem, ForecastValueType } from '../types';
import { formatCompact, formatDay, formatMonth, formatRevenue, todayInVietnam } from '../utils';
import {
  AXIS_TEXT_COLOR,
  CHART_HEIGHT,
  FORECAST_DASH,
  GRID_COLOR,
  SERIES_COLOR,
  SURFACE_COLOR,
  TEXT_COLOR,
  TODAY_COLOR,
} from '../constants';

// One line split in two segments: solid for actual months, dashed for forecast months
interface LineRow extends ForecastMonthlyRevenueItem {
  segment: ForecastValueType;
}

interface ForecastLinePlotProps {
  readonly monthlyRevenues: ForecastMonthlyRevenueItem[];
  readonly asOf: string | null;
}

const AREA_FILL = `linear-gradient(-90deg, rgba(22, 119, 255, 0) 0%, rgba(22, 119, 255, 0.16) 100%)`;

// Past this many months the markers crowd the line, so only the run month and the last month keep a dot
const MAX_MARKED_POINTS = 36;

const LABEL_STYLE = { fontSize: 11, fill: AXIS_TEXT_COLOR };

// G2 calls a line style with the rows of one segment, a point style with one row
const segmentOf = (data: LineRow | LineRow[]) => (Array.isArray(data) ? data[0] : data)?.segment;

// The tooltip title is the month, given as text or as { value } depending on the G2 version
const titleText = (title: unknown) =>
  typeof title === 'object' && title !== null
    ? String((title as { value?: unknown }).value)
    : String(title);

export function ForecastLinePlot({ monthlyRevenues, asOf }: ForecastLinePlotProps) {
  const { t } = useTranslation();

  const config = useMemo<LineConfig>(() => {
    const valueTypeLabel = (valueType: ForecastValueType) =>
      valueType === 'ACTUAL' ? t('forecasts.valueTypeActual') : t('forecasts.valueTypeForecast');

    // "Today" splits the chart: actual revenue on the left, forecast on the right
    const today = todayInVietnam();
    const todayMonth = `${today.slice(0, 7)}-01`;
    // The month still running when the forecast was made (normally the same as today's month)
    const runMonth = asOf ? `${asOf.slice(0, 7)}-01` : todayMonth;

    // The run month is not over, so it stays off the line (its low total reads like a revenue
    // crash); it is still shown as a hollow marker
    const actual: LineRow[] = monthlyRevenues
      .filter((p) => p.valueType === 'ACTUAL' && !(p.isPartial && p.monthStart === runMonth))
      .map((p) => ({ ...p, segment: 'ACTUAL' }));
    const forecast: LineRow[] = monthlyRevenues
      .filter((p) => p.valueType === 'FORECAST')
      .map((p) => ({ ...p, segment: 'FORECAST' }));
    // The dashed forecast starts at the last full actual month so the line stays continuous
    const lastActual = actual.at(-1);
    const lineRows = lastActual
      ? [...actual, { ...lastActual, segment: 'FORECAST' as const }, ...forecast]
      : forecast;

    // One point per month for the tooltip; an actual month wins over a forecast of the same month
    const byMonth = new Map<string, ForecastMonthlyRevenueItem>();
    monthlyRevenues.forEach((p) => {
      if (!byMonth.has(p.monthStart)) byMonth.set(p.monthStart, p);
    });

    const hasToday = byMonth.has(todayMonth);
    const lastMonth = monthlyRevenues.at(-1)?.monthStart;
    // Months in time order; without it G2 orders the axis by whichever mark lists a month first
    const months = [...byMonth.keys()];
    const markedPoints =
      months.length > MAX_MARKED_POINTS
        ? monthlyRevenues.filter((p) => p.monthStart === runMonth || p.monthStart === lastMonth)
        : monthlyRevenues;

    const renderTooltip = (_event: unknown, { title }: { title: unknown }) => {
      const point = byMonth.get(titleText(title));
      if (!point) return '';
      const dash = point.valueType === 'FORECAST' ? 'dashed' : 'solid';
      const partial = point.isPartial
        ? `<div style="color:${AXIS_TEXT_COLOR}">${t('forecasts.partialNote')}</div>`
        : '';
      return `<div style="padding:4px 2px;font-size:12px;white-space:nowrap">
        <div style="font-size:14px;font-weight:600;color:${TEXT_COLOR}">${formatRevenue(point.revenue)}</div>
        <div style="display:flex;align-items:center;gap:8px;color:${AXIS_TEXT_COLOR}">
          <span style="width:16px;border-top:2px ${dash} ${SERIES_COLOR}"></span>
          ${valueTypeLabel(point.valueType)} · ${formatMonth(point.monthStart)}
        </div>${partial}</div>`;
    };

    const todayMarks =
      hasToday && lastMonth
        ? [
            {
              // Forecast zone: light tint after today
              type: 'rangeX',
              data: [{ start: todayMonth, end: lastMonth }],
              encode: { x: 'start', x1: 'end' },
              style: { fill: SERIES_COLOR, fillOpacity: 0.04 },
              tooltip: false,
            },
            {
              type: 'lineX',
              data: [{ monthStart: todayMonth }],
              encode: { x: 'monthStart' },
              style: { stroke: TODAY_COLOR, lineWidth: 1 },
              tooltip: false,
              labels: [
                {
                  text: () => `← ${t('forecasts.valueTypeActual')}`,
                  position: 'top',
                  textAlign: 'end',
                  dx: -6,
                  dy: -14,
                  ...LABEL_STYLE,
                },
                {
                  text: () => `${t('forecasts.valueTypeForecast')} →`,
                  position: 'top',
                  textAlign: 'start',
                  dx: 6,
                  dy: -14,
                  ...LABEL_STYLE,
                },
                {
                  text: () => t('forecasts.today', { date: formatDay(today) }),
                  position: 'bottom',
                  textAlign: 'center',
                  dy: -8,
                  fontSize: 11,
                  fontWeight: 600,
                  fill: TODAY_COLOR,
                  stroke: SURFACE_COLOR,
                  lineWidth: 3,
                },
              ],
            },
          ]
        : [];

    return {
      height: CHART_HEIGHT,
      autoFit: true,
      // Room above the plot for the "← actual | forecast →" labels, clear of the end value
      marginTop: 36,
      // Room at both ends so the first and last markers and the end label are not cut off
      insetLeft: 16,
      insetRight: 32,
      legend: false,
      scale: {
        color: { domain: ['ACTUAL', 'FORECAST'], range: [SERIES_COLOR, SERIES_COLOR] },
        x: { domain: months },
        y: { nice: true, domainMin: 0 },
      },
      axis: {
        x: {
          title: false,
          tick: false,
          labelAutoRotate: false,
          labelAutoHide: true,
          labelFormatter: (value: string) => formatMonth(value),
        },
        y: {
          title: false,
          tick: false,
          labelFormatter: (value: number) => formatCompact(value),
          grid: true,
          gridStroke: GRID_COLOR,
          gridStrokeOpacity: 1,
          gridLineDash: [0, 0],
        },
      },
      interaction: { tooltip: { shared: true, render: renderTooltip } },
      children: [
        {
          // Soft fill under the actual months so they stand apart from the forecast
          type: 'area',
          data: actual,
          encode: { x: 'monthStart', y: 'revenue' },
          style: { fill: AREA_FILL },
          tooltip: false,
        },
        ...todayMarks,
        {
          type: 'line',
          data: lineRows,
          encode: { x: 'monthStart', y: 'revenue', color: 'segment' },
          style: {
            lineWidth: 2,
            lineDash: (data: LineRow | LineRow[]) =>
              segmentOf(data) === 'FORECAST' ? FORECAST_DASH : [0, 0],
          },
          tooltip: { title: 'monthStart', items: [{ channel: 'y' }] },
        },
        {
          // Markers with a surface ring; an incomplete month is hollow
          type: 'point',
          data: markedPoints,
          encode: { x: 'monthStart', y: 'revenue', shape: 'point', size: 4 },
          style: {
            fill: (d: ForecastMonthlyRevenueItem) => (d.isPartial ? SURFACE_COLOR : SERIES_COLOR),
            stroke: (d: ForecastMonthlyRevenueItem) => (d.isPartial ? SERIES_COLOR : SURFACE_COLOR),
            lineWidth: 2,
          },
          tooltip: false,
          // One direct label: the last month, where the forecast ends
          labels: [
            {
              text: (d: ForecastMonthlyRevenueItem) =>
                d.monthStart === lastMonth && d.valueType === 'FORECAST'
                  ? formatCompact(d.revenue)
                  : '',
              textAlign: 'end',
              dy: -12,
              fontSize: 12,
              fontWeight: 600,
              fill: TEXT_COLOR,
            },
          ],
        },
      ],
    } as LineConfig;
  }, [monthlyRevenues, asOf, t]);

  return (
    <div role="img" aria-label={t('forecasts.chartAria', { count: monthlyRevenues.length })}>
      <Line {...config} />
    </div>
  );
}
