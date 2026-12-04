import type React from 'react';

/** 单个选项 */
export interface SelectOption {
  /** 选项展示标签 */
  label: React.ReactNode;
  /** 选项唯一值 */
  value: string | number;
  /** 是否禁用该选项 */
  disabled?: boolean;
}

/** 分组选项 */
export interface SelectOptionGroup {
  /** 分组标题 */
  label: React.ReactNode;
  /** 分组下的选项列表 */
  options: SelectOption[];
  /** 可选分组唯一键 */
  key?: string | number;
}

/** 选项或分组的联合类型（支持混合配置） */
export type SelectOptionItem = SelectOption | SelectOptionGroup;

/** labelInValue 模式下的值形态 */
export interface LabelInValueObject {
  value: string | number;
  label?: React.ReactNode;
}

/** 对外值形态（受 labelInValue 影响） */
export type SelectOutValue =
  | string
  | number
  | (string | number)[]
  | LabelInValueObject
  | LabelInValueObject[];

/** 下拉列表扁平渲染行（供常规与虚拟滚动共用） */
export type SelectRenderRow =
  | {
      type: 'group';
      key: string;
      label: React.ReactNode;
    }
  | {
      type: 'option';
      key: string;
      option: SelectOption;
      flatIndex: number;
      isCreated?: boolean;
    };

/** 虚拟滚动窗口计算结果 */
export interface VirtualWindow {
  startIndex: number;
  endIndex: number;
  offsetY: number;
  totalHeight: number;
}

/** 类型守卫：判断条目是否为选项分组 */
export function isOptionGroup(
  item: SelectOptionItem,
): item is SelectOptionGroup {
  return (
    typeof item === 'object' &&
    item !== null &&
    'options' in item &&
    Array.isArray(item.options)
  );
}

/** 将支持分组的选项列表拍平为一维选项数组 */
export function flattenSelectOptions(
  items: SelectOptionItem[],
): SelectOption[] {
  const result: SelectOption[] = [];
  for (const item of items) {
    if (isOptionGroup(item)) {
      for (const opt of item.options) {
        result.push(opt);
      }
    } else {
      result.push(item);
    }
  }
  return result;
}

/** 从拍平选项中查找显示标签（找不到时回退原始值，兼容 tags 自定义标签） */
export function getOptionLabel(
  flatOptions: SelectOption[],
  val: string | number,
  fallbackLabels?: Map<string | number, React.ReactNode>,
): React.ReactNode {
  const opt = flatOptions.find((o) => o.value === val);
  if (opt) return opt.label;
  if (fallbackLabels && fallbackLabels.has(val)) {
    return fallbackLabels.get(val);
  }
  return val;
}

/** 把外部传入的值（可能 labelInValue）归一化为内部原始值 */
export function toRawValue(
  val: SelectOutValue | undefined,
  labelInValue: boolean,
): string | number | (string | number)[] | undefined {
  if (val === undefined) return undefined;
  if (labelInValue) {
    if (Array.isArray(val)) {
      return (val as LabelInValueObject[]).map((o) => o.value);
    }
    return (val as LabelInValueObject).value;
  }
  return val as string | number | (string | number)[];
}

/** 把内部原始值转换为对外值（labelInValue 时包裹 label） */
export function toOutValue(
  raw: string | number | (string | number)[],
  labelInValue: boolean,
  flatOptions: SelectOption[],
  fallbackLabels?: Map<string | number, React.ReactNode>,
): SelectOutValue {
  if (labelInValue) {
    const wrap = (val: string | number): LabelInValueObject => ({
      value: val,
      label: getOptionLabel(flatOptions, val, fallbackLabels),
    });
    return Array.isArray(raw) ? raw.map(wrap) : wrap(raw);
  }
  return raw;
}

/** 判断某个值是否已被选中 */
export function isOptionSelected(
  currentValue: string | number | (string | number)[] | undefined,
  optionValue: string | number,
): boolean {
  if (currentValue === undefined) return false;
  if (Array.isArray(currentValue)) return currentValue.includes(optionValue);
  return currentValue === optionValue;
}

