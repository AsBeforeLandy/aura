import React, { forwardRef, useCallback, useMemo, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronDown, ChevronUp } from '@aura-react-comp/icons';
import { Checkbox } from '../checkbox';
import { Empty } from '../empty';
import { Spin } from '../spin';
import { Pagination, type PaginationProps } from '../pagination';
import { formatLocaleMessage, useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import {
  computeSelectionSummary,
  getNextSortOrder,
  paginateTableData,
  resolveRowKey,
  sortTableData,
  toggleSelectAllRows,
  toggleSingleRowSelection,
  type SelectableRowMeta,
  type TableSortOrder,
} from './utils';
import './index.less';

/** 表格尺寸 */
export type TableSize = 'sm' | 'md' | 'lg';

/** 表格列定义 */
export interface TableColumn<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 列唯一标识 */
  key: string;
  /** 列标题 */
  title: React.ReactNode;
  /** 列数据在记录对象中对应的字段名 */
  dataIndex?: keyof T | string;
  /** 列宽 */
  width?: number | string;
  /**
   * 单元格对齐方式
   * @default 'left'
   */
  align?: 'left' | 'center' | 'right';
  /** 自定义单元格渲染函数 */
  render?: (value: unknown, record: T, index: number) => React.ReactNode;
  /** 排序开关或自定义比较函数 */
  sorter?: boolean | ((a: T, b: T) => number);
  /**
   * 单元格文本过长时是否单行省略
   * @default false
   */
  ellipsis?: boolean;
}

/** 表格行选择配置 */
export interface TableRowSelection<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 受控选中行 key 列表 */
  selectedRowKeys?: React.Key[];
  /** 非受控默认选中行 key 列表 */
  defaultSelectedRowKeys?: React.Key[];
  /** 选中行变化回调 */
  onChange?: (keys: React.Key[], rows: T[]) => void;
  /** 自定义每行复选框属性（支持按行禁用） */
  getCheckboxProps?: (record: T) => { disabled?: boolean };
}

/** 表格滚动配置 */
export interface TableScroll {
  /** 表格最小横向宽度，超出容器时出现横向滚动 */
  x?: number | string;
  /** 表体最大纵向高度，超出时出现纵向滚动 */
  y?: number | string;
}

/** 表格分页配置（total 可省略，缺省自动使用 dataSource 长度） */
export type TablePaginationConfig = Omit<PaginationProps, 'total'> & {
  /** 数据总条数（缺省取 dataSource.length） */
  total?: number;
};

/** 表格组件属性 */
export interface TableProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 列配置数组 */
  columns: TableColumn<T>[];
  /**
   * 数据源数组
   * @default []
   */
  dataSource?: T[];
  /**
   * 行唯一 key 字段名或提取函数（缺省依次取 'key' / 'id' / 行索引）
   */
  rowKey?: keyof T | ((record: T, index: number) => React.Key);
  /**
   * 表格密度尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: TableSize;
  /**
   * 是否展示外边框与列边框
   * @default false
   */
  bordered?: boolean;
  /**
   * 是否启用隔行斑马纹背景
   * @default false
   */
  striped?: boolean;
  /**
   * 是否固定表头（sticky 吸顶）
   * @default false
   */
  sticky?: boolean;
  /**
   * 是否展示加载遮罩
   * @default false
   */
  loading?: boolean;
  /** 空数据时的占位文案或节点 */
  emptyText?: React.ReactNode;
  /** 行选择配置 */
  rowSelection?: TableRowSelection<T>;
  /** 分页配置，传 false 关闭分页 */
  pagination?: false | TablePaginationConfig;
  /** 自定义行属性（支持绑定点击事件、自定义类名与样式） */
  onRow?: (
    record: T,
    index: number,
  ) => React.HTMLAttributes<HTMLTableRowElement>;
  /** 滚动区域宽高配置 */
  scroll?: TableScroll;
  /** 表格语义标题（渲染为 <caption>） */
  caption?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

interface SortState {
  columnKey: string | null;
  order: TableSortOrder;
}

/** 解析单元格的文本提示（用于 ellipsis 场景） */
function getEllipsisTitle(value: unknown): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  return undefined;
}

