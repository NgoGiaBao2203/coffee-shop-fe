import { ConfigProvider, Drawer, type MenuProps } from 'antd';
import { NavMenu } from './NavMenu';

interface Props {
  readonly open: boolean;
  readonly title: string;
  readonly items: MenuProps['items'];
  readonly onClose: () => void;
}

// Taller rows so menu items are easy to tap with a finger
const TOUCH_MENU_THEME = { components: { Menu: { itemHeight: 48 } } };

// Phone navigation: the sidebar is hidden and the menu slides in from the left
export function MobileNavDrawer({ open, title, items, onClose }: Props) {
  return (
    <Drawer
      open={open}
      title={title}
      placement="left"
      size={280}
      onClose={onClose}
      styles={{ body: { padding: 0 } }}
    >
      <ConfigProvider theme={TOUCH_MENU_THEME}>
        <NavMenu items={items} onNavigate={onClose} />
      </ConfigProvider>
    </Drawer>
  );
}
