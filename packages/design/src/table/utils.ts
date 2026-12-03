import type {
  TableBreakpoint,
  TableColumn,
  TableColumnFilterItem,
  TableEllipsisConfig,
  TableFilterValue,
  TableFixedType,
  TableSortOrder,
} from './types';

/** 表格行键类型（与 React.Key 兼容，不依赖 React 运行时） */
export type TableRowKey = string | number | bigint;

/** 排序所需的最小列元信息 */
export interface SortableColumnMeta<T extends Record<string, unknown>> {
  key?: string;
  dataIndex?: keyof T | string | readonly (string | number)[];
  sorter?:
    | boolean
    | ((a: T, b: T) => number)
    | { compare?: (a: T, b: T) => number; multiple?: number };
  sortDirections?: ('ascend' | 'descend')[];
}

/** 内部单列排序条目 */
export interface SortEntry {
  columnKey: string;
  order: Exclude<TableSortOrder, null>;
  multiple: number;
}

/** 表头分组渲染单元格 */
export interface HeaderCellMeta<T extends Record<string, unknown>> {
  column: TableColumn<T>;
  key: string;
  colSpan: number;
  rowSpan: number;
  isLeaf: boolean;
  leafStartIndex: number;
  leafEndIndex: number;
}

/** 固定列粘性定位信息 */
export interface StickyOffsetInfo {
  fixed?: 'left' | 'right';
  offset?: number;
  isLastLeft?: boolean;
  isFirstRight?: boolean;
}

/** 展平后的树形行记录 */
export interface FlattenedTreeRow<T extends Record<string, unknown>> {
  record: T;
  key: TableRowKey;
  level: number;
  hasChildren: boolean;
  parentKey: TableRowKey | null;
}

/** 行选择计算所需的行元信息 */
export interface SelectableRowMeta<T extends Record<string, unknown>> {
  key: TableRowKey;
  record: T;
  disabled: boolean;
}

/** 行选择聚合状态 */
export interface SelectionSummary {
  /** 是否全部可选行均已选中 */
  allSelected: boolean;
  /** 是否处于部分选中的半选态 */
  indeterminate: boolean;
  /** 可选行数量 */
  selectableCount: number;
  /** 已选中的可选行数量 */
  selectedSelectableCount: number;
}

/** 判断值是否为合法的行键值 */
function isRowKeyValue(value: unknown): value is TableRowKey {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint'
  );
}

/** 归一化列唯一 key（优先 key，其次 dataIndex，最后回退索引） */
export function resolveColumnKey<T extends Record<string, unknown>>(
  column: Pick<TableColumn<T>, 'key' | 'dataIndex'>,
  fallbackIndex: number | string,
): string {
  if (column.key !== undefined && column.key !== '') {
    return String(column.key);
  }
  if (Array.isArray(column.dataIndex)) {
    return column.dataIndex.map(String).join('.');
  }
  if (column.dataIndex !== undefined && column.dataIndex !== '') {
    return String(column.dataIndex);
  }
  return `__col_${fallbackIndex}`;
}

/** 读取嵌套或单层 dataIndex 对应的单元格原始值 */
export function getCellValue<T extends Record<string, unknown>>(
  record: T,
  dataIndex: TableColumn<T>['dataIndex'],
  fallbackKey?: string,
): unknown {
  if (dataIndex === undefined) {
    return fallbackKey !== undefined ? record[fallbackKey] : undefined;
  }
  if (Array.isArray(dataIndex)) {
    let cursor: unknown = record;
    for (const seg of dataIndex) {
      if (
        cursor === null ||
        cursor === undefined ||
        typeof cursor !== 'object'
      ) {
        return undefined;
      }
      cursor = (cursor as Record<string, unknown>)[String(seg)];
    }
    return cursor;
  }
  return record[String(dataIndex)];
}

/**
 * 解析表格行的唯一 key
 * 优先级：函数 rowKey > 字段名 rowKey > record.key > record.id > 行索引 index
 */
export function resolveRowKey<T extends Record<string, unknown>>(
  record: T,
  index: number,
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
): TableRowKey {
  if (typeof rowKey === 'function') {
    const computed = rowKey(record, index);
    return isRowKeyValue(computed) ? computed : index;
  }

  if (rowKey !== undefined) {
    const fieldValue = record[rowKey as string];
    if (isRowKeyValue(fieldValue)) {
      return fieldValue;
    }
  }

  const keyField = record['key'];
  if (isRowKeyValue(keyField)) {
    return keyField;
  }

  const idField = record['id'];
  if (isRowKeyValue(idField)) {
    return idField;
  }

  return index;
}

