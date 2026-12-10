import { useEffect, useRef } from 'react';
import { CHART_FLASH_COLOR } from '../constants';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The drink table sits under the chart: keep the chart in sight when a drink is picked there
export function useForecastChartFocus(selectedKey: string | null) {
  // The page box is the scroll container (the layout content does not scroll)
  const pageRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  // Compared with the previous key, not a "first render" flag, so StrictMode's second run
  // and the first load do not flash
  const previousKey = useRef(selectedKey);

  // Flash the chart box once whenever it switches between a drink and all drinks
  useEffect(() => {
    if (previousKey.current === selectedKey) return;
    previousKey.current = selectedKey;
    if (prefersReducedMotion()) return;
    chartRef.current?.animate(
      [{ backgroundColor: CHART_FLASH_COLOR }, { backgroundColor: 'transparent' }],
      { duration: 1000, easing: 'ease-out' },
    );
  }, [selectedKey]);

  // Scroll up to the chart only when it is above the visible part of the page
  const revealChart = () => {
    const page = pageRef.current;
    const chart = chartRef.current;
    if (!page || !chart) return;
    if (chart.getBoundingClientRect().top >= page.getBoundingClientRect().top) return;
    chart.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  return { pageRef, chartRef, revealChart };
}
