import type { ReactNode } from 'react';

/** 自动完成单个建议项 */
export interface AutoCompleteOption {
  /** 选项值（选中后回填至输入框） */
  value: string;
  /** 展示标签（缺省时展示 value） */
  label?: ReactNode;
  /** 是否禁用该选项 */
  disabled?: boolean;
  /** 允许携带自定义业务字段 */
  [key: string]: unknown;
}

/** 自动完成分组建议项 */
export interface AutoCompleteOptionGroup {
  /** 分组标题 */
  label: ReactNode;
  /** 该分组下的选项列表 */
  options: AutoCompleteOption[];
}

/** 自动完成选项联合类型（支持平铺选项与分组选项混排） */
export type AutoCompleteOptionItem =
  AutoCompleteOption | AutoCompleteOptionGroup;

/** 自动完成过滤函数签名 */
export type AutoCompleteFilterFn = (
  inputValue: string,
  option: AutoCompleteOption,
) => boolean;

/** 内部渲染行结构 */
export type AutoCompleteRenderRow =
  | { type: 'group'; label: ReactNode; key: string }
  | {
      type: 'option';
      option: AutoCompleteOption;
      optionIndex: number;
      key: string;
    };

/** 判断是否为分组项 */
export function isAutoCompleteOptionGroup(
  item: AutoCompleteOptionItem,
): item is AutoCompleteOptionGroup {
  return (
    typeof item === 'object' &&
    item !== null &&
    'options' in item &&
    Array.isArray(item.options)
  );
}

/** 将可能包含分组的选项列表扁平化为纯选项数组 */
export function flattenAutoCompleteOptions(
  items: AutoCompleteOptionItem[] = [],
): AutoCompleteOption[] {
  const result: AutoCompleteOption[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    if (isAutoCompleteOptionGroup(item)) {
      for (const child of item.options) {
        if (child && typeof child === 'object') {
          result.push(child);
        }
      }
    } else {
      result.push(item);
    }
  }
  return result;
}

/** 提取可用于文本搜索的选项文本 */
export function getOptionSearchText(option: AutoCompleteOption): string {
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return `${option.value} ${String(option.label)}`;
  }
  return String(option.value ?? '');
}

/** 默认大小写不敏感匹配规则 */
export function defaultFilterAutoCompleteOption(
  inputValue: string,
  option: AutoCompleteOption,
): boolean {
  const keyword = inputValue.trim().toLowerCase();
  if (!keyword) return true;
  return getOptionSearchText(option).toLowerCase().includes(keyword);
}

/** 根据过滤策略构建渲染行与扁平可选列表 */
export function buildAutoCompleteRows(
  items: AutoCompleteOptionItem[] = [],
  inputValue: string,
  filterOption: boolean | AutoCompleteFilterFn = true,
): {
  rows: AutoCompleteRenderRow[];
  filteredOptions: AutoCompleteOption[];
} {
  const rows: AutoCompleteRenderRow[] = [];
  const filteredOptions: AutoCompleteOption[] = [];

  const matcher = (option: AutoCompleteOption): boolean => {
    if (filterOption === false) return true;
    if (typeof filterOption === 'function') {
      return Boolean(filterOption(inputValue, option));
    }
    return defaultFilterAutoCompleteOption(inputValue, option);
  };

  let groupIdx = 0;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    if (isAutoCompleteOptionGroup(item)) {
      const matchedChildren = item.options.filter(
        (child) => child && typeof child === 'object' && matcher(child),
      );
      if (matchedChildren.length > 0) {
        const gKey = `group-${groupIdx}`;
        groupIdx += 1;
        rows.push({
          type: 'group',
          label: item.label,
          key: gKey,
        });
        for (const child of matchedChildren) {
          const optionIndex = filteredOptions.length;
          filteredOptions.push(child);
          rows.push({
            type: 'option',
            option: child,
            optionIndex,
            key: `opt-${optionIndex}-${child.value}`,
          });
        }
      }
    } else if (matcher(item)) {
      const optionIndex = filteredOptions.length;
      filteredOptions.push(item);
      rows.push({
        type: 'option',
        option: item,
        optionIndex,
        key: `opt-${optionIndex}-${item.value}`,
      });
    }
  }

  return { rows, filteredOptions };
}

/**
 * 在过滤后的选项中查找下一个可用（非禁用）索引，支持首尾循环；
 * 若所有选项均禁用或列表为空则返回 -1。
 */
export function findNextEnabledIndex(
  options: AutoCompleteOption[],
  currentIndex: number,
  step: 1 | -1,
): number {
  const len = options.length;
  if (len === 0) return -1;

  let index =
    currentIndex < 0 || currentIndex >= len
      ? step === 1
        ? 0
        : len - 1
      : (currentIndex + step + len) % len;

  for (let i = 0; i < len; i += 1) {
    if (!options[index]?.disabled) {
      return index;
    }
    index = (index + step + len) % len;
  }

  return -1;
}