/** 递归提取所有叶子列（用于表体单元格渲染与数据处理） */
export function flattenColumns<T extends Record<string, unknown>>(
  columns: readonly TableColumn<T>[],
): TableColumn<T>[] {
  const result: TableColumn<T>[] = [];
  const walk = (cols: readonly TableColumn<T>[]) => {
    for (const col of cols) {
      if (col.children && col.children.length > 0) {
        walk(col.children);
      } else {
        result.push(col);
      }
    }
  };
  walk(columns);
  return result;
}

/** 将可能包含嵌套 children 的列配置转换为多层表头行矩阵（含 colSpan 与 rowSpan） */
export function buildHeaderRows<T extends Record<string, unknown>>(
  columns: readonly TableColumn<T>[],
): HeaderCellMeta<T>[][] {
  const getDepth = (cols: readonly TableColumn<T>[]): number => {
    let max = 1;
    for (const col of cols) {
      if (col.children && col.children.length > 0) {
        max = Math.max(max, 1 + getDepth(col.children));
      }
    }
    return max;
  };

  if (columns.length === 0) return [[]];

  const maxDepth = getDepth(columns);
  const rows: HeaderCellMeta<T>[][] = Array.from(
    { length: maxDepth },
    () => [],
  );
  let leafCursor = 0;

  const visit = (
    cols: readonly TableColumn<T>[],
    depth: number,
    pathPrefix: string,
  ): number => {
    let totalSpan = 0;
    cols.forEach((col, idx) => {
      const hasChildren = Boolean(col.children && col.children.length > 0);
      const cellKey = resolveColumnKey(col, `${pathPrefix}${idx}`);
      const startLeaf = leafCursor;

      if (hasChildren && col.children) {
        const span = visit(col.children, depth + 1, `${pathPrefix}${idx}_`);
        rows[depth].push({
          column: col,
          key: cellKey,
          colSpan: span,
          rowSpan: 1,
          isLeaf: false,
          leafStartIndex: startLeaf,
          leafEndIndex: startLeaf + span - 1,
        });
        totalSpan += span;
      } else {
        rows[depth].push({
          column: col,
          key: cellKey,
          colSpan: 1,
          rowSpan: maxDepth - depth,
          isLeaf: true,
          leafStartIndex: startLeaf,
          leafEndIndex: startLeaf,
        });
        leafCursor += 1;
        totalSpan += 1;
      }
    });
    return totalSpan;
  };

  visit(columns, 0, '');
  return rows;
}

/** 归一化固定列方位（true 等价于 'left'） */
export function normalizeFixed(
  fixed: TableFixedType | undefined,
): 'left' | 'right' | undefined {
  if (fixed === true || fixed === 'left') return 'left';
  if (fixed === 'right') return 'right';
  return undefined;
}

/** 将列宽解析为像素数值（用于固定列 sticky 偏移累加，缺省按默认列宽估算） */
export function parsePixelWidth(
  width: number | string | undefined,
  fallback = 120,
): number {
  if (typeof width === 'number' && Number.isFinite(width) && width >= 0) {
    return width;
  }
  if (typeof width === 'string') {
    const match = width.trim().match(/^(\d+(?:\.\d+)?)px$/i);
    if (match) return Number(match[1]);
  }
  return fallback;
}

/** 计算包含可选前置辅助列（选择列 / 展开列）在内的每一列固定定位偏移与阴影边界 */
export function computeStickyOffsets(
  columnSpecs: readonly {
    fixed?: TableFixedType;
    width?: number | string;
    fallbackWidth?: number;
  }[],
): StickyOffsetInfo[] {
  const normalized = columnSpecs.map((spec) => ({
    fixed: normalizeFixed(spec.fixed),
    px: parsePixelWidth(spec.width, spec.fallbackWidth ?? 120),
  }));

  const result: StickyOffsetInfo[] = normalized.map(() => ({}));

  let leftAcc = 0;
  let lastLeftIndex = -1;
  for (let i = 0; i < normalized.length; i += 1) {
    if (normalized[i].fixed === 'left') {
      result[i] = { fixed: 'left', offset: leftAcc };
      leftAcc += normalized[i].px;
      lastLeftIndex = i;
    }
  }
  if (lastLeftIndex >= 0) {
    result[lastLeftIndex].isLastLeft = true;
  }

  let rightAcc = 0;
  let firstRightIndex = -1;
  for (let i = normalized.length - 1; i >= 0; i -= 1) {
    if (normalized[i].fixed === 'right') {
      result[i] = { fixed: 'right', offset: rightAcc };
      rightAcc += normalized[i].px;
      firstRightIndex = i;
    }
  }
  if (firstRightIndex >= 0) {
    result[firstRightIndex].isFirstRight = true;
  }

  return result;
}

