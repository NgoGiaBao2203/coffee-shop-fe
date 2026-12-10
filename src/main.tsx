import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import '@/configs/i18n';
import App from './App.tsx';
// TEMPORARY fake forecast data, on only when .env.development.local sets VITE_FORECAST_MOCK=true;
// remove this line with src/mocks/forecasts/ and that env file
if (import.meta.env.VITE_FORECAST_MOCK === 'true') await import('@/mocks/forecasts/forecastMock');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
