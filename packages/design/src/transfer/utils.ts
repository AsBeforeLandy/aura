/** 穿梭框列表方向 */
export type TransferDirection = 'left' | 'right';

/** 穿梭框数据项基础结构 */
export interface TransferItem {
  /** 唯一标识键 */
  key: string;
  /** 展示标题 */
  title?: string;
  /** 补充描述信息 */
  description?: string;
  /** 是否禁用该项 */
  disabled?: boolean;
  /** 允许携带自定义业务扩展字段 */
  [k: string]: unknown;
}

/** 穿梭框分页配置 */
export interface TransferPaginationConfig {
  /** 每页显示条数
   *  @default 10
   */
  pageSize?: number;
  /** 是否使用简洁分页模式
   *  @default true
   */
  simple?: boolean;
}

/** 根据 targetKeys 将数据源分区为左右两侧列表 */
export function partitionTransferData<T extends TransferItem>(
  dataSource: T[] = [],
  targetKeys: string[] = [],
): {
  leftItems: T[];
  rightItems: T[];
  targetKeySet: Set<string>;
} {
  const targetKeySet = new Set(Array.isArray(targetKeys) ? targetKeys : []);
  const leftItems: T[] = [];
  const rightItems: T[] = [];

  if (!Array.isArray(dataSource)) {
    return { leftItems, rightItems, targetKeySet };
  }

  for (const item of dataSource) {
    if (!item || typeof item.key !== 'string') continue;
    if (targetKeySet.has(item.key)) {
      rightItems.push(item);
    } else {
      leftItems.push(item);
    }
  }

  return { leftItems, rightItems, targetKeySet };
}

/** 默认搜索过滤函数（按 title / description / key 大小写不敏感包含匹配） */
export function defaultTransferFilterOption<T extends TransferItem>(
  inputValue: string,
  item: T,
): boolean {
  const keyword = inputValue.trim().toLowerCase();
  if (!keyword) return true;
  const hay = [item.title ?? '', item.description ?? '', item.key]
    .join(' ')
    .toLowerCase();
  return hay.includes(keyword);
}

/** 根据搜索关键词过滤当前侧数据 */
export function filterTransferItems<T extends TransferItem>(
  items: T[],
  searchValue: string,
  direction: TransferDirection,
  filterOption?: (
    inputValue: string,
    item: T,
    direction: TransferDirection,
  ) => boolean,
): T[] {
  const trimmed = searchValue.trim();
  if (!trimmed) return items;
  if (typeof filterOption === 'function') {
    return items.filter((item) =>
      Boolean(filterOption(searchValue, item, direction)),
    );
  }
  return items.filter((item) => defaultTransferFilterOption(searchValue, item));
}

/** 计算分页切片与合法页码 */
export function paginateTransferItems<T>(
  items: T[],
  currentPage: number,
  pageSize: number,
): {
  pageItems: T[];
  totalPages: number;
  safePage: number;
} {
  const validSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / validSize));
  const safePage = Math.min(Math.max(1, Math.floor(currentPage)), totalPages);
  const start = (safePage - 1) * validSize;
  return {
    pageItems: items.slice(start, start + validSize),
    totalPages,
    safePage,
  };
}

/** 计算面板全选复选框状态（自动跳过 disabled 项） */
export function computeSelectAllState<T extends TransferItem>(
  items: T[],
  selectedSet: Set<string>,
  panelDisabled: boolean,
): {
  selectableKeys: string[];
  checkedCount: number;
  allChecked: boolean;
  indeterminate: boolean;
} {
  const selectableKeys: string[] = [];
  let checkedCount = 0;

  for (const item of items) {
    if (panelDisabled || item.disabled) continue;
    selectableKeys.push(item.key);
    if (selectedSet.has(item.key)) {
      checkedCount += 1;
    }
  }

  const allChecked =
    selectableKeys.length > 0 && checkedCount === selectableKeys.length;
  const indeterminate =
    checkedCount > 0 && checkedCount < selectableKeys.length;

  return {
    selectableKeys,
    checkedCount,
    allChecked,
    indeterminate,
  };
}

/** 计算穿梭移动后的最新 targetKeys（保持原有顺序且不重复） */
export function computeMoveResult(
  currentTargetKeys: string[],
  direction: TransferDirection,
  moveKeys: string[],
): string[] {
  const moveSet = new Set(moveKeys);
  if (direction === 'right') {
    const existing = new Set(currentTargetKeys);
    const appended = moveKeys.filter((key) => !existing.has(key));
    return [...currentTargetKeys, ...appended];
  }
  return currentTargetKeys.filter((key) => !moveSet.has(key));
}