/** 提取列的排序优先级（无 multiple 时返回 0，表示单列排序） */
export function getSorterMultiple<T extends Record<string, unknown>>(
  sorter: SortableColumnMeta<T>['sorter'],
): number {
  if (
    typeof sorter === 'object' &&
    sorter !== null &&
    typeof sorter.multiple === 'number' &&
    Number.isFinite(sorter.multiple)
  ) {
    return sorter.multiple;
  }
  return 0;
}

/** 获取下一次点击排序后的排序状态（默认 null -> ascend -> descend -> null，支持自定义 sortDirections） */
export function getNextSortOrder(
  current: TableSortOrder,
  directions: readonly ('ascend' | 'descend')[] = ['ascend', 'descend'],
): TableSortOrder {
  const validDirs =
    directions.length > 0 ? directions : (['ascend', 'descend'] as const);
  if (current === null) return validDirs[0];
  const idx = validDirs.indexOf(current);
  if (idx === -1 || idx === validDirs.length - 1) return null;
  return validDirs[idx + 1];
}

/** 通用默认比较函数（用于 sorter: true） */
export function compareTableValues(a: unknown, b: unknown): number {
  const aEmpty = a === null || a === undefined;
  const bEmpty = b === null || b === undefined;
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return -1;
  if (bEmpty) return 1;

  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return 0;
    if (Number.isNaN(a)) return -1;
    if (Number.isNaN(b)) return 1;
    return a - b;
  }

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }

  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/** 按单列执行排序（保留向后兼容导出） */
export function sortTableData<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  column: SortableColumnMeta<T> | undefined,
  order: TableSortOrder,
): T[] {
  if (!order || !column || !column.sorter || dataSource.length <= 1) {
    return [...dataSource];
  }
  const colKey = resolveColumnKey(column, 0);
  return sortTableDataMulti(
    dataSource,
    [column as TableColumn<T>],
    [{ columnKey: colKey, order, multiple: getSorterMultiple(column.sorter) }],
  );
}

/** 按单列或多列优先级排序（按 multiple 从大到小依次比较） */
export function sortTableDataMulti<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  leafColumns: readonly TableColumn<T>[],
  sortEntries: readonly SortEntry[],
): T[] {
  if (sortEntries.length === 0 || dataSource.length <= 1) {
    return [...dataSource];
  }

  const colMap = new Map<string, TableColumn<T>>();
  leafColumns.forEach((col, idx) => {
    colMap.set(resolveColumnKey(col, idx), col);
  });

  const active = sortEntries
    .map((entry) => ({ entry, column: colMap.get(entry.columnKey) }))
    .filter((item): item is { entry: SortEntry; column: TableColumn<T> } =>
      Boolean(item.column && item.column.sorter),
    )
    .sort((a, b) => b.entry.multiple - a.entry.multiple);

  if (active.length === 0) return [...dataSource];

  return [...dataSource].sort((a, b) => {
    for (const { entry, column } of active) {
      const factor = entry.order === 'descend' ? -1 : 1;
      const sorter = column.sorter;
      let baseResult = 0;

      if (typeof sorter === 'function') {
        baseResult = sorter(a, b);
      } else if (
        typeof sorter === 'object' &&
        sorter !== null &&
        typeof sorter.compare === 'function'
      ) {
        baseResult = sorter.compare(a, b);
      } else {
        const valA = getCellValue(a, column.dataIndex, entry.columnKey);
        const valB = getCellValue(b, column.dataIndex, entry.columnKey);
        baseResult = compareTableValues(valA, valB);
      }

      if (baseResult !== 0) {
        return baseResult * factor;
      }
    }
    return 0;
  });
}

