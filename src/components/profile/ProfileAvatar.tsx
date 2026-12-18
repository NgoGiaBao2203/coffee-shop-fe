import { Avatar } from 'antd';
import { UserOutlined } from '@ant-design/icons';

interface Props {
  readonly size?: number;
}

export function ProfileAvatar({ size }: Props) {
  return (
    <Avatar
      size={size}
      icon={<UserOutlined />}
      style={{
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        boxShadow: '0 0 0 2px rgba(139,92,246,0.3)',
        flexShrink: 0,
      }}
    />
  );
}
