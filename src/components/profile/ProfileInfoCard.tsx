import { Fragment, type ReactNode } from 'react';
import { Flex, Tag, Typography } from 'antd';
import { MailOutlined, PhoneOutlined, ShopOutlined, UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { UserProfile } from '@/pages/login/types';
import { ROLES } from '@/permission/roles';
import { ProfileAvatar } from './ProfileAvatar';

const { Text } = Typography;

interface Props {
  readonly profile: UserProfile | null;
}

interface InfoRow {
  key: string;
  icon: ReactNode;
  label: string;
  value: string | null | undefined;
}

export function ProfileInfoCard({ profile }: Props) {
  const { t } = useTranslation();
  // OWNER manages the whole chain, so only MANAGER / STAFF have a shop to show
  const shopName = profile?.roleName === ROLES.OWNER ? null : profile?.shopName;

  const rows: InfoRow[] = [
    {
      key: 'username',
      icon: <UserOutlined />,
      label: t('profile.username'),
      value: profile?.username,
    },
    { key: 'email', icon: <MailOutlined />, label: t('profile.email'), value: profile?.email },
    {
      key: 'phoneNumber',
      icon: <PhoneOutlined />,
      label: t('profile.phoneNumber'),
      value: profile?.phoneNumber,
    },
    { key: 'shopName', icon: <ShopOutlined />, label: t('profile.shopName'), value: shopName },
  ];

  return (
    <Flex vertical gap={12} className="min-w-64 max-w-80">
      <Flex align="center" gap={12}>
        <ProfileAvatar size={44} />
        <Flex vertical align="flex-start" gap={4} className="min-w-0">
          <Text strong className="text-base! leading-tight! text-gray-900!" ellipsis>
            {profile?.fullName || profile?.username}
          </Text>
          <Tag color="blue" className="me-0!">
            {profile?.roleName}
          </Tag>
        </Flex>
      </Flex>

      <div className="grid grid-cols-[16px_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 text-[13px]">
        {rows
          .filter((row) => row.value)
          .map((row) => (
            <Fragment key={row.key}>
              <span className="flex text-gray-500">{row.icon}</span>
              <span className="font-semibold text-gray-800">{row.label}</span>
              <Text className="text-gray-700!" ellipsis={{ tooltip: row.value }}>
                {row.value}
              </Text>
            </Fragment>
          ))}
      </div>
    </Flex>
  );
}