/** 按多列筛选条件过滤数据源 */
export function filterTableData<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  leafColumns: readonly TableColumn<T>[],
  activeFilters: Readonly<
    Record<string, TableFilterValue[] | null | undefined>
  >,
): T[] {
  const filterSpecs: {
    column: TableColumn<T>;
    key: string;
    values: TableFilterValue[];
  }[] = [];

  leafColumns.forEach((col, idx) => {
    const key = resolveColumnKey(col, idx);
    const values = activeFilters[key];
    if (values && values.length > 0 && typeof col.onFilter === 'function') {
      filterSpecs.push({ column: col, key, values });
    }
  });

  if (filterSpecs.length === 0) return [...dataSource];

  return dataSource.filter((record) =>
    filterSpecs.every(({ column, values }) =>
      values.some((val) => column.onFilter?.(val, record)),
    ),
  );
}

/** 递归检测数据源是否包含树形子节点 */
export function hasTreeChildren<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  childrenColumnName = 'children',
): boolean {
  return dataSource.some((item) => {
    const children = item[childrenColumnName];
    return Array.isArray(children) && children.length > 0;
  });
}

/** 递归收集树形或可展开数据的全部 rowKey（用于 defaultExpandAllRows） */
export function collectAllExpandableKeys<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
  childrenColumnName = 'children',
  rowExpandable?: (record: T) => boolean,
): TableRowKey[] {
  const keys: TableRowKey[] = [];
  const walk = (list: readonly T[]) => {
    list.forEach((record, idx) => {
      const key = resolveRowKey(record, idx, rowKey);
      const children = record[childrenColumnName];
      const hasChildren = Array.isArray(children) && children.length > 0;
      const canExpand = rowExpandable ? rowExpandable(record) : true;

      if (hasChildren) {
        keys.push(key);
        walk(children as T[]);
      } else if (canExpand) {
        keys.push(key);
      }
    });
  };
  walk(dataSource);
  return keys;
}

/** 按当前展开集合将树形数据展平为可见行序列 */
export function flattenTreeData<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  expandedKeySet: ReadonlySet<TableRowKey>,
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
  childrenColumnName = 'children',
): FlattenedTreeRow<T>[] {
  const rows: FlattenedTreeRow<T>[] = [];
  const walk = (
    list: readonly T[],
    level: number,
    parentKey: TableRowKey | null,
  ) => {
    list.forEach((record, idx) => {
      const key = resolveRowKey(record, idx, rowKey);
      const children = record[childrenColumnName];
      const hasChildren = Array.isArray(children) && children.length > 0;
      rows.push({ record, key, level, hasChildren, parentKey });
      if (hasChildren && expandedKeySet.has(key)) {
        walk(children as T[], level + 1, key);
      }
    });
  };
  walk(dataSource, 0, null);
  return rows;
}

/** 递归收集全部记录（用于树形数据下的全量行选择映射） */
export function collectAllRecords<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
  childrenColumnName = 'children',
): { key: TableRowKey; record: T }[] {
  const list: { key: TableRowKey; record: T }[] = [];
  const walk = (items: readonly T[]) => {
    items.forEach((record, idx) => {
      const key = resolveRowKey(record, idx, rowKey);
      list.push({ key, record });
      const children = record[childrenColumnName];
      if (Array.isArray(children) && children.length > 0) {
        walk(children as T[]);
      }
    });
  };
  walk(dataSource);
  return list;
}

/** 对数据源执行前端分页切片 */
export function paginateTableData<T>(
  dataSource: readonly T[],
  currentPage: number,
  pageSize: number,
): T[] {
  const safeSize =
    Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 10;
  const totalPages = Math.max(1, Math.ceil(dataSource.length / safeSize));
  const safePage =
    Number.isFinite(currentPage) && currentPage >= 1
      ? Math.min(Math.floor(currentPage), totalPages)
      : 1;
  const start = (safePage - 1) * safeSize;
  return dataSource.slice(start, start + safeSize);
}

/** 计算当前可见行的全选与半选状态（仅统计非 disabled 行） */
export function computeSelectionSummary<T extends Record<string, unknown>>(
  rows: readonly SelectableRowMeta<T>[],
  selectedKeySet: ReadonlySet<TableRowKey>,
): SelectionSummary {
  let selectableCount = 0;
  let selectedSelectableCount = 0;

  for (const row of rows) {
    if (row.disabled) continue;
    selectableCount += 1;
    if (selectedKeySet.has(row.key)) {
      selectedSelectableCount += 1;
    }
  }

  const allSelected =
    selectableCount > 0 && selectedSelectableCount === selectableCount;
  const indeterminate =
    selectedSelectableCount > 0 && selectedSelectableCount < selectableCount;

  return {
    allSelected,
    indeterminate,
    selectableCount,
    selectedSelectableCount,
  };
}

