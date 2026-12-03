import React, { forwardRef, useCallback, useMemo, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
} from '@aura-react-comp/icons';
import { Checkbox } from '../checkbox';
import { Radio } from '../radio';
import { Empty } from '../empty';
import { Spin } from '../spin';
import { Pagination } from '../pagination';
import { formatLocaleMessage, useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import { FilterDropdown } from './FilterDropdown';
import { TableSummary, type TableSummaryComponent } from './Summary';
import type {
  TableColumn,
  TableFilterValue,
  TablePaginationConfig,
  TablePaginationPosition,
  TableProps,
  TableSorterResult,
  TableSortOrder,
} from './types';
import {
  buildHeaderRows,
  collectAllExpandableKeys,
  collectAllRecords,
  computeSelectionSummary,
  computeStickyOffsets,
  filterTableData,
  flattenColumns,
  flattenTreeData,
  getCellValue,
  getNextSortOrder,
  getSorterMultiple,
  hasTreeChildren,
  normalizeFixed,
  paginateTableData,
  resolveColumnKey,
  resolveRowKey,
  sortTableDataMulti,
  toggleSelectAllRows,
  toggleSingleRowSelection,
  type SelectableRowMeta,
  type SortEntry,
  type StickyOffsetInfo,
  type TableRowKey,
} from './utils';
import './index.less';

/** 解析单元格的文本提示（用于 ellipsis 场景） */
function getEllipsisTitle(value: unknown): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  return undefined;
}

/** 构造固定列的粘性定位样式与类名 */
function getStickyProps(info: StickyOffsetInfo | undefined): {
  style: React.CSSProperties;
  className: string | false | undefined;
} {
  if (!info || !info.fixed) {
    return { style: {}, className: undefined };
  }
  const style: React.CSSProperties =
    info.fixed === 'left'
      ? { left: info.offset ?? 0 }
      : { right: info.offset ?? 0 };
  const className = classNames(
    prefixCls('table-cell-fix'),
    info.fixed === 'left'
      ? prefixCls('table-cell-fix-left')
      : prefixCls('table-cell-fix-right'),
    info.isLastLeft && prefixCls('table-cell-fix-left-last'),
    info.isFirstRight && prefixCls('table-cell-fix-right-first'),
  );
  return { style, className };
}

/** 根据排序状态组装传递给 onChange 的 sorter 参数 */
function buildSorterResult<T extends Record<string, unknown>>(
  leafColumns: readonly TableColumn<T>[],
  entries: readonly SortEntry[],
  lastTriggeredKey?: string,
): TableSorterResult<T> | TableSorterResult<T>[] {
  const colMap = new Map<string, TableColumn<T>>();
  leafColumns.forEach((col, idx) => {
    colMap.set(resolveColumnKey(col, idx), col);
  });

  const isMulti = leafColumns.some((col) => getSorterMultiple(col.sorter) > 0);
  if (isMulti && entries.length > 1) {
    return entries.map((entry) => {
      const column = colMap.get(entry.columnKey);
      return {
        column,
        order: entry.order,
        field: column?.dataIndex,
        columnKey: entry.columnKey,
      };
    });
  }

  const target =
    entries.find((e) => e.columnKey === lastTriggeredKey) ?? entries[0];
  if (!target) {
    const col = lastTriggeredKey ? colMap.get(lastTriggeredKey) : undefined;
    return {
      column: col,
      order: null,
      field: col?.dataIndex,
      columnKey: lastTriggeredKey,
    };
  }
  const column = colMap.get(target.columnKey);
  return {
    column,
    order: target.order,
    field: column?.dataIndex,
    columnKey: target.columnKey,
  };
}

