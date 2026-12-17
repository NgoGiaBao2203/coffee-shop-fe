export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL as string,
  ENABLE_MOCK: import.meta.env.VITE_ENABLE_MOCK === 'true',
};