/** 全选或取消全选所有可选行（保留原本已选中的 disabled 行，并返回本次变更行） */
export function toggleSelectAllRows<T extends Record<string, unknown>>(
  allRows: readonly SelectableRowMeta<T>[],
  currentKeys: readonly TableRowKey[],
  selectAll: boolean,
): { keys: TableRowKey[]; rows: T[]; changeRows: T[] } {
  const rowMap = new Map<TableRowKey, SelectableRowMeta<T>>();
  for (const item of allRows) {
    rowMap.set(item.key, item);
  }

  const prevKeySet = new Set<TableRowKey>(currentKeys);
  const nextKeySet = new Set<TableRowKey>(currentKeys);
  const changeRows: T[] = [];

  for (const item of allRows) {
    if (item.disabled) continue;
    if (selectAll) {
      if (!prevKeySet.has(item.key)) {
        changeRows.push(item.record);
      }
      nextKeySet.add(item.key);
    } else {
      if (prevKeySet.has(item.key)) {
        changeRows.push(item.record);
      }
      nextKeySet.delete(item.key);
    }
  }

  const keys = Array.from(nextKeySet);
  const rows: T[] = [];
  for (const key of keys) {
    const matched = rowMap.get(key);
    if (matched) {
      rows.push(matched.record);
    }
  }

  return { keys, rows, changeRows };
}

/** 切换单行的选中状态（支持 checkbox 多选与 radio 单选，disabled 行直接忽略） */
export function toggleSingleRowSelection<T extends Record<string, unknown>>(
  allRows: readonly SelectableRowMeta<T>[],
  currentKeys: readonly TableRowKey[],
  targetKey: TableRowKey,
  checked: boolean,
  selectionType: 'checkbox' | 'radio' = 'checkbox',
): { keys: TableRowKey[]; rows: T[] } {
  const rowMap = new Map<TableRowKey, SelectableRowMeta<T>>();
  for (const item of allRows) {
    rowMap.set(item.key, item);
  }

  const target = rowMap.get(targetKey);
  if (target?.disabled) {
    const existingRows: T[] = [];
    for (const key of currentKeys) {
      const matched = rowMap.get(key);
      if (matched) existingRows.push(matched.record);
    }
    return { keys: [...currentKeys], rows: existingRows };
  }

  if (selectionType === 'radio') {
    const keys = checked ? [targetKey] : [];
    const rows = checked && target ? [target.record] : [];
    return { keys, rows };
  }

  const nextKeySet = new Set<TableRowKey>(currentKeys);
  if (checked) {
    nextKeySet.add(targetKey);
  } else {
    nextKeySet.delete(targetKey);
  }

  const keys = Array.from(nextKeySet);
  const rows: T[] = [];
  for (const key of keys) {
    const matched = rowMap.get(key);
    if (matched) {
      rows.push(matched.record);
    }
  }

  return { keys, rows };
}

/** 响应式断点像素阈值（与标准栅格断点体系一致） */
export const TABLE_BREAKPOINTS: Record<TableBreakpoint, number> = {
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600,
};

/** 根据当前视口宽度计算命中的响应式断点集合 */
export function getMatchedBreakpoints(width: number): Set<TableBreakpoint> {
  const matched = new Set<TableBreakpoint>();
  if (width < 576) {
    matched.add('xs');
    return matched;
  }
  const order: TableBreakpoint[] = ['sm', 'md', 'lg', 'xl', 'xxl'];
  for (const bp of order) {
    if (width >= TABLE_BREAKPOINTS[bp]) {
      matched.add(bp);
    }
  }
  return matched;
}

/** 按当前命中的断点递归过滤声明了 responsive 的列 */
export function filterColumnsByBreakpoint<T extends Record<string, unknown>>(
  columns: readonly TableColumn<T>[],
  activeBreakpoints: ReadonlySet<TableBreakpoint> | null,
): TableColumn<T>[] {
  if (!activeBreakpoints) return [...columns];
  const result: TableColumn<T>[] = [];
  for (const col of columns) {
    if (
      col.responsive &&
      col.responsive.length > 0 &&
      !col.responsive.some((bp) => activeBreakpoints.has(bp))
    ) {
      continue;
    }
    if (col.children && col.children.length > 0) {
      const nextChildren = filterColumnsByBreakpoint(
        col.children,
        activeBreakpoints,
      );
      if (nextChildren.length > 0) {
        result.push({ ...col, children: nextChildren });
      }
    } else {
      result.push(col);
    }
  }
  return result;
}

