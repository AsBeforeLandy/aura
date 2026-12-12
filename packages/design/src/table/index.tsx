import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { Spin, type SpinProps } from '../spin';
import { Pagination } from '../pagination';
import { formatLocaleMessage, useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import { FilterDropdown } from './FilterDropdown';
import { SelectionDropdown } from './SelectionDropdown';
import {
  TableColumnGroupJSX,
  TableColumnJSX,
  parseColumnsFromChildren,
} from './Column';
import { TableSummary, type TableSummaryComponent } from './Summary';
import {
  EXPAND_COLUMN,
  SELECTION_ALL,
  SELECTION_COLUMN,
  SELECTION_INVERT,
  SELECTION_NONE,
  type TableBreakpoint,
  type TableColumn,
  type TableColumnItem,
  type TableFilterValue,
  type TablePaginationConfig,
  type TablePaginationPosition,
  type TableProps,
  type TableSorterResult,
  type TableSortOrder,
} from './types';
import {
  buildHeaderRows,
  collectAllExpandableKeys,
  collectAllRecords,
  computeSelectionSummary,
  computeStickyOffsets,
  computeTreeIndeterminateKeys,
  computeVirtualWindow,
  filterColumnsByBreakpoint,
  filterTableData,
  flattenColumns,
  flattenTreeData,
  getCellValue,
  getMatchedBreakpoints,
  getNextSortOrder,
  getSorterMultiple,
  hasTreeChildren,
  normalizeFixed,
  paginateTableData,
  resolveColumnKey,
  resolveEllipsisConfig,
  resolveRowKey,
  sortTableDataMulti,
  toggleSelectAllRows,
  toggleSingleRowSelection,
  toggleTreeRowSelectionCascade,
  type HeaderCellMeta,
  type SelectableRowMeta,
  type SortEntry,
  type StickyOffsetInfo,
  type TableRowKey,
} from './utils';
import './index.less';

/** 顶层表头槽位（支持将选择列、展开列安放在任意列序位置） */
type TopSlot =
  | { kind: 'selection' }
  | { kind: 'expand' }
  | { kind: 'data'; dataTopIdx: number };

/** 展平后的叶子渲染槽位（与表格每一列一一对应） */
type FlatSlot<T extends Record<string, unknown>> =
  | { kind: 'selection' }
  | { kind: 'expand' }
  | { kind: 'data'; leafIdx: number; column: TableColumn<T> };

/** 判断列配置树中是否存在声明了 responsive 断点的列 */
function checkHasResponsiveColumns<T extends Record<string, unknown>>(
  cols: readonly TableColumn<T>[],
): boolean {
  for (const col of cols) {
    if (col.responsive && col.responsive.length > 0) return true;
    if (col.children && checkHasResponsiveColumns(col.children)) return true;
  }
  return false;
}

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

const EMPTY_KEY_SET: ReadonlySet<TableRowKey> = new Set<TableRowKey>();

function TableInner<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  {
    columns,
    children,
    dataSource = [],
    rowKey,
    size,
    bordered = false,
    striped = false,
    sticky = false,
    showHeader = true,
    loading = false,
    sortDirections,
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
    virtual = false,
    rowHeight,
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

  // ── 列配置解析（兼容 columns 数组与 JSX Table.Column 子元素） ──
  const rawColumnItems = useMemo<TableColumnItem<T>[]>(() => {
    if (columns !== undefined) return columns;
    return parseColumnsFromChildren<T>(children);
  }, [columns, children]);

  const rawDataColumns = useMemo<TableColumn<T>[]>(() => {
    return rawColumnItems.filter(
      (item): item is TableColumn<T> =>
        item !== SELECTION_COLUMN && item !== EXPAND_COLUMN,
    );
  }, [rawColumnItems]);

  // ── 响应式列断点监听（仅当存在 responsive 配置时启用，SSR 安全） ──
  const hasResponsiveColumns = useMemo(
    () => checkHasResponsiveColumns(rawDataColumns),
    [rawDataColumns],
  );

  const [activeBreakpoints, setActiveBreakpoints] =
    useState<Set<TableBreakpoint> | null>(null);

  useEffect(() => {
    if (!hasResponsiveColumns || typeof window === 'undefined') {
      setActiveBreakpoints(null);
      return undefined;
    }

    const syncBreakpoints = () => {
      setActiveBreakpoints(getMatchedBreakpoints(window.innerWidth));
    };
    syncBreakpoints();

    let rafId: number | null = null;
    const handleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncBreakpoints();
      });
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [hasResponsiveColumns]);

  const hasExpandedRowRender = Boolean(expandable?.expandedRowRender);
  const isTreeMode = useMemo(
    () =>
      !hasExpandedRowRender && hasTreeChildren(dataSource, childrenColumnName),
    [hasExpandedRowRender, dataSource, childrenColumnName],
  );
  const hasExpandColumn =
    hasExpandedRowRender && expandable?.showExpandColumn !== false;
  const hasSelectionColumn = Boolean(rowSelection);
  const selectionType = rowSelection?.type ?? 'checkbox';
  const defaultAuxWidth = resolvedSize === 'sm' ? 36 : 44;

  // ── 构建统一槽位布局（自动兼容 SELECTION_COLUMN / EXPAND_COLUMN 占位顺序） ──
  const layoutMeta = useMemo(() => {
    const hasExplicitSelection = rawColumnItems.includes(SELECTION_COLUMN);
    const hasExplicitExpand = rawColumnItems.includes(EXPAND_COLUMN);

    const visibleDataCols: TableColumn<T>[] = [];
    const topSlots: TopSlot[] = [];

    if (hasSelectionColumn && !hasExplicitSelection) {
      topSlots.push({ kind: 'selection' });
    }
    if (hasExpandColumn && !hasExplicitExpand) {
      topSlots.push({ kind: 'expand' });
    }

    for (const item of rawColumnItems) {
      if (item === SELECTION_COLUMN) {
        if (hasSelectionColumn) {
          topSlots.push({ kind: 'selection' });
        }
        continue;
      }
      if (item === EXPAND_COLUMN) {
        if (hasExpandColumn) {
          topSlots.push({ kind: 'expand' });
        }
        continue;
      }
      const filteredList = filterColumnsByBreakpoint([item], activeBreakpoints);
      if (filteredList.length > 0) {
        const dataTopIdx = visibleDataCols.length;
        visibleDataCols.push(filteredList[0]);
        topSlots.push({ kind: 'data', dataTopIdx });
      }
    }

    const leafColumns = flattenColumns(visibleDataCols);
    const headerRows = buildHeaderRows(visibleDataCols);

    // 展平全部叶子槽位，建立 leafIdx → flatSlotIdx 的精确映射
    const flatSlots: FlatSlot<T>[] = [];
    const leafIndexToFlatSlotIndex: number[] = [];
    let selectionFlatIdx = -1;
    let expandFlatIdx = -1;
    let leafCursor = 0;

    for (const slot of topSlots) {
      if (slot.kind === 'selection') {
        selectionFlatIdx = flatSlots.length;
        flatSlots.push({ kind: 'selection' });
      } else if (slot.kind === 'expand') {
        expandFlatIdx = flatSlots.length;
        flatSlots.push({ kind: 'expand' });
      } else {
        const subLeaves = flattenColumns([visibleDataCols[slot.dataTopIdx]]);
        for (const col of subLeaves) {
          leafIndexToFlatSlotIndex[leafCursor] = flatSlots.length;
          flatSlots.push({ kind: 'data', leafIdx: leafCursor, column: col });
          leafCursor += 1;
        }
      }
    }

    const firstDataFlatIdx = flatSlots.findIndex((s) => s.kind === 'data');

    const hasAnyLeftFixed = leafColumns.some(
      (col) => normalizeFixed(col.fixed) === 'left',
    );
    const stickySpecs = flatSlots.map((slot) => {
      if (slot.kind === 'selection') {
        return {
          fixed:
            rowSelection?.fixed ??
            (hasAnyLeftFixed && !hasExplicitSelection ? 'left' : undefined),
          width: rowSelection?.columnWidth,
          fallbackWidth: defaultAuxWidth,
        };
      }
      if (slot.kind === 'expand') {
        return {
          fixed:
            expandable?.fixed ??
            (hasAnyLeftFixed && !hasExplicitExpand ? 'left' : undefined),
          width: expandable?.columnWidth,
          fallbackWidth: defaultAuxWidth,
        };
      }
      return {
        fixed: slot.column.fixed,
        width: slot.column.width,
        fallbackWidth: 120,
      };
    });

    const stickyOffsets = computeStickyOffsets(stickySpecs);

    return {
      topSlots,
      flatSlots,
      leafColumns,
      headerRows,
      headerDepth: headerRows.length,
      leafIndexToFlatSlotIndex,
      selectionFlatIdx,
      expandFlatIdx,
      firstDataFlatIdx,
      stickyOffsets,
    };
  }, [
    rawColumnItems,
    activeBreakpoints,
    hasSelectionColumn,
    hasExpandColumn,
    rowSelection?.fixed,
    rowSelection?.columnWidth,
    expandable?.fixed,
    expandable?.columnWidth,
    defaultAuxWidth,
  ]);

  const {
    topSlots,
    flatSlots,
    leafColumns,
    headerRows,
    headerDepth,
    leafIndexToFlatSlotIndex,
    selectionFlatIdx,
    expandFlatIdx,
    firstDataFlatIdx,
    stickyOffsets,
  } = layoutMeta;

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
    paginationConfig?.pageSize ?? paginationConfig?.defaultPageSize ?? 10,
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
      const nextOrder = getNextSortOrder(
        currentOrder,
        column.sortDirections ?? sortDirections,
      );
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
      sortDirections,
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

  // ── 行选择状态（支持 checkbox / radio / selections / 树形父子联动） ──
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

  const disabledKeySet = useMemo(() => {
    const set = new Set<TableRowKey>();
    for (const meta of allRowMetas) {
      if (meta.disabled) set.add(meta.key);
    }
    return set;
  }, [allRowMetas]);

  const visibleRowMetas = useMemo<SelectableRowMeta<T>[]>(() => {
    return renderRows.map(({ key, record }) => ({
      key,
      record,
      disabled: Boolean(rowSelection?.getCheckboxProps?.(record)?.disabled),
    }));
  }, [renderRows, rowSelection]);

  const changeableRowKeys = useMemo(
    () => visibleRowMetas.filter((m) => !m.disabled).map((m) => m.key),
    [visibleRowMetas],
  );

  const selectionSummary = useMemo(
    () => computeSelectionSummary(visibleRowMetas, selectedKeySet),
    [visibleRowMetas, selectedKeySet],
  );

  const isTreeCascadeSelection =
    isTreeMode &&
    selectionType === 'checkbox' &&
    rowSelection?.checkStrictly === false;

  const treeIndeterminateKeys = useMemo<ReadonlySet<TableRowKey>>(() => {
    if (!isTreeCascadeSelection) return EMPTY_KEY_SET;
    return computeTreeIndeterminateKeys(
      processedData,
      selectedKeySet,
      rowKey,
      childrenColumnName,
    );
  }, [
    isTreeCascadeSelection,
    processedData,
    selectedKeySet,
    rowKey,
    childrenColumnName,
  ]);

  const commitSelection = useCallback(
    (keys: TableRowKey[], rows: T[]) => {
      if (!isSelectionControlled) {
        setInternalSelectedKeys(keys);
      }
      rowSelection?.onChange?.(keys, rows);
    },
    [isSelectionControlled, rowSelection],
  );

  const resolveSelectedRows = useCallback(
    (keys: TableRowKey[]): T[] => {
      const keySet = new Set(keys);
      return allRowMetas
        .filter((item) => keySet.has(item.key))
        .map((item) => item.record);
    },
    [allRowMetas],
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
    const rows = resolveSelectedRows(validKeys);
    commitSelection(validKeys, rows);
    rowSelection.onSelectAll?.(targetSelectAll, rows, changeRows);
  }, [
    rowSelection,
    selectionType,
    selectionSummary.allSelected,
    visibleRowMetas,
    selectedRowKeys,
    allRowMetas,
    resolveSelectedRows,
    commitSelection,
  ]);

  /** 快捷选择：全选全部可选项 */
  const handleSelectAllData = useCallback(() => {
    if (!rowSelection || selectionType !== 'checkbox') return;
    const { keys, rows, changeRows } = toggleSelectAllRows(
      allRowMetas,
      selectedRowKeys,
      true,
    );
    commitSelection(keys, rows);
    rowSelection.onSelectAll?.(true, rows, changeRows);
  }, [
    rowSelection,
    selectionType,
    allRowMetas,
    selectedRowKeys,
    commitSelection,
  ]);

  /** 快捷选择：反选当页可选项 */
  const handleInvertCurrentPage = useCallback(() => {
    if (!rowSelection || selectionType !== 'checkbox') return;
    const nextSet = new Set<TableRowKey>(selectedRowKeys);
    for (const meta of visibleRowMetas) {
      if (meta.disabled) continue;
      if (nextSet.has(meta.key)) nextSet.delete(meta.key);
      else nextSet.add(meta.key);
    }
    const keys = Array.from(nextSet);
    commitSelection(keys, resolveSelectedRows(keys));
  }, [
    rowSelection,
    selectionType,
    selectedRowKeys,
    visibleRowMetas,
    resolveSelectedRows,
    commitSelection,
  ]);

  /** 快捷选择：清空所有可选项 */
  const handleClearAllSelection = useCallback(() => {
    if (!rowSelection || selectionType !== 'checkbox') return;
    const { keys, rows, changeRows } = toggleSelectAllRows(
      allRowMetas,
      selectedRowKeys,
      false,
    );
    commitSelection(keys, rows);
    rowSelection.onSelectAll?.(false, rows, changeRows);
  }, [
    rowSelection,
    selectionType,
    allRowMetas,
    selectedRowKeys,
    commitSelection,
  ]);

  const handleRowSelectChange = useCallback(
    (record: T, key: TableRowKey, checked: boolean) => {
      if (!rowSelection) return;
      if (isTreeCascadeSelection) {
        const { keys, rows } = toggleTreeRowSelectionCascade(
          processedData,
          selectedRowKeys,
          key,
          checked,
          disabledKeySet,
          rowKey,
          childrenColumnName,
        );
        commitSelection(keys, rows);
        rowSelection.onSelect?.(record, checked, rows);
        return;
      }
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
      isTreeCascadeSelection,
      processedData,
      selectedRowKeys,
      disabledKeySet,
      rowKey,
      childrenColumnName,
      allRowMetas,
      selectionType,
      commitSelection,
    ],
  );

  // ── 轻量纵向虚拟滚动（virtual + 数值型 scroll.y） ────────
  const isVirtual = Boolean(
    virtual && typeof scroll?.y === 'number' && !hasExpandedRowRender,
  );
  const resolvedRowHeight =
    rowHeight ?? (resolvedSize === 'sm' ? 37 : resolvedSize === 'lg' ? 53 : 45);
  const [virtualScrollTop, setVirtualScrollTop] = useState(0);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const handleContainerScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!isVirtual) return;
      const nextTop = e.currentTarget.scrollTop;
      if (typeof window === 'undefined') {
        setVirtualScrollTop(nextTop);
        return;
      }
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        setVirtualScrollTop(nextTop);
      });
    },
    [isVirtual],
  );

  const virtualWindow = useMemo(() => {
    if (!isVirtual || typeof scroll?.y !== 'number') return null;
    return computeVirtualWindow(
      renderRows.length,
      virtualScrollTop,
      scroll.y,
      resolvedRowHeight,
    );
  }, [
    isVirtual,
    scroll?.y,
    renderRows.length,
    virtualScrollTop,
    resolvedRowHeight,
  ]);

  const visibleRenderRows = useMemo(() => {
    if (!virtualWindow) return renderRows;
    return renderRows.slice(virtualWindow.startIndex, virtualWindow.endIndex);
  }, [virtualWindow, renderRows]);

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
  const totalColCount = flatSlots.length;
  const checkboxSize = resolvedSize === 'lg' ? 'md' : 'sm';
  const indentSize = expandable?.indentSize ?? 16;

  // 解析 loading（兼容 boolean 与 SpinProps 对象）
  const spinProps: SpinProps =
    typeof loading === 'object'
      ? { spinning: true, ...loading }
      : { spinning: Boolean(loading) };

  // 渲染总结栏（兼容直接传入 <Table.Summary> 或直接传入 <Table.Summary.Row>）
  const { topSummaryNode, bottomSummaryNode } = useMemo(() => {
    if (!summary) return { topSummaryNode: null, bottomSummaryNode: null };
    const raw = summary(pageData);
    if (!raw) return { topSummaryNode: null, bottomSummaryNode: null };
    if (React.isValidElement(raw) && raw.type === TableSummary) {
      const fixedProp = (raw.props as { fixed?: boolean | 'top' | 'bottom' })
        .fixed;
      if (fixedProp === 'top') {
        return { topSummaryNode: raw, bottomSummaryNode: null };
      }
      return { topSummaryNode: null, bottomSummaryNode: raw };
    }
    if (React.isValidElement(raw) && raw.type === 'tfoot') {
      return { topSummaryNode: null, bottomSummaryNode: raw };
    }
    return {
      topSummaryNode: null,
      bottomSummaryNode: <TableSummary>{raw}</TableSummary>,
    };
  }, [summary, pageData]);

  // 顶部总结栏存在且表头吸顶时测量 thead 高度，确保 top 总结栏吸顶在表头正下方不发生遮挡
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  useEffect(() => {
    if (!topSummaryNode || !showHeader || !isHeaderSticky) {
      setHeaderHeight(0);
      return;
    }
    const el = theadRef.current;
    if (!el) return;
    const measure = () => {
      setHeaderHeight(
        el.getBoundingClientRect().height || el.offsetHeight || 0,
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [topSummaryNode, showHeader, isHeaderSticky]);

  // 渲染单个数据表头单元格（供第 0 行与分组子行复用）
  const renderDataHeaderCell = (cell: HeaderCellMeta<T>): React.ReactNode => {
    const col = cell.column;
    const customHeaderCell = col.onHeaderCell?.(col);
    if (customHeaderCell?.colSpan === 0 || customHeaderCell?.rowSpan === 0) {
      return null;
    }

    const isSortable = cell.isLeaf && Boolean(col.sorter);
    const hasFilter =
      cell.isLeaf &&
      Boolean((col.filters && col.filters.length > 0) || col.filterDropdown);
    const currentOrder = sortOrderMap.get(cell.key) ?? null;
    const ariaSort: 'ascending' | 'descending' | 'none' | undefined = isSortable
      ? currentOrder === 'ascend'
        ? 'ascending'
        : currentOrder === 'descend'
          ? 'descending'
          : 'none'
      : undefined;

    const nextOrder = getNextSortOrder(
      currentOrder,
      col.sortDirections ?? sortDirections,
    );
    const actionHint =
      nextOrder === 'ascend'
        ? tableLocale.sortAscAriaLabel
        : nextOrder === 'descend'
          ? tableLocale.sortDescAriaLabel
          : tableLocale.cancelSortAriaLabel;
    const sortAriaLabel =
      typeof col.title === 'string' ? `${col.title} ${actionHint}` : actionHint;

    const startFlatIdx = leafIndexToFlatSlotIndex[cell.leafStartIndex];
    const endFlatIdx = leafIndexToFlatSlotIndex[cell.leafEndIndex];

    let cellStickyInfo: StickyOffsetInfo | undefined;
    if (cell.isLeaf) {
      cellStickyInfo = stickyOffsets[startFlatIdx];
    } else {
      const startInfo = stickyOffsets[startFlatIdx];
      const endInfo = stickyOffsets[endFlatIdx];
      if (startInfo?.fixed === 'left' && endInfo?.fixed === 'left') {
        cellStickyInfo = {
          fixed: 'left',
          offset: startInfo.offset,
          isLastLeft: endInfo.isLastLeft,
        };
      } else if (startInfo?.fixed === 'right' && endInfo?.fixed === 'right') {
        cellStickyInfo = {
          fixed: 'right',
          offset: endInfo.offset,
          isFirstRight: startInfo.isFirstRight,
        };
      }
    }
    const cellSticky = getStickyProps(cellStickyInfo);
    const isBeforeFirstRight = Boolean(
      stickyOffsets[endFlatIdx + 1]?.isFirstRight,
    );
    const ellipsisCfg = resolveEllipsisConfig(col.ellipsis);

    const {
      className: customCellCls,
      style: customCellStyle,
      colSpan: customColSpan,
      rowSpan: customRowSpan,
      ...restHeaderCell
    } = customHeaderCell ?? {};

    const thStyle: React.CSSProperties = {
      ...(col.width !== undefined ? { width: col.width } : undefined),
      ...(col.align
        ? { textAlign: col.align }
        : !cell.isLeaf
          ? { textAlign: 'center' }
          : undefined),
      ...cellSticky.style,
      ...customCellStyle,
    };

    const finalColSpan =
      customColSpan ?? (cell.colSpan > 1 ? cell.colSpan : undefined);
    const finalRowSpan =
      customRowSpan ?? (cell.rowSpan > 1 ? cell.rowSpan : undefined);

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
          isSortable && prefixCls('table-column-sortable'),
          ellipsisCfg.enabled && prefixCls('table-cell-ellipsis'),
          cellSticky.className,
          isBeforeFirstRight && prefixCls('table-cell-before-fix-right'),
          col.className,
          customCellCls,
        )}
      >
        {isSortable || hasFilter ? (
          <div className={prefixCls('table-column-sorters')}>
            {isSortable ? (
              <button
                type="button"
                className={prefixCls('table-sort-btn')}
                aria-label={sortAriaLabel}
                title={col.showSorterTooltip === false ? undefined : actionHint}
                onClick={() => handleSortClick(col, cell.key)}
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
              <span className={prefixCls('table-sort-title')}>{col.title}</span>
            )}

            {hasFilter && (
              <FilterDropdown
                columnTitle={col.title}
                filters={col.filters}
                filterMode={col.filterMode}
                filterSearch={col.filterSearch}
                filterResetToDefaultFilteredValue={
                  col.filterResetToDefaultFilteredValue
                }
                defaultFilteredValue={col.defaultFilteredValue}
                filterMultiple={col.filterMultiple}
                filterDropdown={col.filterDropdown}
                filterIcon={col.filterIcon}
                filteredKeys={mergedFilters[cell.key] ?? []}
                onConfirm={(keys) => handleFilterConfirm(col, cell.key, keys)}
                onOpenChange={col.onFilterDropdownOpenChange}
                confirmText={tableLocale.filterConfirm}
                resetText={tableLocale.filterReset}
                emptyText={tableLocale.filterEmptyText}
                searchPlaceholder={tableLocale.filterSearchPlaceholder}
                filterAriaLabel={tableLocale.filterAriaLabel}
              />
            )}
          </div>
        ) : (
          col.title
        )}
      </th>
    );
  };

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

      <Spin {...spinProps}>
        <div
          className={classNames(
            prefixCls('table-wrapper'),
            bordered && prefixCls('table-wrapper-bordered'),
          )}
        >
          {title && (
            <div className={prefixCls('table-title')}>{title(pageData)}</div>
          )}

          <div
            className={prefixCls('table-container')}
            style={containerStyle}
            onScroll={isVirtual ? handleContainerScroll : undefined}
          >
            <table
              className={prefixCls('table-element')}
              style={{
                ...(Object.keys(tableStyle).length > 0 ? tableStyle : {}),
                ...(headerHeight > 0
                  ? ({
                      '--aura-table-header-height': `${headerHeight}px`,
                    } as React.CSSProperties)
                  : {}),
              }}
            >
              {caption !== undefined && caption !== null && (
                <caption className={prefixCls('table-caption')}>
                  {caption}
                </caption>
              )}

              {showHeader && (
                <thead
                  ref={theadRef}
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

                    const selSticky =
                      selectionFlatIdx >= 0
                        ? getStickyProps(stickyOffsets[selectionFlatIdx])
                        : { style: {}, className: undefined };
                    const expSticky =
                      expandFlatIdx >= 0
                        ? getStickyProps(stickyOffsets[expandFlatIdx])
                        : { style: {}, className: undefined };
                    const selBeforeRight =
                      selectionFlatIdx >= 0 &&
                      Boolean(
                        stickyOffsets[selectionFlatIdx + 1]?.isFirstRight,
                      );
                    const expBeforeRight =
                      expandFlatIdx >= 0 &&
                      Boolean(stickyOffsets[expandFlatIdx + 1]?.isFirstRight);

                    return (
                      <tr
                        key={`hdr-${rowIdx}`}
                        {...restHdrRow}
                        style={hdrStyle}
                        className={classNames(prefixCls('table-row'), hdrClass)}
                      >
                        {rowIdx === 0
                          ? topSlots.map((slot, slotPos) => {
                              if (slot.kind === 'selection' && rowSelection) {
                                return (
                                  <th
                                    key={`sel-hdr-${slotPos}`}
                                    scope="col"
                                    rowSpan={
                                      headerDepth > 1 ? headerDepth : undefined
                                    }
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
                                      selBeforeRight &&
                                        prefixCls(
                                          'table-cell-before-fix-right',
                                        ),
                                    )}
                                  >
                                    {rowSelection.columnTitle !== undefined ? (
                                      rowSelection.columnTitle
                                    ) : selectionType === 'checkbox' ? (
                                      <div
                                        className={prefixCls(
                                          'table-selection-header',
                                        )}
                                      >
                                        {!rowSelection.hideSelectAll && (
                                          <Checkbox
                                            size={checkboxSize}
                                            checked={
                                              selectionSummary.allSelected
                                            }
                                            indeterminate={
                                              selectionSummary.indeterminate
                                            }
                                            disabled={
                                              selectionSummary.selectableCount ===
                                              0
                                            }
                                            aria-label={
                                              tableLocale.selectAllAriaLabel
                                            }
                                            onChange={handleSelectAllChange}
                                          />
                                        )}
                                        {rowSelection.selections && (
                                          <SelectionDropdown
                                            selections={rowSelection.selections}
                                            changeableRowKeys={
                                              changeableRowKeys
                                            }
                                            onSelectAllData={
                                              handleSelectAllData
                                            }
                                            onInvertCurrentPage={
                                              handleInvertCurrentPage
                                            }
                                            onClearAll={handleClearAllSelection}
                                            labels={{
                                              selectionAll:
                                                tableLocale.selectionAll,
                                              selectInvert:
                                                tableLocale.selectInvert,
                                              selectNone:
                                                tableLocale.selectNone,
                                              ariaLabel:
                                                tableLocale.selectionDropdownAriaLabel,
                                            }}
                                          />
                                        )}
                                      </div>
                                    ) : null}
                                  </th>
                                );
                              }

                              if (slot.kind === 'expand' && hasExpandColumn) {
                                return (
                                  <th
                                    key={`exp-hdr-${slotPos}`}
                                    scope="col"
                                    rowSpan={
                                      headerDepth > 1 ? headerDepth : undefined
                                    }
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
                                      expBeforeRight &&
                                        prefixCls(
                                          'table-cell-before-fix-right',
                                        ),
                                    )}
                                  >
                                    {expandable?.columnTitle ?? null}
                                  </th>
                                );
                              }

                              if (slot.kind === 'data') {
                                const cell = rowCells[slot.dataTopIdx];
                                return cell ? renderDataHeaderCell(cell) : null;
                              }
                              return null;
                            })
                          : rowCells.map((cell) => renderDataHeaderCell(cell))}
                      </tr>
                    );
                  })}
                </thead>
              )}

              {topSummaryNode}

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
                  <>
                    {virtualWindow && virtualWindow.topSpacerHeight > 0 && (
                      <tr
                        aria-hidden="true"
                        className={prefixCls('table-virtual-spacer')}
                      >
                        <td
                          colSpan={Math.max(1, totalColCount)}
                          style={{ height: virtualWindow.topSpacerHeight }}
                        />
                      </tr>
                    )}

                    {visibleRenderRows.map((rowMeta, localIdx) => {
                      const rowIndex =
                        (virtualWindow?.startIndex ?? 0) + localIdx;
                      const { record, key, level, hasChildren } = rowMeta;
                      const isRowSelected = rowSelection
                        ? selectedKeySet.has(key)
                        : false;
                      const isRowIndeterminate =
                        !isRowSelected && treeIndeterminateKeys.has(key);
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
                            aria-rowindex={isVirtual ? rowIndex + 1 : undefined}
                            style={customRowStyle}
                            onClick={
                              customRowOnClick || expandable?.expandRowByClick
                                ? handleRowClick
                                : undefined
                            }
                            className={classNames(
                              prefixCls('table-row'),
                              isRowSelected && prefixCls('table-row-selected'),
                              level > 0 &&
                                prefixCls(`table-row-level-${level}`),
                              computedRowCls,
                              customRowCls,
                            )}
                          >
                            {flatSlots.map((slot, flatIdx) => {
                              const cellSticky = getStickyProps(
                                stickyOffsets[flatIdx],
                              );
                              const isBeforeFirstRight = Boolean(
                                stickyOffsets[flatIdx + 1]?.isFirstRight,
                              );

                              if (slot.kind === 'selection' && rowSelection) {
                                return (
                                  <td
                                    key={`sel-${flatIdx}`}
                                    style={{
                                      ...(rowSelection.columnWidth !== undefined
                                        ? { width: rowSelection.columnWidth }
                                        : undefined),
                                      ...cellSticky.style,
                                    }}
                                    className={classNames(
                                      prefixCls('table-cell'),
                                      prefixCls('table-selection-cell'),
                                      cellSticky.className,
                                      isBeforeFirstRight &&
                                        prefixCls(
                                          'table-cell-before-fix-right',
                                        ),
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
                                        indeterminate={isRowIndeterminate}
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
                                );
                              }

                              if (slot.kind === 'expand' && hasExpandColumn) {
                                return (
                                  <td
                                    key={`exp-${flatIdx}`}
                                    style={{
                                      ...(expandable?.columnWidth !== undefined
                                        ? { width: expandable.columnWidth }
                                        : undefined),
                                      ...cellSticky.style,
                                    }}
                                    className={classNames(
                                      prefixCls('table-cell'),
                                      prefixCls('table-expand-cell'),
                                      cellSticky.className,
                                      isBeforeFirstRight &&
                                        prefixCls(
                                          'table-cell-before-fix-right',
                                        ),
                                    )}
                                  >
                                    {renderExpandTrigger(false)}
                                  </td>
                                );
                              }

                              if (slot.kind !== 'data') return null;

                              const col = slot.column;
                              const colKey = resolveColumnKey(
                                col,
                                slot.leafIdx,
                              );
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

                              const ellipsisCfg = resolveEllipsisConfig(
                                col.ellipsis,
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

                              const isTreeIndentCell =
                                isTreeMode && flatIdx === firstDataFlatIdx;

                              return (
                                <td
                                  key={colKey}
                                  {...restCellProps}
                                  style={tdStyle}
                                  title={
                                    ellipsisCfg.enabled && ellipsisCfg.showTitle
                                      ? getEllipsisTitle(rawValue)
                                      : customCellProps?.title
                                  }
                                  className={classNames(
                                    prefixCls('table-cell'),
                                    ellipsisCfg.enabled &&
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
                    })}

                    {virtualWindow && virtualWindow.bottomSpacerHeight > 0 && (
                      <tr
                        aria-hidden="true"
                        className={prefixCls('table-virtual-spacer')}
                      >
                        <td
                          colSpan={Math.max(1, totalColCount)}
                          style={{ height: virtualWindow.bottomSpacerHeight }}
                        />
                      </tr>
                    )}
                  </>
                )}
              </tbody>

              {bottomSummaryNode}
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
  Column: typeof TableColumnJSX;
  ColumnGroup: typeof TableColumnGroupJSX;
  SELECTION_ALL: typeof SELECTION_ALL;
  SELECTION_INVERT: typeof SELECTION_INVERT;
  SELECTION_NONE: typeof SELECTION_NONE;
  SELECTION_COLUMN: typeof SELECTION_COLUMN;
  EXPAND_COLUMN: typeof EXPAND_COLUMN;
};

/** 数据表格组件 */
export const Table = Object.assign(forwardRef(TableInner), {
  Summary: TableSummary,
  Column: TableColumnJSX,
  ColumnGroup: TableColumnGroupJSX,
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
  SELECTION_COLUMN,
  EXPAND_COLUMN,
}) as TableComponent;

Table.displayName = 'Table';

export { TableSummary } from './Summary';
export { TableColumnJSX, TableColumnGroupJSX } from './Column';
export {
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
  SELECTION_COLUMN,
  EXPAND_COLUMN,
} from './types';
export type { TableSummaryComponent } from './Summary';
export type {
  TableAlign,
  TableBreakpoint,
  TableBuiltInSelection,
  TableCellAttributes,
  TableChangeExtra,
  TableColumn,
  TableColumnFilterItem,
  TableColumnGroupProps,
  TableColumnItem,
  TableColumnProps,
  TableEllipsisConfig,
  TableExpandable,
  TableFilterDropdownProps,
  TableFilterValue,
  TableFixedType,
  TableLoadingConfig,
  TableLocale,
  TablePaginationConfig,
  TablePaginationPosition,
  TableProps,
  TableRowKey,
  TableRowSelection,
  TableScroll,
  TableSelectionItem,
  TableSize,
  TableSorterObject,
  TableSorterResult,
  TableSortOrder,
  TableSummaryCellProps,
  TableSummaryProps,
  TableSummaryRowProps,
} from './types';
