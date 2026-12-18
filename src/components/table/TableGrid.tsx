import {
  Table,
  Popconfirm,
  Space,
  Pagination,
  Select,
  Empty,
  type TableColumnType,
  type TablePaginationConfig,
} from 'antd';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { DeleteIconButton, EditIconButton } from '@/components/button/ActionIconButtons';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useTableBodyHeight } from '@/hooks/useTableBodyHeight';

/** Extended column type — adds `color` (text color for header + cells) on top of Ant Design's TableColumnType */
export interface AppColumnType<T> extends TableColumnType<T> {
  color?: string;
}

export interface TableGridProps<T extends object> {
  /** Dynamic column definitions — use AppColumnType<T> to set color and width per column */
  readonly columns: AppColumnType<T>[];
  readonly dataSource: T[];
  readonly loading?: boolean;
  readonly rowKey: string | ((record: T) => string);
  /** Custom empty-state text */
  readonly emptyText?: ReactNode;
  /** Called with the row record when the edit button is clicked */
  readonly onEdit?: (record: T) => void;
  /** Called with the row record after the delete popconfirm is confirmed */
  readonly onDelete?: (record: T) => void;
  /** Called with the row record when the delete button is clicked — no built-in confirmation; the caller is responsible for showing a confirmation UI */
  readonly onDeleteClick?: (record: T) => void;
  /** Disables the delete button of a row (e.g. a record the backend refuses to delete) */
  readonly isDeleteDisabled?: (record: T) => boolean;
  /** Tooltip on a disabled delete button explaining why it cannot be deleted */
  readonly getDeleteDisabledReason?: (record: T) => ReactNode;
  /** Extra row action buttons rendered before edit / delete; stop click propagation inside them */
  readonly renderExtraActions?: (record: T) => ReactNode;
  /** Total records count for server-side pagination */
  readonly total?: number;
  /** Current page number (controlled) */
  readonly currentPage?: number;
  /** Current page size (controlled) */
  readonly currentPageSize?: number;
  /** Called when page or page size changes (enables server-side pagination) */
  readonly onPageChange?: (page: number, pageSize: number) => void;
  /** Override auto-computed horizontal scroll width (px). Auto-computed from column widths by default. */
  readonly scrollX?: number | string;
  /** Called when a data row is clicked */
  readonly onRowClick?: (record: T) => void;
  readonly pagination?: TablePaginationConfig | false;
  /** Row density; defaults to antd's `large` so existing pages keep their look */
  readonly size?: 'small' | 'middle' | 'large';
  /** Extra class for a data row, e.g. to mark the row the page is showing details of */
  readonly rowClassName?: (record: T) => string;
}

export function TableGrid<T extends object>({
  columns,
  dataSource,
  loading = false,
  rowKey,
  emptyText,
  onEdit,
  onDelete,
  onDeleteClick,
  isDeleteDisabled,
  getDeleteDisabledReason,
  renderExtraActions,
  total,
  currentPage,
  currentPageSize,
  onPageChange,
  scrollX,
  onRowClick,
  pagination,
  size,
  rowClassName,
}: TableGridProps<T>) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  // Phones: toolbars wrap to more rows, so the body height is measured instead of a fixed calc
  const { wrapperRef, bodyHeight, wrapperStyle } = useTableBodyHeight(isMobile);

  const actionColumn: TableColumnType<T> = {
    key: '_actions',
    title: t('table.actions'),
    width: renderExtraActions ? 130 : 100,
    align: 'center',
    fixed: 'right',
    render: (_, record) => (
      <Space size="small">
        {renderExtraActions?.(record)}
        {onEdit && (
          <EditIconButton
            shape="default"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(record);
            }}
          />
        )}
        {onDeleteClick && (
          <DeleteIconButton
            shape="default"
            disabled={isDeleteDisabled?.(record)}
            disabledReason={getDeleteDisabledReason?.(record)}
            onClick={(e) => {
              e.stopPropagation();
              onDeleteClick(record);
            }}
          />
        )}
        {onDelete && (
          <Popconfirm
            title={t('table.deleteConfirmTitle')}
            description={t('table.deleteConfirmDesc')}
            onConfirm={() => onDelete(record)}
            okText={t('table.deleteOk')}
            cancelText={t('table.deleteCancel')}
            okButtonProps={{ danger: true }}
            placement="topRight"
            onPopupClick={(e) => e.stopPropagation()}
          >
            <DeleteIconButton shape="default" onClick={(e) => e.stopPropagation()} />
          </Popconfirm>
        )}
      </Space>
    ),
  };

  const pageSize = currentPageSize ?? 10;
  const pageSizeOptions = [10, 15, 20];

  const allColumns: AppColumnType<T>[] =
    onEdit || onDelete || onDeleteClick || renderExtraActions
      ? [...columns, actionColumn as AppColumnType<T>]
      : columns;

  // Apply color to header + cells for columns that define it.
  // Phones: unpin columns (e.g. actions fixed to the right) so they do not cover the narrow table
  const processedColumns: TableColumnType<T>[] = allColumns.map((col) => {
    const { color, ...columnProps } = col;
    const rest = isMobile ? { ...columnProps, fixed: undefined } : columnProps;
    if (!color) return rest as TableColumnType<T>;
    return {
      ...rest,
      onHeaderCell: () => ({ style: { color } }),
      onCell: () => ({ style: { color } }),
    } as TableColumnType<T>;
  });

  // Auto-compute scrollX from column widths; fallback 150px per column without explicit width
  const resolvedScrollX: number | string =
    scrollX ??
    allColumns.reduce((sum, col) => {
      if (typeof col.width === 'number') return sum + col.width;
      if (typeof col.width === 'string' && !Number.isNaN(Number(col.width)))
        return sum + Number(col.width);
      return sum + 150;
    }, 0);

  const showCustomPagination = pagination === undefined && (total !== undefined || onPageChange);

  return (
    <div
      ref={wrapperRef}
      className="table-grid-wrapper flex flex-col gap-2 w-full min-w-0"
      style={wrapperStyle}
    >
      <Table<T>
        columns={processedColumns}
        dataSource={dataSource}
        loading={loading}
        rowKey={rowKey}
        pagination={pagination !== undefined ? pagination : false}
        locale={{ emptyText: <Empty description={emptyText} /> }}
        // The table body scrolls on its own so the pagination stays at the bottom of the page
        scroll={{ x: resolvedScrollX, y: bodyHeight ?? 'calc(100vh - 330px)' }}
        onRow={(record) => ({
          onClick: (e) => {
            // Ignore clicks that originate from a button (edit / delete actions)
            if ((e.target as HTMLElement).closest('button')) return;
            onRowClick?.(record);
          },
          className: [onRowClick ? 'cursor-pointer' : '', rowClassName?.(record) ?? '']
            .join(' ')
            .trim(),
        })}
        bordered
        size={size}
      />

      {showCustomPagination && (
        <div className="flex flex-col md:flex-row items-center gap-2 mt-1">
          <span className="hidden md:block md:flex-1" />
          {/* Phones: same numbered pagination as desktop, smaller and with fewer page links */}
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={total}
            size={isMobile ? 'small' : undefined}
            showLessItems={isMobile}
            showSizeChanger={false}
            onChange={(page) => onPageChange?.(page, pageSize)}
          />
          <div className="w-full md:w-auto md:flex-1 flex justify-end">
            <Select
              value={pageSize}
              onChange={(newSize) => onPageChange?.(1, newSize)}
              options={pageSizeOptions.map((s) => ({
                value: s,
                label: `${s} / ${t('table.perPage')}`,
              }))}
              style={{ width: 110 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