/** 解析 ellipsis 配置（兼容 boolean 与 { showTitle?: boolean }） */
export function resolveEllipsisConfig(ellipsis?: TableEllipsisConfig): {
  enabled: boolean;
  showTitle: boolean;
} {
  if (!ellipsis) return { enabled: false, showTitle: false };
  if (typeof ellipsis === 'object') {
    return { enabled: true, showTitle: ellipsis.showTitle !== false };
  }
  return { enabled: true, showTitle: true };
}

/** 递归收集树形筛选项节点下的全部可选 value（含自身与子孙） */
export function collectFilterItemValues(
  item: TableColumnFilterItem,
): TableFilterValue[] {
  if (!item.children || item.children.length === 0) {
    return [item.value];
  }
  const values: TableFilterValue[] = [];
  for (const child of item.children) {
    values.push(...collectFilterItemValues(child));
  }
  return values;
}

/** 按关键字过滤扁平或树形筛选项 */
export function filterColumnFilterItems(
  items: readonly TableColumnFilterItem[],
  keyword: string,
  customMatcher?: (input: string, item: TableColumnFilterItem) => boolean,
): TableColumnFilterItem[] {
  const trimmed = keyword.trim();
  if (!trimmed) return [...items];
  const lower = trimmed.toLowerCase();

  const matches = (item: TableColumnFilterItem): boolean => {
    if (customMatcher) return customMatcher(trimmed, item);
    const labelText =
      typeof item.text === 'string' || typeof item.text === 'number'
        ? String(item.text)
        : String(item.value);
    return labelText.toLowerCase().includes(lower);
  };

  const result: TableColumnFilterItem[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const nextChildren = filterColumnFilterItems(
        item.children,
        trimmed,
        customMatcher,
      );
      if (nextChildren.length > 0 || matches(item)) {
        result.push({
          ...item,
          children: nextChildren.length > 0 ? nextChildren : item.children,
        });
      }
    } else if (matches(item)) {
      result.push(item);
    }
  }
  return result;
}

/** 树形数据父子关联勾选（checkStrictly=false）：级联更新子孙并向上同步父节点选中态 */
export function toggleTreeRowSelectionCascade<
  T extends Record<string, unknown>,
>(
  dataSource: readonly T[],
  currentKeys: readonly TableRowKey[],
  targetKey: TableRowKey,
  checked: boolean,
  disabledKeySet: ReadonlySet<TableRowKey>,
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
  childrenColumnName = 'children',
): { keys: TableRowKey[]; rows: T[] } {
  interface TreeNodeMeta {
    key: TableRowKey;
    record: T;
    parent: TreeNodeMeta | null;
    children: TreeNodeMeta[];
  }

  const nodeMap = new Map<TableRowKey, TreeNodeMeta>();
  const build = (
    items: readonly T[],
    parent: TreeNodeMeta | null,
  ): TreeNodeMeta[] => {
    return items.map((record, idx) => {
      const key = resolveRowKey(record, idx, rowKey);
      const node: TreeNodeMeta = { key, record, parent, children: [] };
      nodeMap.set(key, node);
      const rawChildren = record[childrenColumnName];
      if (Array.isArray(rawChildren) && rawChildren.length > 0) {
        node.children = build(rawChildren as T[], node);
      }
      return node;
    });
  };
  build(dataSource, null);

  const target = nodeMap.get(targetKey);
  const nextSet = new Set<TableRowKey>(currentKeys);
  if (!target || disabledKeySet.has(targetKey)) {
    const rows = Array.from(nextSet)
      .map((k) => nodeMap.get(k)?.record)
      .filter((r): r is T => r !== undefined);
    return { keys: Array.from(nextSet), rows };
  }

  // 1. 向下级联勾选 / 取消全部非禁用子孙
  const applyDown = (node: TreeNodeMeta) => {
    if (!disabledKeySet.has(node.key)) {
      if (checked) nextSet.add(node.key);
      else nextSet.delete(node.key);
    }
    for (const child of node.children) {
      applyDown(child);
    }
  };
  applyDown(target);

  // 2. 向上回溯同步每个祖先节点：全部可选子节点都选中则选中父节点，否则取消父节点
  let ancestor = target.parent;
  while (ancestor) {
    if (!disabledKeySet.has(ancestor.key)) {
      const enabledChildren = ancestor.children.filter(
        (c) => !disabledKeySet.has(c.key),
      );
      if (
        enabledChildren.length > 0 &&
        enabledChildren.every((c) => nextSet.has(c.key))
      ) {
        nextSet.add(ancestor.key);
      } else {
        nextSet.delete(ancestor.key);
      }
    }
    ancestor = ancestor.parent;
  }

  const keys = Array.from(nextSet);
  const rows = keys
    .map((k) => nodeMap.get(k)?.record)
    .filter((r): r is T => r !== undefined);
  return { keys, rows };
}

