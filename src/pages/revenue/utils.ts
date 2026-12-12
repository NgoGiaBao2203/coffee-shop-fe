import type { Dayjs } from 'dayjs';
import 'dayjs/locale/vi';

// ALL = every period (no date filter); the others pick one day / week / month / year
export type FilterType = 'ALL' | PeriodType;
export type PeriodType = 'DATE' | 'WEEK' | 'MONTH' | 'YEAR';

const DATE_FORMAT = 'YYYY-MM-DD';

const UNIT_BY_TYPE = {
  DATE: 'day',
  WEEK: 'week',
  MONTH: 'month',
  YEAR: 'year',
} as const;

// e.g. doanh-thu_20261101_20261130.xlsx (same as the BE name)
export function toExportFileName(startDate: string, endDate: string) {
  return `doanh-thu_${startDate.replaceAll('-', '')}_${endDate.replaceAll('-', '')}.xlsx`;
}

// BE only accepts startDate - endDate (yyyy-MM-dd); the `vi` locale makes the week start on Monday
export function toDateRange(type: PeriodType, value: Dayjs) {
  const unit = UNIT_BY_TYPE[type];
  const date = value.locale('vi');
  return {
    startDate: date.startOf(unit).format(DATE_FORMAT),
    endDate: date.endOf(unit).format(DATE_FORMAT),
  };
}