/** 渲染分页条（根据 top/bottom 与对齐位置） */
function renderPaginationBar(
  paginationConfig: TablePaginationConfig,
  resolvedPage: number,
  resolvedPageSize: number,
  resolvedTotal: number,
  resolvedSize: 'sm' | 'md' | 'lg',
  onChange: (page: number, pageSize: number) => void,
  placement: 'top' | 'bottom',
): React.ReactNode {
  const positions: TablePaginationPosition[] =
    paginationConfig.position && paginationConfig.position.length > 0
      ? paginationConfig.position
      : ['bottomRight'];

  const matched = positions.find((pos) => pos.startsWith(placement));
  if (!matched) return null;

  const align = matched.endsWith('Left')
    ? 'left'
    : matched.endsWith('Center')
      ? 'center'
      : 'right';

  const { position: _pos, ...restPagination } = paginationConfig;
  return (
    <div
      className={classNames(
        prefixCls('table-pagination'),
        prefixCls(`table-pagination-${placement}`),
        prefixCls(`table-pagination-${align}`),
      )}
    >
      <Pagination
        size={resolvedSize === 'sm' ? 'sm' : 'md'}
        {...restPagination}
        current={resolvedPage}
        pageSize={resolvedPageSize}
        total={resolvedTotal}
        onChange={onChange}
      />
    </div>
  );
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
    showHeader = true,
    loading = false,
    emptyText,
    locale: localeOverride,
    rowSelection,
    expandable,
    childrenColumnName = 'children',
    pagination,
    onChange,
    onRow,
    onHeaderRow,
    rowClassName,
    title,
    footer,
    summary,
    tableLayout,
    scroll,
    caption,
    className,
    style,
  }: TableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
): React.ReactElement {
  const globalLocale = useLocale();
  const tableLocale = useMemo(
    () => ({ ...globalLocale.Table, ...localeOverride }),
    [globalLocale.Table, localeOverride],
  );
  const configSize = useComponentSize();
  const resolvedSize = size ?? configSize ?? 'md';

  // ── 表头结构与固定列元数据 ────────────────────────────────
  const leafColumns = useMemo(() => flattenColumns(columns), [columns]);
  const headerRows = useMemo(() => buildHeaderRows(columns), [columns]);
  const headerDepth = headerRows.length;

  const hasExpandedRowRender = Boolean(expandable?.expandedRowRender);
  const isTreeMode = useMemo(
    () =>
      !hasExpandedRowRender && hasTreeChildren(dataSource, childrenColumnName),
    [hasExpandedRowRender, dataSource, childrenColumnName],
  );
  const hasExpandColumn = hasExpandedRowRender;

  const selectionType = rowSelection?.type ?? 'checkbox';
  const defaultAuxWidth = resolvedSize === 'sm' ? 36 : 44;

  // 计算前置辅助列 + 叶子列的固定偏移量
  const stickyMeta = useMemo(() => {
    const specs: {
      fixed?: TableColumn<T>['fixed'];
      width?: number | string;
      fallbackWidth?: number;
    }[] = [];

    const hasAnyLeftFixed = leafColumns.some(
      (col) => normalizeFixed(col.fixed) === 'left',
    );

    if (rowSelection) {
      specs.push({
        fixed: rowSelection.fixed ?? (hasAnyLeftFixed ? 'left' : undefined),
        width: rowSelection.columnWidth,
        fallbackWidth: defaultAuxWidth,
      });
    }
    if (hasExpandColumn) {
      specs.push({
        fixed: expandable?.fixed ?? (hasAnyLeftFixed ? 'left' : undefined),
        width: expandable?.columnWidth,
        fallbackWidth: defaultAuxWidth,
      });
    }
    for (const col of leafColumns) {
      specs.push({
        fixed: col.fixed,
        width: col.width,
        fallbackWidth: 120,
      });
    }

    const offsets = computeStickyOffsets(specs);
    let cursor = 0;
    const selectionInfo = rowSelection ? offsets[cursor++] : undefined;
    const expandInfo = hasExpandColumn ? offsets[cursor++] : undefined;
    const leafInfos = offsets.slice(cursor);
    return { selectionInfo, expandInfo, leafInfos };
  }, [
    leafColumns,
    rowSelection,
    hasExpandColumn,
    expandable?.fixed,
    expandable?.columnWidth,
    defaultAuxWidth,
  ]);

  // ── 列筛选状态（受控 filteredValue + 非受控 defaultFilteredValue） ──
  const [internalFilters, setInternalFilters] = useState<
    Record<string, TableFilterValue[] | null>
  >(() => {
    const init: Record<string, TableFilterValue[] | null> = {};
    leafColumns.forEach((col, idx) => {
      if (col.defaultFilteredValue && col.defaultFilteredValue.length > 0) {
        init[resolveColumnKey(col, idx)] = [...col.defaultFilteredValue];
      }
    });
    return init;
  });

  const mergedFilters = useMemo(() => {
    const result: Record<string, TableFilterValue[] | null> = {};
    leafColumns.forEach((col, idx) => {
      const key = resolveColumnKey(col, idx);
      if (col.filteredValue !== undefined) {
        result[key] = col.filteredValue;
      } else if (key in internalFilters) {
        result[key] = internalFilters[key];
      } else if (col.filters || col.filterDropdown) {
        result[key] = null;
      }
    });
    return result;
  }, [leafColumns, internalFilters]);

  // ── 列排序状态（受控 sortOrder + 非受控 defaultSortOrder，支持单列与多列） ──
  const [internalSorts, setInternalSorts] = useState<SortEntry[]>(() => {
    const init: SortEntry[] = [];
    leafColumns.forEach((col, idx) => {
      if (col.defaultSortOrder) {
        init.push({
          columnKey: resolveColumnKey(col, idx),
          order: col.defaultSortOrder,
          multiple: getSorterMultiple(col.sorter),
        });
      }
    });
    return init;
  });

  const activeSorts = useMemo<SortEntry[]>(() => {
    const controlled: SortEntry[] = [];
    const controlledKeys = new Set<string>();
    leafColumns.forEach((col, idx) => {
      if (col.sortOrder !== undefined) {
        const key = resolveColumnKey(col, idx);
        controlledKeys.add(key);
        if (col.sortOrder) {
          controlled.push({
            columnKey: key,
            order: col.sortOrder,
            multiple: getSorterMultiple(col.sorter),
          });
        }
      }
    });
    const uncontrolled = internalSorts.filter(
      (item) => !controlledKeys.has(item.columnKey),
    );
    return [...controlled, ...uncontrolled];
  }, [leafColumns, internalSorts]);

  const sortOrderMap = useMemo(() => {
    const map = new Map<string, TableSortOrder>();
    for (const entry of activeSorts) {
      map.set(entry.columnKey, entry.order);
    }
    return map;
  }, [activeSorts]);

  // ── 数据流水线：筛选 → 排序 → 分页 → 树形展开 ────────────
  const filteredData = useMemo(
    () => filterTableData(dataSource, leafColumns, mergedFilters),
    [dataSource, leafColumns, mergedFilters],
  );

  const processedData = useMemo(
    () => sortTableDataMulti(filteredData, leafColumns, activeSorts),
    [filteredData, leafColumns, activeSorts],
  );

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
  const resolvedTotal = paginationConfig?.total ?? processedData.length;
  const totalPages = Math.max(
    1,
    Math.ceil(resolvedTotal / Math.max(1, resolvedPageSize)),
  );
  const rawPage = isPageControlled
    ? (paginationConfig?.current ?? 1)
    : internalPage;
  const resolvedPage = Math.max(1, Math.min(rawPage, totalPages));

  const pageData = useMemo(() => {
    if (!paginationConfig) return processedData;
    if (
      paginationConfig.total !== undefined &&
      paginationConfig.total > processedData.length
    ) {
      return processedData;
    }
    return paginateTableData(processedData, resolvedPage, resolvedPageSize);
  }, [paginationConfig, processedData, resolvedPage, resolvedPageSize]);

  const buildCurrentPagination = useCallback(
    (
      nextPage = resolvedPage,
      nextSize = resolvedPageSize,
    ): TablePaginationConfig => ({
      ...(paginationConfig ?? {}),
      current: nextPage,
      pageSize: nextSize,
      total: resolvedTotal,
    }),
    [paginationConfig, resolvedPage, resolvedPageSize, resolvedTotal],
  );

  const handleSortClick = useCallback(
    (column: TableColumn<T>, columnKey: string) => {
      const currentOrder = sortOrderMap.get(columnKey) ?? null;
      const nextOrder = getNextSortOrder(currentOrder, column.sortDirections);
      const colMultiple = getSorterMultiple(column.sorter);
      const isControlled = column.sortOrder !== undefined;

      let nextSorts: SortEntry[];
      if (colMultiple > 0) {
        const rest = activeSorts.filter(
          (item) => item.columnKey !== columnKey && item.multiple > 0,
        );
        nextSorts = nextOrder
          ? [...rest, { columnKey, order: nextOrder, multiple: colMultiple }]
          : rest;
      } else {
        nextSorts = nextOrder
          ? [{ columnKey, order: nextOrder, multiple: 0 }]
          : [];
      }

      if (!isControlled) {
        setInternalSorts(nextSorts);
      }

      if (onChange) {
        const nextSorted = sortTableDataMulti(
          filteredData,
          leafColumns,
          nextSorts,
        );
        onChange(
          buildCurrentPagination(),
          mergedFilters,
          buildSorterResult(leafColumns, nextSorts, columnKey),
          { currentDataSource: nextSorted, action: 'sort' },
        );
      }
    },
    [
      sortOrderMap,
      activeSorts,
      onChange,
      filteredData,
      leafColumns,
      buildCurrentPagination,
      mergedFilters,
    ],
  );

  const handleFilterConfirm = useCallback(
    (
      column: TableColumn<T>,
      columnKey: string,
      keys: TableFilterValue[] | null,
    ) => {
      const isControlled = column.filteredValue !== undefined;
      const nextFilters: Record<string, TableFilterValue[] | null> = {
        ...mergedFilters,
        [columnKey]: keys,
      };
      if (!isControlled) {
        setInternalFilters((prev) => ({ ...prev, [columnKey]: keys }));
      }
      if (!isPageControlled) {
        setInternalPage(1);
      }
      if (onChange) {
        const nextFiltered = filterTableData(
          dataSource,
          leafColumns,
          nextFilters,
        );
        const nextSorted = sortTableDataMulti(
          nextFiltered,
          leafColumns,
          activeSorts,
        );
        onChange(
          buildCurrentPagination(1, resolvedPageSize),
          nextFilters,
          buildSorterResult(leafColumns, activeSorts),
          { currentDataSource: nextSorted, action: 'filter' },
        );
      }
    },
    [
      mergedFilters,
      isPageControlled,
      onChange,
      dataSource,
      leafColumns,
      activeSorts,
      buildCurrentPagination,
      resolvedPageSize,
    ],
  );

  const handlePaginationChange = useCallback(
    (nextPage: number, nextSize: number) => {
      if (!isPageControlled) {
        setInternalPage(nextPage);
      }
      if (!isPageSizeControlled) {
        setInternalPageSize(nextSize);
      }
      paginationConfig?.onChange?.(nextPage, nextSize);
      onChange?.(
        buildCurrentPagination(nextPage, nextSize),
        mergedFilters,
        buildSorterResult(leafColumns, activeSorts),
        { currentDataSource: processedData, action: 'paginate' },
      );
    },
    [
      isPageControlled,
      isPageSizeControlled,
      paginationConfig,
      onChange,
      buildCurrentPagination,
      mergedFilters,
      leafColumns,
      activeSorts,
      processedData,
    ],
  );

  // ── 展开行 / 树形展开状态 ────────────────────────────────
  const isExpandControlled = expandable?.expandedRowKeys !== undefined;
  const [internalExpandedKeys, setInternalExpandedKeys] = useState<
    TableRowKey[]
  >(() => {
    if (expandable?.defaultExpandedRowKeys) {
      return [...expandable.defaultExpandedRowKeys];
    }
    if (expandable?.defaultExpandAllRows) {
      return collectAllExpandableKeys(
        dataSource,
        rowKey,
        childrenColumnName,
        expandable.rowExpandable,
      );
    }
    return [];
  });

  const expandedRowKeys = useMemo<readonly TableRowKey[]>(
    () =>
      isExpandControlled
        ? (expandable?.expandedRowKeys ?? [])
        : internalExpandedKeys,
    [isExpandControlled, expandable?.expandedRowKeys, internalExpandedKeys],
  );
  const expandedKeySet = useMemo(
    () => new Set<TableRowKey>(expandedRowKeys),
    [expandedRowKeys],
  );

  const toggleExpandRow = useCallback(
    (record: T, key: TableRowKey) => {
      const isExpanded = expandedKeySet.has(key);
      const nextExpanded = !isExpanded;
      const nextKeys = nextExpanded
        ? [...expandedRowKeys, key]
        : expandedRowKeys.filter((k) => k !== key);

      if (!isExpandControlled) {
        setInternalExpandedKeys(nextKeys);
      }
      expandable?.onExpand?.(nextExpanded, record);
      expandable?.onExpandedRowsChange?.(nextKeys);
    },
    [expandedKeySet, expandedRowKeys, isExpandControlled, expandable],
  );

  // 展平当前页渲染行（非树形时 level=0，树形时递归展开子节点）
  const renderRows = useMemo(() => {
    if (isTreeMode) {
      return flattenTreeData(
        pageData,
        expandedKeySet,
        rowKey,
        childrenColumnName,
      );
    }
    return pageData.map((record, idx) => ({
      record,
      key: resolveRowKey(record, idx, rowKey),
      level: 0,
      hasChildren: false,
      parentKey: null as TableRowKey | null,
    }));
  }, [isTreeMode, pageData, expandedKeySet, rowKey, childrenColumnName]);

  // ── 行选择状态（支持 checkbox 多选与 radio 单选） ────────
  const isSelectionControlled = rowSelection?.selectedRowKeys !== undefined;
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<
    TableRowKey[]
  >(() => rowSelection?.defaultSelectedRowKeys ?? []);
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
    () => new Set<TableRowKey>(selectedRowKeys),
    [selectedRowKeys],
  );

  const allRowMetas = useMemo<SelectableRowMeta<T>[]>(() => {
    if (!rowSelection) return [];
    const records = isTreeMode
      ? collectAllRecords(processedData, rowKey, childrenColumnName)
      : processedData.map((record, idx) => ({
          key: resolveRowKey(record, idx, rowKey),
          record,
        }));
    return records.map(({ key, record }) => ({
      key,
      record,
      disabled: Boolean(rowSelection.getCheckboxProps?.(record)?.disabled),
    }));
  }, [rowSelection, isTreeMode, processedData, rowKey, childrenColumnName]);

  const visibleRowMetas = useMemo<SelectableRowMeta<T>[]>(() => {
    return renderRows.map(({ key, record }) => ({
      key,
      record,
      disabled: Boolean(rowSelection?.getCheckboxProps?.(record)?.disabled),
    }));
  }, [renderRows, rowSelection]);

  const selectionSummary = useMemo(
    () => computeSelectionSummary(visibleRowMetas, selectedKeySet),
    [visibleRowMetas, selectedKeySet],
  );

  const commitSelection = useCallback(
    (keys: TableRowKey[], rows: T[]) => {
      if (!isSelectionControlled) {
        setInternalSelectedKeys(keys);
      }
      rowSelection?.onChange?.(keys, rows);
    },
    [isSelectionControlled, rowSelection],
  );

  const handleSelectAllChange = useCallback(() => {
    if (!rowSelection || selectionType !== 'checkbox') return;
    const targetSelectAll = !selectionSummary.allSelected;
    const { keys, changeRows } = toggleSelectAllRows(
      visibleRowMetas,
      selectedRowKeys,
      targetSelectAll,
    );
    const validKeys = rowSelection.preserveSelectedRowKeys
      ? keys
      : keys.filter((k) => allRowMetas.some((m) => m.key === k));
    const keySet = new Set(validKeys);
    const rows = allRowMetas
      .filter((item) => keySet.has(item.key))
      .map((item) => item.record);
    commitSelection(validKeys, rows);
    rowSelection.onSelectAll?.(targetSelectAll, rows, changeRows);
  }, [
    rowSelection,
    selectionType,
    selectionSummary.allSelected,
    visibleRowMetas,
    selectedRowKeys,
    allRowMetas,
    commitSelection,
  ]);

  const handleRowSelectChange = useCallback(
    (record: T, key: TableRowKey, checked: boolean) => {
      if (!rowSelection) return;
      const { keys, rows } = toggleSingleRowSelection(
        allRowMetas,
        selectedRowKeys,
        key,
        checked,
        selectionType,
      );
      commitSelection(keys, rows);
      rowSelection.onSelect?.(record, checked, rows);
    },
    [
      rowSelection,
      allRowMetas,
      selectedRowKeys,
      selectionType,
      commitSelection,
    ],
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

  const tableStyle: React.CSSProperties = {};
  if (scroll?.x !== undefined) {
    tableStyle.minWidth = scroll.x === true ? 'max-content' : scroll.x;
  }
  if (tableLayout) {
    tableStyle.tableLayout = tableLayout;
  }

  const isHeaderSticky = sticky || scroll?.y !== undefined;
  const totalColCount =
    leafColumns.length + (rowSelection ? 1 : 0) + (hasExpandColumn ? 1 : 0);
  const checkboxSize = resolvedSize === 'lg' ? 'md' : 'sm';
  const indentSize = expandable?.indentSize ?? 16;

  // 渲染总结栏（兼容直接传入 <Table.Summary> 或直接传入 <Table.Summary.Row>）
  const summaryNode = useMemo(() => {
    if (!summary) return null;
    const raw = summary(pageData);
    if (!raw) return null;
    if (
      React.isValidElement(raw) &&
      (raw.type === TableSummary || raw.type === 'tfoot')
    ) {
      return raw;
    }
    return <TableSummary>{raw}</TableSummary>;
  }, [summary, pageData]);

  return (
    <div ref={ref} className={rootCls} style={style}>
      {paginationConfig &&
        renderPaginationBar(
          paginationConfig,
          resolvedPage,
          resolvedPageSize,
          resolvedTotal,
          resolvedSize,
          handlePaginationChange,
          'top',
        )}

      <Spin spinning={loading}>
        <div
          className={classNames(
            prefixCls('table-wrapper'),
            bordered && prefixCls('table-wrapper-bordered'),
          )}
        >
          {title && (
            <div className={prefixCls('table-title')}>{title(pageData)}</div>
          )}

          <div className={prefixCls('table-container')} style={containerStyle}>
            <table
              className={prefixCls('table-element')}
              style={
                Object.keys(tableStyle).length > 0 ? tableStyle : undefined
              }
            >
              {caption !== undefined && caption !== null && (
                <caption className={prefixCls('table-caption')}>
                  {caption}
                </caption>
              )}

              {showHeader && (
                <thead
                  className={classNames(
                    prefixCls('table-thead'),
                    isHeaderSticky && prefixCls('table-thead-sticky'),
                  )}
                >
                  {headerRows.map((rowCells, rowIdx) => {
                    const customHeaderRow = onHeaderRow?.(
                      rowCells.map((c) => c.column),
                      rowIdx,
                    );
                    const {
                      className: hdrClass,
                      style: hdrStyle,
                      ...restHdrRow
                    } = customHeaderRow ?? {};

                    const selSticky = getStickyProps(stickyMeta.selectionInfo);
                    const expSticky = getStickyProps(stickyMeta.expandInfo);

                    return (
                      <tr
                        key={`hdr-${rowIdx}`}
                        {...restHdrRow}
                        style={hdrStyle}
                        className={classNames(prefixCls('table-row'), hdrClass)}
                      >
                        {rowIdx === 0 && rowSelection && (
                          <th
                            scope="col"
                            rowSpan={headerDepth > 1 ? headerDepth : undefined}
                            style={{
                              ...(rowSelection.columnWidth !== undefined
                                ? { width: rowSelection.columnWidth }
                                : undefined),
                              ...selSticky.style,
                            }}
                            className={classNames(
                              prefixCls('table-cell'),
                              prefixCls('table-header-cell'),
                              prefixCls('table-selection-cell'),
                              selSticky.className,
                            )}
                          >
                            {rowSelection.columnTitle !== undefined ? (
                              rowSelection.columnTitle
                            ) : selectionType === 'checkbox' &&
                              !rowSelection.hideSelectAll ? (
                              <Checkbox
                                size={checkboxSize}
                                checked={selectionSummary.allSelected}
                                indeterminate={selectionSummary.indeterminate}
                                disabled={
                                  selectionSummary.selectableCount === 0
                                }
                                aria-label={tableLocale.selectAllAriaLabel}
                                onChange={handleSelectAllChange}
                              />
                            ) : null}
                          </th>
                        )}

                        {rowIdx === 0 && hasExpandColumn && (
                          <th
                            scope="col"
                            rowSpan={headerDepth > 1 ? headerDepth : undefined}
                            style={{
                              ...(expandable?.columnWidth !== undefined
                                ? { width: expandable.columnWidth }
                                : undefined),
                              ...expSticky.style,
                            }}
                            className={classNames(
                              prefixCls('table-cell'),
                              prefixCls('table-header-cell'),
                              prefixCls('table-expand-cell'),
                              expSticky.className,
                            )}
                          >
                            {expandable?.columnTitle ?? null}
                          </th>
                        )}

                        {rowCells.map((cell) => {
                          const col = cell.column;
                          const customHeaderCell = col.onHeaderCell?.(col);
                          if (
                            customHeaderCell?.colSpan === 0 ||
                            customHeaderCell?.rowSpan === 0
                          ) {
                            return null;
                          }

                          const isSortable = cell.isLeaf && Boolean(col.sorter);
                          const hasFilter =
                            cell.isLeaf &&
                            Boolean(
                              (col.filters && col.filters.length > 0) ||
                              col.filterDropdown,
                            );
                          const currentOrder =
                            sortOrderMap.get(cell.key) ?? null;
                          const ariaSort:
                            'ascending' | 'descending' | 'none' | undefined =
                            isSortable
                              ? currentOrder === 'ascend'
                                ? 'ascending'
                                : currentOrder === 'descend'
                                  ? 'descending'
                                  : 'none'
                              : undefined;

                          const nextOrder = getNextSortOrder(
                            currentOrder,
                            col.sortDirections,
                          );
                          const actionHint =
                            nextOrder === 'ascend'
                              ? tableLocale.sortAscAriaLabel
                              : nextOrder === 'descend'
                                ? tableLocale.sortDescAriaLabel
                                : tableLocale.cancelSortAriaLabel;
                          const sortAriaLabel =
                            typeof col.title === 'string'
                              ? `${col.title} ${actionHint}`
                              : actionHint;

                          // 叶子列直接使用对应固定信息；分组父列若子列全同侧固定则取边缘偏移
                          let cellStickyInfo: StickyOffsetInfo | undefined;
                          if (cell.isLeaf) {
                            cellStickyInfo =
                              stickyMeta.leafInfos[cell.leafStartIndex];
                          } else {
                            const startInfo =
                              stickyMeta.leafInfos[cell.leafStartIndex];
                            const endInfo =
                              stickyMeta.leafInfos[cell.leafEndIndex];
                            if (
                              startInfo?.fixed === 'left' &&
                              endInfo?.fixed === 'left'
                            ) {
                              cellStickyInfo = {
                                fixed: 'left',
                                offset: startInfo.offset,
                                isLastLeft: endInfo.isLastLeft,
                              };
                            } else if (
                              startInfo?.fixed === 'right' &&
                              endInfo?.fixed === 'right'
                            ) {
                              cellStickyInfo = {
                                fixed: 'right',
                                offset: endInfo.offset,
                                isFirstRight: startInfo.isFirstRight,
                              };
                            }
                          }
                          const cellSticky = getStickyProps(cellStickyInfo);
                          const isBeforeFirstRight = Boolean(
                            stickyMeta.leafInfos[cell.leafEndIndex + 1]
                              ?.isFirstRight,
                          );

                          const {
                            className: customCellCls,
                            style: customCellStyle,
                            colSpan: customColSpan,
                            rowSpan: customRowSpan,
                            ...restHeaderCell
                          } = customHeaderCell ?? {};

                          const thStyle: React.CSSProperties = {
                            ...(col.width !== undefined
                              ? { width: col.width }
                              : undefined),
                            ...(col.align
                              ? { textAlign: col.align }
                              : !cell.isLeaf
                                ? { textAlign: 'center' }
                                : undefined),
                            ...cellSticky.style,
                            ...customCellStyle,
                          };

                          const finalColSpan =
                            customColSpan ??
                            (cell.colSpan > 1 ? cell.colSpan : undefined);
                          const finalRowSpan =
                            customRowSpan ??
                            (cell.rowSpan > 1 ? cell.rowSpan : undefined);

                          return (
                            <th
                              key={cell.key}
                              scope={cell.isLeaf ? 'col' : 'colgroup'}
                              colSpan={finalColSpan}
                              rowSpan={finalRowSpan}
                              aria-sort={ariaSort}
                              {...restHeaderCell}
                              style={thStyle}
                              className={classNames(
                                prefixCls('table-cell'),
                                prefixCls('table-header-cell'),
                                !cell.isLeaf && prefixCls('table-header-group'),
                                isSortable &&
                                  prefixCls('table-column-sortable'),
                                col.ellipsis &&
                                  prefixCls('table-cell-ellipsis'),
                                cellSticky.className,
                                isBeforeFirstRight &&
                                  prefixCls('table-cell-before-fix-right'),
                                col.className,
                                customCellCls,
                              )}
                            >
                              {isSortable || hasFilter ? (
                                <div
                                  className={prefixCls('table-column-sorters')}
                                >
                                  {isSortable ? (
                                    <button
                                      type="button"
                                      className={prefixCls('table-sort-btn')}
                                      aria-label={sortAriaLabel}
                                      onClick={() =>
                                        handleSortClick(col, cell.key)
                                      }
                                    >
                                      <span
                                        className={prefixCls(
                                          'table-sort-title',
                                        )}
                                      >
                                        {col.title}
                                      </span>
                                      <span
                                        className={prefixCls(
                                          'table-sort-icons',
                                        )}
                                        aria-hidden="true"
                                      >
                                        <ChevronUp
                                          size={10}
                                          className={classNames(
                                            prefixCls('table-sort-icon'),
                                            currentOrder === 'ascend' &&
                                              prefixCls(
                                                'table-sort-icon-active',
                                              ),
                                          )}
                                        />
                                        <ChevronDown
                                          size={10}
                                          className={classNames(
                                            prefixCls('table-sort-icon'),
                                            currentOrder === 'descend' &&
                                              prefixCls(
                                                'table-sort-icon-active',
                                              ),
                                          )}
                                        />
                                      </span>
                                    </button>
                                  ) : (
                                    <span
                                      className={prefixCls('table-sort-title')}
                                    >
                                      {col.title}
                                    </span>
                                  )}

                                  {hasFilter && (
                                    <FilterDropdown
                                      columnTitle={col.title}
                                      filters={col.filters}
                                      filterMultiple={col.filterMultiple}
                                      filterDropdown={col.filterDropdown}
                                      filterIcon={col.filterIcon}
                                      filteredKeys={
                                        mergedFilters[cell.key] ?? []
                                      }
                                      onConfirm={(keys) =>
                                        handleFilterConfirm(col, cell.key, keys)
                                      }
                                      onOpenChange={
                                        col.onFilterDropdownOpenChange
                                      }
                                      confirmText={tableLocale.filterConfirm}
                                      resetText={tableLocale.filterReset}
                                      emptyText={tableLocale.filterEmptyText}
                                      filterAriaLabel={
                                        tableLocale.filterAriaLabel
                                      }
                                    />
                                  )}
                                </div>
                              ) : (
                                col.title
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    );
                  })}
                </thead>
              )}

              <tbody className={prefixCls('table-tbody')}>
                {renderRows.length === 0 ? (
                  <tr className={prefixCls('table-empty-row')}>
                    <td
                      colSpan={Math.max(1, totalColCount)}
                      className={prefixCls('table-empty-cell')}
                    >
                      <Empty
                        description={
                          emptyText !== undefined
                            ? emptyText
                            : tableLocale.emptyText
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  renderRows.map((rowMeta, rowIndex) => {
                    const { record, key, level, hasChildren } = rowMeta;
                    const isRowSelected = rowSelection
                      ? selectedKeySet.has(key)
                      : false;
                    const checkboxDisabled = Boolean(
                      rowSelection?.getCheckboxProps?.(record)?.disabled,
                    );
                    const isRowExpandable = hasExpandedRowRender
                      ? expandable?.rowExpandable
                        ? expandable.rowExpandable(record)
                        : true
                      : hasChildren;
                    const isExpanded =
                      isRowExpandable && expandedKeySet.has(key);

                    const customRowProps = onRow?.(record, rowIndex);
                    const {
                      className: customRowCls,
                      style: customRowStyle,
                      onClick: customRowOnClick,
                      ...restRowProps
                    } = customRowProps ?? {};

                    const computedRowCls =
                      typeof rowClassName === 'function'
                        ? rowClassName(record, rowIndex)
                        : rowClassName;

                    const handleRowClick: React.MouseEventHandler<
                      HTMLTableRowElement
                    > = (e) => {
                      customRowOnClick?.(e);
                      if (
                        expandable?.expandRowByClick &&
                        isRowExpandable &&
                        !e.defaultPrevented
                      ) {
                        toggleExpandRow(record, key);
                      }
                    };

                    const selSticky = getStickyProps(stickyMeta.selectionInfo);
                    const expSticky = getStickyProps(stickyMeta.expandInfo);

                    const renderExpandTrigger = (isTree: boolean) => {
                      if (expandable?.expandIcon) {
                        return expandable.expandIcon({
                          expanded: isExpanded,
                          expandable: isRowExpandable,
                          record,
                          onExpand: (_rec, e) => {
                            e.stopPropagation();
                            toggleExpandRow(record, key);
                          },
                        });
                      }
                      if (!isRowExpandable) {
                        return isTree ? (
                          <span
                            className={prefixCls('table-expand-spacer')}
                            aria-hidden="true"
                          />
                        ) : null;
                      }
                      return (
                        <button
                          type="button"
                          className={classNames(
                            prefixCls('table-expand-btn'),
                            isExpanded &&
                              prefixCls('table-expand-btn-expanded'),
                          )}
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? tableLocale.collapseAriaLabel
                              : tableLocale.expandAriaLabel
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpandRow(record, key);
                          }}
                        >
                          {isTree ? (
                            isExpanded ? (
                              <ChevronDown size={13} />
                            ) : (
                              <ChevronRight size={13} />
                            )
                          ) : isExpanded ? (
                            <Minus size={12} />
                          ) : (
                            <Plus size={12} />
                          )}
                        </button>
                      );
                    };

                    return (
                      <React.Fragment key={String(key)}>
                        <tr
                          {...restRowProps}
                          style={customRowStyle}
                          onClick={
                            customRowOnClick || expandable?.expandRowByClick
                              ? handleRowClick
                              : undefined
                          }
                          className={classNames(
                            prefixCls('table-row'),
                            isRowSelected && prefixCls('table-row-selected'),
                            level > 0 && prefixCls(`table-row-level-${level}`),
                            computedRowCls,
                            customRowCls,
                          )}
                        >
                          {rowSelection && (
                            <td
                              style={{
                                ...(rowSelection.columnWidth !== undefined
                                  ? { width: rowSelection.columnWidth }
                                  : undefined),
                                ...selSticky.style,
                              }}
                              className={classNames(
                                prefixCls('table-cell'),
                                prefixCls('table-selection-cell'),
                                selSticky.className,
                              )}
                            >
                              {selectionType === 'radio' ? (
                                <Radio
                                  size={checkboxSize}
                                  checked={isRowSelected}
                                  disabled={checkboxDisabled}
                                  aria-label={formatLocaleMessage(
                                    tableLocale.selectRowAriaLabel,
                                    { index: rowIndex + 1 },
                                  )}
                                  onChange={(e) =>
                                    handleRowSelectChange(
                                      record,
                                      key,
                                      e.target.checked,
                                    )
                                  }
                                />
                              ) : (
                                <Checkbox
                                  size={checkboxSize}
                                  checked={isRowSelected}
                                  disabled={checkboxDisabled}
                                  aria-label={formatLocaleMessage(
                                    tableLocale.selectRowAriaLabel,
                                    { index: rowIndex + 1 },
                                  )}
                                  onChange={(e) =>
                                    handleRowSelectChange(
                                      record,
                                      key,
                                      e.target.checked,
                                    )
                                  }
                                />
                              )}
                            </td>
                          )}

                          {hasExpandColumn && (
                            <td
                              style={{
                                ...(expandable?.columnWidth !== undefined
                                  ? { width: expandable.columnWidth }
                                  : undefined),
                                ...expSticky.style,
                              }}
                              className={classNames(
                                prefixCls('table-cell'),
                                prefixCls('table-expand-cell'),
                                expSticky.className,
                              )}
                            >
                              {renderExpandTrigger(false)}
                            </td>
                          )}

                          {leafColumns.map((col, colIdx) => {
                            const colKey = resolveColumnKey(col, colIdx);
                            const customCellProps = col.onCell?.(
                              record,
                              rowIndex,
                            );
                            if (
                              customCellProps?.colSpan === 0 ||
                              customCellProps?.rowSpan === 0
                            ) {
                              return null;
                            }

                            const rawValue = getCellValue(
                              record,
                              col.dataIndex,
                              colKey,
                            );
                            const content = col.render
                              ? col.render(rawValue, record, rowIndex)
                              : (rawValue as React.ReactNode);

                            const cellSticky = getStickyProps(
                              stickyMeta.leafInfos[colIdx],
                            );
                            const isBeforeFirstRight = Boolean(
                              stickyMeta.leafInfos[colIdx + 1]?.isFirstRight,
                            );
                            const {
                              className: customCellCls,
                              style: customCellStyle,
                              ...restCellProps
                            } = customCellProps ?? {};

                            const tdStyle: React.CSSProperties = {
                              ...(col.width !== undefined
                                ? { width: col.width }
                                : undefined),
                              ...(col.align
                                ? { textAlign: col.align }
                                : undefined),
                              ...cellSticky.style,
                              ...customCellStyle,
                            };

                            const isTreeIndentCell = isTreeMode && colIdx === 0;

                            return (
                              <td
                                key={colKey}
                                {...restCellProps}
                                style={tdStyle}
                                title={
                                  col.ellipsis
                                    ? getEllipsisTitle(rawValue)
                                    : customCellProps?.title
                                }
                                className={classNames(
                                  prefixCls('table-cell'),
                                  col.ellipsis &&
                                    prefixCls('table-cell-ellipsis'),
                                  cellSticky.className,
                                  isBeforeFirstRight &&
                                    prefixCls('table-cell-before-fix-right'),
                                  col.className,
                                  customCellCls,
                                )}
                              >
                                {isTreeIndentCell ? (
                                  <span
                                    className={prefixCls('table-tree-cell')}
                                  >
                                    {level > 0 && (
                                      <span
                                        className={prefixCls(
                                          'table-row-indent',
                                        )}
                                        style={{ width: level * indentSize }}
                                        aria-hidden="true"
                                      />
                                    )}
                                    {renderExpandTrigger(true)}
                                    <span>{content}</span>
                                  </span>
                                ) : (
                                  content
                                )}
                              </td>
                            );
                          })}
                        </tr>

                        {hasExpandedRowRender && isExpanded && (
                          <tr
                            className={classNames(
                              prefixCls('table-expanded-row'),
                              expandable?.expandedRowClassName?.(
                                record,
                                rowIndex,
                                level,
                              ),
                            )}
                          >
                            <td
                              colSpan={Math.max(1, totalColCount)}
                              className={classNames(
                                prefixCls('table-cell'),
                                prefixCls('table-expanded-row-cell'),
                              )}
                            >
                              {expandable?.expandedRowRender?.(
                                record,
                                rowIndex,
                                level,
                                true,
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>

              {summaryNode}
            </table>
          </div>

          {footer && (
            <div className={prefixCls('table-footer')}>{footer(pageData)}</div>
          )}
        </div>
      </Spin>

      {paginationConfig &&
        renderPaginationBar(
          paginationConfig,
          resolvedPage,
          resolvedPageSize,
          resolvedTotal,
          resolvedSize,
          handlePaginationChange,
          'bottom',
        )}
    </div>
  );
}

type TableComponent = (<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  props: TableProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement) & {
  displayName?: string;
  Summary: TableSummaryComponent;
};

/** 数据表格组件（完整对齐 Ant Design Table 核心能力，零 AntD 依赖） */
export const Table = Object.assign(forwardRef(TableInner), {
  Summary: TableSummary,
}) as TableComponent;

Table.displayName = 'Table';

export { TableSummary } from './Summary';
export type { TableSummaryComponent } from './Summary';
export type {
  TableAlign,
  TableCellAttributes,
  TableChangeExtra,
  TableColumn,
  TableColumnFilterItem,
  TableExpandable,
  TableFilterDropdownProps,
  TableFilterValue,
  TableFixedType,
  TableLocale,
  TablePaginationConfig,
  TablePaginationPosition,
  TableProps,
  TableRowKey,
  TableRowSelection,
  TableScroll,
  TableSize,
  TableSorterObject,
  TableSorterResult,
  TableSortOrder,
  TableSummaryCellProps,
  TableSummaryProps,
  TableSummaryRowProps,
} from './types';
