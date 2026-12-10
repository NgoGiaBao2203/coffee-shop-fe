import type { ReactNode } from 'react';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { formatChangePct } from '../utils';

interface ForecastChangeTextProps {
  // Percent change, null when there is nothing to compare with
  readonly value: number | null;
  // Grey text after the percent, e.g. what the change is measured against
  readonly suffix?: string;
}

// Signed percent with an arrow, so a rise or a drop is never told by color alone
export function ForecastChangeText({ value, suffix }: ForecastChangeTextProps) {
  if (value === null) return <span className="text-gray-400">—</span>;

  let toneClass = '';
  let icon: ReactNode = null;
  if (value > 0) {
    toneClass = 'text-green-600';
    icon = <ArrowUpOutlined />;
  } else if (value < 0) {
    toneClass = 'text-red-600';
    icon = <ArrowDownOutlined />;
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className={`inline-flex items-center gap-1 tabular-nums ${toneClass}`}>
        {icon}
        {formatChangePct(value)}
      </span>
      {suffix && <span className="text-gray-500">{suffix}</span>}
    </span>
  );
}
