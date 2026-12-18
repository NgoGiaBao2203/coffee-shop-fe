import { Grid } from 'antd';

// Phones: narrower than antd's "md" breakpoint (768px)
export function useIsMobile(): boolean {
  const screens = Grid.useBreakpoint();
  return !screens.md;
}
