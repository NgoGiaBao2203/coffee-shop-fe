import { useState } from 'react';
import { Button, Layout, Typography } from 'antd';
import {
  CoffeeOutlined,
  FileTextOutlined,
  AppstoreOutlined,
  LineChartOutlined,
  FundOutlined,
  TeamOutlined,
  ShopOutlined,
  TableOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SideBar } from '@/components/side-bar/SideBar';
import { MobileNavDrawer } from '@/components/side-bar/MobileNavDrawer';
import { ProfileDropdown } from '@/components/profile/ProfileDropdown';
import { useNavItems } from '@/permission/useNavItems';
import { ROLES } from '@/permission/roles';
import { useAppSelector } from '@/store/hooks';
import { useIsMobile } from '@/hooks/useIsMobile';

const { Header, Content } = Layout;

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  // Phones hide the sidebar and open the menu in a drawer instead
  const isMobile = useIsMobile();
  const { t } = useTranslation();
  const profile = useAppSelector((state) => state.auth.profile);
  // OWNER sees the chain name; MANAGER / STAFF see the shop they are assigned to
  const shopName = profile?.roleName === ROLES.OWNER ? null : profile?.shopName;
  const chainName = collapsed ? t('common.appNameShort') : t('common.appName');

  const NAV_ITEMS = [
    { key: '/drinks', label: t('sidebar.drinks'), icon: <CoffeeOutlined /> },
    { key: '/invoices', label: t('sidebar.invoices'), icon: <FileTextOutlined /> },
    { key: '/categories', label: t('sidebar.categories'), icon: <AppstoreOutlined /> },
    { key: '/tables', label: t('sidebar.tables'), icon: <TableOutlined /> },
    { key: '/revenue', label: t('sidebar.revenues'), icon: <LineChartOutlined /> },
    { key: '/staff', label: t('sidebar.staffs'), icon: <TeamOutlined /> },
    { key: '/shop', label: t('sidebar.shops'), icon: <ShopOutlined /> },
    { key: '/forecasts', label: t('sidebar.forecasts'), icon: <FundOutlined /> },
  ];

  const navItems = useNavItems(NAV_ITEMS);

  return (
    <Layout className="h-dvh overflow-hidden">
      <Header
        className="flex items-center justify-between gap-3 px-3! md:px-8! sticky! top-0 z-10"
        style={{
          background: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
          boxShadow: '0 2px 16px rgba(0,0,0,0.4)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {isMobile && (
            <Button
              type="text"
              aria-label={t('sidebar.openMenu')}
              icon={<MenuOutlined className="text-xl text-white!" />}
              onClick={() => setShowMobileNav(true)}
              size="large"
              className="-ml-2 shrink-0 hover:bg-white/10!"
            />
          )}
          <Typography.Title
            level={4}
            className="text-white! mb-0! min-w-0 truncate text-lg! md:text-xl! tracking-wide"
          >
            {shopName || chainName}
          </Typography.Title>
        </div>
        <ProfileDropdown />
      </Header>

      <Layout>
        {isMobile ? (
          <MobileNavDrawer
            open={showMobileNav}
            title={shopName || t('common.appName')}
            items={navItems}
            onClose={() => setShowMobileNav(false)}
          />
        ) : (
          <SideBar
            items={navItems}
            collapsed={collapsed}
            onCollapse={setCollapsed}
            onBreakpoint={(broken) => setCollapsed(broken)}
          />
        )}

        <Layout>
          <Content
            className="p-3 md:p-4 overflow-hidden"
            // Phones scroll the whole page, so content below the table (pagination) stays reachable
            style={{ height: 'calc(100dvh - 64px)', overflowY: isMobile ? 'auto' : 'hidden' }}
          >
            <Outlet />
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
}