function TableInner<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  {
    columns,
    dataSource = [],
    rowKey,
    size,
    bordered = false,
    striped = false,
    sticky = false,
    loading = false,
    emptyText,
    rowSelection,
    pagination,
    onRow,
    scroll,
    caption,
    className,
    style,
  }: TableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
): React.ReactElement {
  const locale = useLocale();
  const configSize = useComponentSize();
  const resolvedSize = size ?? configSize ?? 'md';

  // ── 排序状态 ─────────────────────────────────────────────
  const [sortState, setSortState] = useState<SortState>({
    columnKey: null,
    order: null,
  });

  const activeSortColumn = useMemo(
    () => columns.find((col) => col.key === sortState.columnKey),
    [columns, sortState.columnKey],
  );

  const sortedData = useMemo(
    () => sortTableData(dataSource, activeSortColumn, sortState.order),
    [dataSource, activeSortColumn, sortState.order],
  );

  const handleSortClick = useCallback((columnKey: string) => {
    setSortState((prev) => {
      if (prev.columnKey !== columnKey) {
        return { columnKey, order: 'ascend' };
      }
      const nextOrder = getNextSortOrder(prev.order);
      return {
        columnKey: nextOrder ? columnKey : null,
        order: nextOrder,
      };
    });
  }, []);

  // ── 分页状态 ─────────────────────────────────────────────
  const paginationConfig =
    pagination && typeof pagination === 'object' ? pagination : null;

  const [internalPage, setInternalPage] = useState(
    paginationConfig?.defaultCurrent ?? 1,
  );
  const [internalPageSize, setInternalPageSize] = useState(
    paginationConfig?.pageSize ?? 10,
  );

  const isPageControlled = paginationConfig?.current !== undefined;
  const isPageSizeControlled = paginationConfig?.pageSize !== undefined;
  const resolvedPageSize = isPageSizeControlled
    ? (paginationConfig?.pageSize ?? 10)
    : internalPageSize;
  const resolvedTotal = paginationConfig?.total ?? sortedData.length;
  const totalPages = Math.max(
    1,
    Math.ceil(resolvedTotal / Math.max(1, resolvedPageSize)),
  );
  const rawPage = isPageControlled
    ? (paginationConfig?.current ?? 1)
    : internalPage;
  const resolvedPage = Math.max(1, Math.min(rawPage, totalPages));

  const displayData = useMemo(() => {
    if (!paginationConfig) return sortedData;
    // 若调用方传入了大于当前数组长度的 total，视为服务端分页，避免二次切片
    if (
      paginationConfig.total !== undefined &&
      paginationConfig.total > sortedData.length
    ) {
      return sortedData;
    }
    return paginateTableData(sortedData, resolvedPage, resolvedPageSize);
  }, [paginationConfig, sortedData, resolvedPage, resolvedPageSize]);

  const handlePaginationChange = useCallback(
    (nextPage: number, nextSize: number) => {
      if (!isPageControlled) {
        setInternalPage(nextPage);
      }
      if (!isPageSizeControlled) {
        setInternalPageSize(nextSize);
      }
      paginationConfig?.onChange?.(nextPage, nextSize);
    },
    [isPageControlled, isPageSizeControlled, paginationConfig],
  );

  // ── 行选择状态 ───────────────────────────────────────────
  const isSelectionControlled = rowSelection?.selectedRowKeys !== undefined;
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<React.Key[]>(
    () => rowSelection?.defaultSelectedRowKeys ?? [],
  );
  const selectedRowKeys = useMemo(
    () =>
      isSelectionControlled
        ? (rowSelection?.selectedRowKeys ?? [])
        : internalSelectedKeys,
    [
      isSelectionControlled,
      rowSelection?.selectedRowKeys,
      internalSelectedKeys,
    ],
  );
  const selectedKeySet = useMemo(
    () => new Set<React.Key>(selectedRowKeys),
    [selectedRowKeys],
  );

  // 全量行元信息（用于在切换选择时准确回传对应的 rows 数组）
  const allRowMetas = useMemo<SelectableRowMeta<T>[]>(() => {
    if (!rowSelection) return [];
    return sortedData.map((record, idx) => ({
      key: resolveRowKey(record, idx, rowKey),
      record,
      disabled: Boolean(rowSelection.getCheckboxProps?.(record)?.disabled),
    }));
  }, [rowSelection, sortedData, rowKey]);

  // 当前可见页行元信息（用于计算全选 / 半选状态）
  const visibleRowMetas = useMemo<SelectableRowMeta<T>[]>(() => {
    return displayData.map((record, idx) => ({
      key: resolveRowKey(record, idx, rowKey),
      record,
      disabled: Boolean(rowSelection?.getCheckboxProps?.(record)?.disabled),
    }));
  }, [displayData, rowKey, rowSelection]);

  const selectionSummary = useMemo(
    () => computeSelectionSummary(visibleRowMetas, selectedKeySet),
    [visibleRowMetas, selectedKeySet],
  );

  const commitSelection = useCallback(
    (keys: React.Key[], rows: T[]) => {
      if (!isSelectionControlled) {
        setInternalSelectedKeys(keys);
      }
      rowSelection?.onChange?.(keys, rows);
    },
    [isSelectionControlled, rowSelection],
  );

  const handleSelectAllChange = useCallback(() => {
    if (!rowSelection) return;
    // 仅对当前可见页内的可选行执行全选 / 取消全选，并基于全量元信息构建 rows
    const targetSelectAll = !selectionSummary.allSelected;
    const { keys } = toggleSelectAllRows(
      visibleRowMetas,
      selectedRowKeys,
      targetSelectAll,
    );
    const keySet = new Set(keys);
    const rows = allRowMetas
      .filter((item) => keySet.has(item.key))
      .map((item) => item.record);
    commitSelection(keys, rows);
  }, [
    rowSelection,
    selectionSummary.allSelected,
    visibleRowMetas,
    selectedRowKeys,
    allRowMetas,
    commitSelection,
  ]);

  const handleRowSelectChange = useCallback(
    (key: React.Key, checked: boolean) => {
      if (!rowSelection) return;
      const { keys, rows } = toggleSingleRowSelection(
        allRowMetas,
        selectedRowKeys,
        key,
        checked,
      );
      commitSelection(keys, rows);
    },
    [rowSelection, allRowMetas, selectedRowKeys, commitSelection],
  );

  // ── 样式类名与内联样式 ───────────────────────────────────
  const rootCls = classNames(
    prefixCls('table'),
    prefixCls(`table-${resolvedSize}`),
    bordered && prefixCls('table-bordered'),
    striped && prefixCls('table-striped'),
    className,
  );

  const containerStyle: React.CSSProperties | undefined =
    scroll?.y !== undefined
      ? { maxHeight: scroll.y, overflowY: 'auto' }
      : undefined;

  const tableStyle: React.CSSProperties | undefined =
    scroll?.x !== undefined ? { minWidth: scroll.x } : undefined;

  const isHeaderSticky = sticky || scroll?.y !== undefined;
  const totalColCount = columns.length + (rowSelection ? 1 : 0);
  const checkboxSize = resolvedSize === 'lg' ? 'md' : 'sm';

  return (
    <div ref={ref} className={rootCls} style={style}>
      <Spin spinning={loading}>
        <div className={prefixCls('table-container')} style={containerStyle}>
          <table className={prefixCls('table-element')} style={tableStyle}>
            {caption !== undefined && caption !== null && (
              <caption className={prefixCls('table-caption')}>
                {caption}
              </caption>
            )}
            <thead
              className={classNames(
                prefixCls('table-thead'),
                isHeaderSticky && prefixCls('table-thead-sticky'),
              )}
            >
              <tr className={prefixCls('table-row')}>
                {rowSelection && (
                  <th
                    scope="col"
                    className={classNames(
                      prefixCls('table-cell'),
                      prefixCls('table-selection-cell'),
                    )}
                  >
                    <Checkbox
                      size={checkboxSize}
                      checked={selectionSummary.allSelected}
                      indeterminate={selectionSummary.indeterminate}
                      disabled={selectionSummary.selectableCount === 0}
                      aria-label={locale.Table.selectAllAriaLabel}
                      onChange={handleSelectAllChange}
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const isSortable = Boolean(col.sorter);
                  const currentOrder: TableSortOrder =
                    sortState.columnKey === col.key ? sortState.order : null;
                  const ariaSort:
                    'ascending' | 'descending' | 'none' | undefined = isSortable
                    ? currentOrder === 'ascend'
                      ? 'ascending'
                      : currentOrder === 'descend'
                        ? 'descending'
                        : 'none'
                    : undefined;

                  const nextOrder = getNextSortOrder(currentOrder);
                  const actionHint =
                    nextOrder === 'ascend'
                      ? locale.Table.sortAscAriaLabel
                      : nextOrder === 'descend'
                        ? locale.Table.sortDescAriaLabel
                        : locale.Table.cancelSortAriaLabel;
                  const sortAriaLabel =
                    typeof col.title === 'string'
                      ? `${col.title} ${actionHint}`
                      : actionHint;

                  const thStyle: React.CSSProperties = {};
                  if (col.width !== undefined) thStyle.width = col.width;
                  if (col.align) thStyle.textAlign = col.align;

                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      style={thStyle}
                      className={classNames(
                        prefixCls('table-cell'),
                        prefixCls('table-header-cell'),
                        isSortable && prefixCls('table-column-sortable'),
                        col.ellipsis && prefixCls('table-cell-ellipsis'),
                      )}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          className={prefixCls('table-sort-btn')}
                          aria-label={sortAriaLabel}
                          onClick={() => handleSortClick(col.key)}
                        >
                          <span className={prefixCls('table-sort-title')}>
                            {col.title}
                          </span>
                          <span
                            className={prefixCls('table-sort-icons')}
                            aria-hidden="true"
                          >
                            <ChevronUp
                              size={10}
                              className={classNames(
                                prefixCls('table-sort-icon'),
                                currentOrder === 'ascend' &&
                                  prefixCls('table-sort-icon-active'),
                              )}
                            />
                            <ChevronDown
                              size={10}
                              className={classNames(
                                prefixCls('table-sort-icon'),
                                currentOrder === 'descend' &&
                                  prefixCls('table-sort-icon-active'),
                              )}
                            />
                          </span>
                        </button>
                      ) : (
                        col.title
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className={prefixCls('table-tbody')}>
              {displayData.length === 0 ? (
                <tr className={prefixCls('table-empty-row')}>
                  <td
                    colSpan={Math.max(1, totalColCount)}
                    className={prefixCls('table-empty-cell')}
                  >
                    <Empty
                      description={
                        emptyText !== undefined
                          ? emptyText
                          : locale.Table.emptyText
                      }
                    />
                  </td>
                </tr>
              ) : (
                displayData.map((record, rowIndex) => {
                  const key = resolveRowKey(record, rowIndex, rowKey);
                  const isRowSelected = rowSelection
                    ? selectedKeySet.has(key)
                    : false;
                  const checkboxDisabled = Boolean(
                    rowSelection?.getCheckboxProps?.(record)?.disabled,
                  );
                  const customRowProps = onRow?.(record, rowIndex);
                  const {
                    className: rowClassName,
                    style: rowStyle,
                    ...restRowProps
                  } = customRowProps ?? {};

                  return (
                    <tr
                      key={String(key)}
                      {...restRowProps}
                      style={rowStyle}
                      className={classNames(
                        prefixCls('table-row'),
                        isRowSelected && prefixCls('table-row-selected'),
                        rowClassName,
                      )}
                    >
                      {rowSelection && (
                        <td
                          className={classNames(
                            prefixCls('table-cell'),
                            prefixCls('table-selection-cell'),
                          )}
                        >
                          <Checkbox
                            size={checkboxSize}
                            checked={isRowSelected}
                            disabled={checkboxDisabled}
                            aria-label={formatLocaleMessage(
                              locale.Table.selectRowAriaLabel,
                              { index: rowIndex + 1 },
                            )}
                            onChange={(e) =>
                              handleRowSelectChange(key, e.target.checked)
                            }
                          />
                        </td>
                      )}
                      {columns.map((col) => {
                        const fieldKey = (col.dataIndex ?? col.key) as string;
                        const rawValue = record[fieldKey];
                        const content = col.render
                          ? col.render(rawValue, record, rowIndex)
                          : (rawValue as React.ReactNode);

                        const tdStyle: React.CSSProperties = {};
                        if (col.width !== undefined) tdStyle.width = col.width;
                        if (col.align) tdStyle.textAlign = col.align;

                        return (
                          <td
                            key={col.key}
                            style={tdStyle}
                            title={
                              col.ellipsis
                                ? getEllipsisTitle(rawValue)
                                : undefined
                            }
                            className={classNames(
                              prefixCls('table-cell'),
                              col.ellipsis && prefixCls('table-cell-ellipsis'),
                            )}
                          >
                            {content}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Spin>

      {paginationConfig && (
        <div className={prefixCls('table-pagination')}>
          <Pagination
            size={resolvedSize === 'sm' ? 'sm' : 'md'}
            {...paginationConfig}
            current={resolvedPage}
            pageSize={resolvedPageSize}
            total={resolvedTotal}
            onChange={handlePaginationChange}
          />
        </div>
      )}
    </div>
  );
}

/** 轻量数据表格组件（支持排序、行选择、分页、加载与空态） */
export const Table = forwardRef(TableInner) as (<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  props: TableProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement) & { displayName?: string };

Table.displayName = 'Table';

export type { TableSortOrder } from './utils';