/** 计算树形父子联动模式下处于半选（indeterminate）状态的父节点 key 集合 */
export function computeTreeIndeterminateKeys<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  selectedKeySet: ReadonlySet<TableRowKey>,
  rowKey?: keyof T | ((record: T, index: number) => TableRowKey),
  childrenColumnName = 'children',
): Set<TableRowKey> {
  const indeterminate = new Set<TableRowKey>();

  const visit = (
    record: T,
    idx: number,
  ): { selected: number; total: number } => {
    const key = resolveRowKey(record, idx, rowKey);
    const rawChildren = record[childrenColumnName];
    if (!Array.isArray(rawChildren) || rawChildren.length === 0) {
      return { selected: selectedKeySet.has(key) ? 1 : 0, total: 1 };
    }
    let childSelected = 0;
    let childTotal = 0;
    (rawChildren as T[]).forEach((child, cIdx) => {
      const stats = visit(child, cIdx);
      childSelected += stats.selected;
      childTotal += stats.total;
    });
    if (childSelected > 0 && childSelected < childTotal) {
      indeterminate.add(key);
    }
    return {
      selected: childSelected + (selectedKeySet.has(key) ? 1 : 0),
      total: childTotal + 1,
    };
  };

  dataSource.forEach((record, idx) => {
    visit(record, idx);
  });

  return indeterminate;
}

/** 轻量纵向虚拟滚动窗口计算（纯函数，O(1) 复杂度） */
export interface VirtualWindowRange {
  startIndex: number;
  endIndex: number;
  topSpacerHeight: number;
  bottomSpacerHeight: number;
}

export function computeVirtualWindow(
  totalCount: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  overscan = 5,
): VirtualWindowRange {
  if (totalCount <= 0 || viewportHeight <= 0 || rowHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: totalCount,
      topSpacerHeight: 0,
      bottomSpacerHeight: 0,
    };
  }
  const safeTop = Math.max(0, scrollTop);
  const rawStart = Math.floor(safeTop / rowHeight);
  const visibleCount = Math.ceil(viewportHeight / rowHeight);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalCount, rawStart + visibleCount + overscan);
  return {
    startIndex,
    endIndex,
    topSpacerHeight: startIndex * rowHeight,
    bottomSpacerHeight: Math.max(0, (totalCount - endIndex) * rowHeight),
  };
}

/** 计算挂载到 body Portal 的表格浮层（筛选/快捷选择）防裁切固定坐标 */
export function computeTablePopupPosition(
  triggerRect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>,
  popupSize: { width: number; height: number },
  viewport: { width: number; height: number },
  preferredAlign: 'left' | 'right' = 'left',
  gap = 4,
  padding = 8,
): { top: number; left: number } {
  const { width: popW, height: popH } = popupSize;
  const { width: viewW, height: viewH } = viewport;

  let left =
    preferredAlign === 'right' ? triggerRect.right - popW : triggerRect.left;
  if (left + popW > viewW - padding) {
    left = triggerRect.right - popW;
  }
  if (left < padding) {
    left = triggerRect.left;
  }
  left = Math.max(
    padding,
    Math.min(left, Math.max(padding, viewW - popW - padding)),
  );

  let top = triggerRect.bottom + gap;
  if (top + popH > viewH - padding && triggerRect.top - gap - popH >= padding) {
    top = triggerRect.top - gap - popH;
  }
  top = Math.max(padding, top);

  return { top: Math.round(top), left: Math.round(left) };
}
