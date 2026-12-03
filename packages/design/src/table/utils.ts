/** 表格行键类型（与 React.Key 兼容，不依赖 React 运行时） */
export type TableRowKey = string | number | bigint;

/** 表格排序方向 */
export type TableSortOrder = 'ascend' | 'descend' | null;

/** 排序所需的最小列元信息 */
export interface SortableColumnMeta<T extends Record<string, unknown>> {
  key: string;
  dataIndex?: keyof T | string;
  sorter?: boolean | ((a: T, b: T) => number);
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

/** 获取下一次点击排序后的排序状态（null -> ascend -> descend -> null） */
export function getNextSortOrder(current: TableSortOrder): TableSortOrder {
  if (current === null) return 'ascend';
  if (current === 'ascend') return 'descend';
  return null;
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

/** 按指定列与排序方向返回排序后的新数组（不修改原数组） */
export function sortTableData<T extends Record<string, unknown>>(
  dataSource: readonly T[],
  column: SortableColumnMeta<T> | undefined,
  order: TableSortOrder,
): T[] {
  if (!order || !column || !column.sorter || dataSource.length <= 1) {
    return [...dataSource];
  }

  const factor = order === 'descend' ? -1 : 1;
  const field = (column.dataIndex ?? column.key) as string;

  return [...dataSource].sort((a, b) => {
    const baseResult =
      typeof column.sorter === 'function'
        ? column.sorter(a, b)
        : compareTableValues(a[field], b[field]);
    return baseResult * factor;
  });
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

/** 全选或取消全选所有可选行（保留原本已选中的 disabled 行） */
export function toggleSelectAllRows<T extends Record<string, unknown>>(
  allRows: readonly SelectableRowMeta<T>[],
  currentKeys: readonly TableRowKey[],
  selectAll: boolean,
): { keys: TableRowKey[]; rows: T[] } {
  const rowMap = new Map<TableRowKey, SelectableRowMeta<T>>();
  for (const item of allRows) {
    rowMap.set(item.key, item);
  }

  const nextKeySet = new Set<TableRowKey>(currentKeys);
  for (const item of allRows) {
    if (item.disabled) continue;
    if (selectAll) {
      nextKeySet.add(item.key);
    } else {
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

  return { keys, rows };
}

/** 切换单行的选中状态（disabled 行直接忽略） */
export function toggleSingleRowSelection<T extends Record<string, unknown>>(
  allRows: readonly SelectableRowMeta<T>[],
  currentKeys: readonly TableRowKey[],
  targetKey: TableRowKey,
  checked: boolean,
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
