import { Form, Input, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { DigitInput } from '@/components/form/DigitInput';
import { cleanWholeNumber } from '@/utils/digitInput';
import type { TableShopOption } from '../types';

const isAllowedTableDescriptionCharacter = (character: string) =>
  /[\p{L}\p{N}\s\-&/(),.']/u.test(character);

interface TableShopFieldProps {
  readonly isOwner: boolean;
  readonly options: TableShopOption[];
  readonly optionsLoading: boolean;
  readonly disabled?: boolean;
}

export function TableNumberField() {
  const { t } = useTranslation();

  return (
    <Form.Item
      name="tableNumber"
      label={t('tables.tableNumber')}
      normalize={cleanWholeNumber}
      rules={[
        {
          validator: (_, value) => {
            if (value === undefined || value === null || value === '') {
              return Promise.reject(new Error(t('tables.tableNumberRequired')));
            }
            const number = Number(value);
            if (Number.isNaN(number) || !Number.isInteger(number) || number < 1) {
              return Promise.reject(new Error(t('tables.tableNumberInvalid')));
            }
            if (number > 9999) {
              return Promise.reject(new Error(t('tables.tableNumberMax')));
            }
            return Promise.resolve();
          },
        },
      ]}
    >
      <DigitInput placeholder={t('tables.tableNumberPlaceholder')} />
    </Form.Item>
  );
}

export function TableDescriptionField() {
  const { t } = useTranslation();

  return (
    <Form.Item
      name="description"
      label={t('tables.description')}
      rules={[
        { max: 255, message: t('responses.EV005') },
        {
          validator: (_, value: string | undefined) => {
            if (!value || Array.from(value).every(isAllowedTableDescriptionCharacter)) {
              return Promise.resolve();
            }
            return Promise.reject(new Error(t('responses.EV007')));
          },
        },
      ]}
    >
      <Input.TextArea
        rows={2}
        maxLength={255}
        showCount
        placeholder={t('tables.descriptionPlaceholder')}
      />
    </Form.Item>
  );
}

export function TableStatusField() {
  const { t } = useTranslation();

  return (
    <Form.Item name="status" label={t('tables.status')} rules={[{ required: true }]}>
      <Select
        options={[
          { value: 1, label: t('tables.statusOptions.available') },
          { value: 2, label: t('tables.statusOptions.occupied') },
          { value: 3, label: t('tables.statusOptions.reserved') },
        ]}
      />
    </Form.Item>
  );
}

export function TableShopField({
  isOwner,
  options,
  optionsLoading,
  disabled = false,
}: TableShopFieldProps) {
  const { t } = useTranslation();

  if (!isOwner) {
    return (
      <Form.Item name="shopId" hidden>
        <Input />
      </Form.Item>
    );
  }

  return (
    <Form.Item
      name="shopId"
      label={t('tables.shopName')}
      rules={[{ required: true, message: t('tables.shopRequired') }]}
    >
      <Select
        disabled={disabled}
        options={options}
        loading={optionsLoading}
        showSearch={{ optionFilterProp: 'label' }}
      />
    </Form.Item>
  );
}