/** 判断单个选项是否命中搜索关键字 */
export function matchesSelectOption(
  option: SelectOption,
  searchText: string,
  filterOption?:
    boolean | ((inputValue: string, option: SelectOption) => boolean),
): boolean {
  if (!searchText) return true;
  if (filterOption === false) return true;
  if (typeof filterOption === 'function') {
    return filterOption(searchText, option);
  }
  const label =
    typeof option.label === 'string'
      ? option.label
      : String(option.label ?? '');
  return label.toLowerCase().includes(searchText.toLowerCase());
}

/** 构建下拉渲染行与可选扁平列表（支持分组、过滤与 tags 实时建项） */
export function buildSelectRows(
  items: SelectOptionItem[],
  searchText: string,
  filterOption:
    | boolean
    | ((inputValue: string, option: SelectOption) => boolean)
    | undefined,
  isTags: boolean,
): {
  rows: SelectRenderRow[];
  selectableOptions: SelectOption[];
  optionRowIndices: number[];
} {
  const rows: SelectRenderRow[] = [];
  const selectableOptions: SelectOption[] = [];
  const optionRowIndices: number[] = [];

  const flatAll = flattenSelectOptions(items);
  const trimmedSearch = searchText.trim();

  // tags 模式下，若输入的新词不在已有选项中，则在顶部插入候选创建项
  if (isTags && trimmedSearch) {
    const existsExact = flatAll.some(
      (opt) => String(opt.value) === trimmedSearch,
    );
    if (!existsExact) {
      const createdOption: SelectOption = {
        label: trimmedSearch,
        value: trimmedSearch,
      };
      optionRowIndices.push(rows.length);
      rows.push({
        type: 'option',
        key: `__tag_create_${trimmedSearch}`,
        option: createdOption,
        flatIndex: selectableOptions.length,
        isCreated: true,
      });
      selectableOptions.push(createdOption);
    }
  }

  items.forEach((item, groupIdx) => {
    if (isOptionGroup(item)) {
      const matchedChildren = item.options.filter((opt) =>
        matchesSelectOption(opt, searchText, filterOption),
      );
      if (matchedChildren.length === 0) return;

      const groupKey =
        item.key !== undefined ? String(item.key) : `group-${groupIdx}`;
      rows.push({
        type: 'group',
        key: `g-${groupKey}`,
        label: item.label,
      });

      for (const opt of matchedChildren) {
        optionRowIndices.push(rows.length);
        rows.push({
          type: 'option',
          key: `o-${String(opt.value)}`,
          option: opt,
          flatIndex: selectableOptions.length,
        });
        selectableOptions.push(opt);
      }
    } else if (matchesSelectOption(item, searchText, filterOption)) {
      optionRowIndices.push(rows.length);
      rows.push({
        type: 'option',
        key: `o-${String(item.value)}`,
        option: item,
        flatIndex: selectableOptions.length,
      });
      selectableOptions.push(item);
    }
  });

  return { rows, selectableOptions, optionRowIndices };
}

/** 计算轻量虚拟滚动的可见切片窗口 */
export function computeVirtualWindow(
  totalCount: number,
  scrollTop: number,
  viewportHeight: number,
  itemHeight: number,
  overscan = 4,
): VirtualWindow {
  const safeItemHeight = Math.max(1, itemHeight);
  const totalHeight = totalCount * safeItemHeight;
  if (totalCount === 0) {
    return { startIndex: 0, endIndex: 0, offsetY: 0, totalHeight: 0 };
  }
  const safeScrollTop = Math.max(0, scrollTop);
  const visibleCount = Math.ceil(viewportHeight / safeItemHeight);
  const rawStart = Math.floor(safeScrollTop / safeItemHeight);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalCount, rawStart + visibleCount + overscan);
  return {
    startIndex,
    endIndex,
    offsetY: startIndex * safeItemHeight,
    totalHeight,
  };
}
