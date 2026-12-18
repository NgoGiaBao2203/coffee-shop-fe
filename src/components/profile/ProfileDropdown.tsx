import { cloneElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Divider, Dropdown, theme, type MenuProps } from 'antd';
import { LockOutlined, LogoutOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '@/store/hooks';
import { useLogout } from '@/store/useLogout';
import { useChangePassword } from '@/hooks/useChangePassword';
import { ChangePasswordModal } from './ChangePasswordModal';
import { ProfileAvatar } from './ProfileAvatar';
import { ProfileInfoCard } from './ProfileInfoCard';

export function ProfileDropdown() {
  const { t } = useTranslation();
  const { logout } = useLogout();
  const profile = useAppSelector((state) => state.auth.profile);
  const {
    showChangePasswordModal,
    changePasswordLoading,
    handleOpenChangePassword,
    handleCloseChangePassword,
    handleChangePassword,
  } = useChangePassword();

  const { token } = theme.useToken();

  const popupStyle: CSSProperties = {
    background: token.colorBgElevated,
    borderRadius: token.borderRadiusLG,
    boxShadow: token.boxShadowSecondary,
  };

  // The info card sits above the menu, outside it, so antd does not style it as a group title
  const renderPopup = (menu: ReactNode) => (
    <div style={popupStyle}>
      <div className="px-4 pt-4 pb-3">
        <ProfileInfoCard profile={profile} />
      </div>
      <Divider className="m-0!" />
      {cloneElement(menu as ReactElement<{ style: CSSProperties }>, {
        style: { boxShadow: 'none' },
      })}
    </div>
  );

  const items: MenuProps['items'] = [
    {
      key: 'change-password',
      icon: <LockOutlined />,
      label: t('profile.changePassword'),
      onClick: handleOpenChangePassword,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: t('profile.logout'),
      danger: true,
      onClick: logout,
    },
  ];

  return (
    <>
      <Dropdown
        menu={{ items }}
        popupRender={renderPopup}
        trigger={['click']}
        placement="bottomRight"
      >
        <div className="flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full p-1 leading-none transition-colors hover:bg-white/10 sm:pr-3">
          <ProfileAvatar />
          <span className="hidden sm:inline text-white font-medium">
            {profile?.fullName || profile?.username}
          </span>
        </div>
      </Dropdown>

      <ChangePasswordModal
        open={showChangePasswordModal}
        onClose={handleCloseChangePassword}
        onSubmit={handleChangePassword}
        loading={changePasswordLoading}
      />
    </>
  );
}
