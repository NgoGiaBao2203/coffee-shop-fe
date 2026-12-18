import { useTranslation } from 'react-i18next';
import { PlusOutlined } from '@ant-design/icons';
import { ToolbarButton } from './ToolbarButton';

interface CreateButtonProps {
  readonly onClick: () => void;
  readonly className?: string;
}

// Primary "Create" button shown in a page header to open the create modal (icon only on phones)
export function CreateButton({ onClick, className }: CreateButtonProps) {
  const { t } = useTranslation();

  return (
    <ToolbarButton
      type="primary"
      icon={<PlusOutlined />}
      onClick={onClick}
      label={t('form.create')}
      className={className}
    />
  );
}
