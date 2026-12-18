import { Menu, Typography, type MenuProps } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface Props {
  readonly items: MenuProps['items'];
  readonly collapsed?: boolean;
  // Called after a page is chosen, e.g. to close the mobile drawer
  readonly onNavigate?: () => void;
}

// Menu + footer shared by the desktop Sider and the mobile Drawer
export function NavMenu({ items, collapsed = false, onNavigate }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
    onNavigate?.();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={items}
        onClick={handleClick}
        className="flex-1 overflow-auto border-r-0"
      />
      {!collapsed && (
        <div className="px-4 py-3 border-t border-gray-100">
          <Typography.Text className="text-gray-400 text-xs block text-center">
            &copy; {new Date().getFullYear()} {t('common.systemName')}
          </Typography.Text>
        </div>
      )}
    </div>
  );
}
