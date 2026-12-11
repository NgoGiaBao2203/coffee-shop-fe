import type { ForecastRunError } from './types';

// Fixed errorMessage texts the AI service writes on a failed run, keyed by the code used in vn.json
export const RUN_ERROR: Record<Exclude<ForecastRunError, 'UNKNOWN'>, string> = {
  NO_SALES: 'No paid sales found for any active drink',
  TRAINING_FAILED: 'Training failed, see service logs',
  INTERRUPTED: 'Interrupted',
};

// While a run is RUNNING the status is fetched again this often, so the page updates by itself
export const STATUS_POLL_MS = 15_000;

// Look of the forecast chart, its legend and the chart box
// One series in one hue (checked with the dataviz palette validator against the white surface)
export const SERIES_COLOR = '#1677ff';
export const SURFACE_COLOR = '#ffffff';
export const GRID_COLOR = '#f0f0f0';
export const AXIS_TEXT_COLOR = 'rgba(0, 0, 0, 0.45)';
export const TEXT_COLOR = 'rgba(0, 0, 0, 0.88)';
export const TODAY_COLOR = 'rgba(0, 0, 0, 0.65)';
export const CHART_HEIGHT = 300;
export const FORECAST_DASH = [6, 5];
// Light tint of the antd primary color, faded out on the chart box when it switches drink
export const CHART_FLASH_COLOR = '#e6f4ff';
