/** 级联单节点值类型 */
export type CascaderOptionValue = string | number;

/** 级联单选值（由根到目标节点的路径值数组） */
export type CascaderSingleValue = CascaderOptionValue[];

/** 级联多选值（多条路径值数组） */
export type CascaderMultipleValue = CascaderSingleValue[];

/** 级联选中值联合类型 */
export type CascaderValue = CascaderSingleValue | CascaderMultipleValue;

/** 级联字段名映射配置 */
export interface CascaderFieldNames {
  /** 标签字段名 @default 'label' */
  label?: string;
  /** 值字段名 @default 'value' */
  value?: string;
  /** 子级数组字段名 @default 'children' */
  children?: string;
}

/** 已解析的级联字段名 */
export interface ResolvedCascaderFieldNames {
  label: string;
  value: string;
  children: string;
}

/** 供纯算法使用的无 React 依赖级联选项结构 */
export interface CascaderOptionLike {
  value?: CascaderOptionValue;
  label?: unknown;
  children?: CascaderOptionLike[];
  disabled?: boolean;
  isLeaf?: boolean;
  [field: string]: unknown;
}

/** 扁平路径项（用于搜索与多选级联） */
export interface FlattenedCascaderPath<
  T extends CascaderOptionLike = CascaderOptionLike,
> {
  valuePath: CascaderSingleValue;
  labelPath: string[];
  optionPath: T[];
  disabled: boolean;
  serializedKey: string;
}

/** 规范化 fieldNames */
export function resolveCascaderFieldNames(
  fieldNames?: CascaderFieldNames,
): ResolvedCascaderFieldNames {
  return {
    label: fieldNames?.label || 'label',
    value: fieldNames?.value || 'value',
    children: fieldNames?.children || 'children',
  };
}

/** 提取选项值 */
export function getCascaderOptionValue(
  option: CascaderOptionLike,
  fields: ResolvedCascaderFieldNames,
): CascaderOptionValue {
  const raw = option[fields.value];
  if (typeof raw === 'string' || typeof raw === 'number') {
    return raw;
  }
  if (typeof option.value === 'string' || typeof option.value === 'number') {
    return option.value;
  }
  return '';
}

/** 提取选项字符串标签（用于展示与搜索） */
export function getCascaderOptionLabelText(
  option: CascaderOptionLike,
  fields: ResolvedCascaderFieldNames,
): string {
  const raw = option[fields.label];
  if (typeof raw === 'string' || typeof raw === 'number') {
    return String(raw);
  }
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return String(option.label);
  }
  return String(getCascaderOptionValue(option, fields));
}

/** 提取子级选项列表 */
export function getCascaderOptionChildren<T extends CascaderOptionLike>(
  option: T,
  fields: ResolvedCascaderFieldNames,
): T[] {
  const raw = option[fields.children];
  return Array.isArray(raw) ? (raw as T[]) : [];
}

/** 判断选项是否为叶子节点 */
export function isCascaderOptionLeaf<T extends CascaderOptionLike>(
  option: T,
  fields: ResolvedCascaderFieldNames,
): boolean {
  if (option.isLeaf !== undefined) return Boolean(option.isLeaf);
  return getCascaderOptionChildren(option, fields).length === 0;
}

/** 将路径序列化为稳定唯一键（区分 number 与 string） */
export function serializeCascaderPath(path: CascaderSingleValue): string {
  return path.map((seg) => `${typeof seg}:${String(seg)}`).join('\u0000');
}

/** 根据值路径查找对应的选项对象路径 */
export function findCascaderOptionPath<T extends CascaderOptionLike>(
  options: T[],
  valuePath: CascaderSingleValue,
  fields: ResolvedCascaderFieldNames,
): T[] {
  if (!Array.isArray(options) || !Array.isArray(valuePath)) return [];
  const result: T[] = [];
  let currentList = options;

  for (const val of valuePath) {
    const matched = currentList.find(
      (opt) => opt && getCascaderOptionValue(opt, fields) === val,
    );
    if (!matched) break;
    result.push(matched);
    currentList = getCascaderOptionChildren(matched, fields);
  }

  return result;
}

/** 根据当前激活展开路径生成各级展示列 */
export function getCascaderColumns<T extends CascaderOptionLike>(
  options: T[],
  activePath: CascaderSingleValue,
  fields: ResolvedCascaderFieldNames,
): T[][] {
  if (!Array.isArray(options) || options.length === 0) return [];
  const columns: T[][] = [options];
  let currentList = options;

  for (const val of activePath) {
    const matched = currentList.find(
      (opt) => opt && getCascaderOptionValue(opt, fields) === val,
    );
    if (!matched) break;
    const children = getCascaderOptionChildren(matched, fields);
    if (children.length === 0) break;
    columns.push(children);
    currentList = children;
  }

  return columns;
}

/** 将级联树扁平化为可选路径列表（供 showSearch 扁平路径搜索使用） */
export function flattenCascaderPaths<T extends CascaderOptionLike>(
  options: T[],
  fields: ResolvedCascaderFieldNames,
  changeOnSelect = false,
): FlattenedCascaderPath<T>[] {
  const result: FlattenedCascaderPath<T>[] = [];

  const walk = (
    list: T[],
    valuePrefix: CascaderSingleValue,
    labelPrefix: string[],
    optionPrefix: T[],
    parentDisabled: boolean,
  ) => {
    for (const option of list) {
      if (!option || typeof option !== 'object') continue;
      const val = getCascaderOptionValue(option, fields);
      const label = getCascaderOptionLabelText(option, fields);
      const disabled = Boolean(parentDisabled || option.disabled);
      const nextValuePath = [...valuePrefix, val];
      const nextLabelPath = [...labelPrefix, label];
      const nextOptionPath = [...optionPrefix, option];
      const children = getCascaderOptionChildren(option, fields);
      const leaf = isCascaderOptionLeaf(option, fields);

      if (leaf || changeOnSelect) {
        result.push({
          valuePath: nextValuePath,
          labelPath: nextLabelPath,
          optionPath: nextOptionPath,
          disabled,
          serializedKey: serializeCascaderPath(nextValuePath),
        });
      }

      if (children.length > 0) {
        walk(children, nextValuePath, nextLabelPath, nextOptionPath, disabled);
      }
    }
  };

  if (Array.isArray(options)) {
    walk(options, [], [], [], false);
  }

  return result;
}

/** 按关键字过滤扁平路径列表 */
export function filterCascaderPaths<T extends CascaderOptionLike>(
  flatPaths: FlattenedCascaderPath<T>[],
  keyword: string,
  customFilter?: (inputValue: string, path: T[]) => boolean,
): FlattenedCascaderPath<T>[] {
  const trimmed = keyword.trim();
  if (!trimmed) return flatPaths;
  const lower = trimmed.toLowerCase();

  return flatPaths.filter((item) => {
    if (customFilter) {
      return customFilter(trimmed, item.optionPath);
    }
    const joined = item.labelPath.join(' / ').toLowerCase();
    return joined.includes(lower);
  });
}

/** 收集某节点下所有非禁用叶子路径（用于多选级联勾选） */
export function getLeafPathsUnderOption<T extends CascaderOptionLike>(
  option: T,
  currentPath: CascaderSingleValue,
  fields: ResolvedCascaderFieldNames,
): CascaderSingleValue[] {
  if (option.disabled) return [];
  const children = getCascaderOptionChildren(option, fields);
  if (isCascaderOptionLeaf(option, fields) || children.length === 0) {
    return [currentPath];
  }

  const leaves: CascaderSingleValue[] = [];
  for (const child of children) {
    if (!child || child.disabled) continue;
    const childVal = getCascaderOptionValue(child, fields);
    leaves.push(
      ...getLeafPathsUnderOption(child, [...currentPath, childVal], fields),
    );
  }
  return leaves;
}

/** 计算多选模式下某节点的勾选状态（checked 与 indeterminate 半选态） */
export function getMultipleOptionCheckState<T extends CascaderOptionLike>(
  option: T,
  currentPath: CascaderSingleValue,
  selectedKeySet: Set<string>,
  fields: ResolvedCascaderFieldNames,
  changeOnSelect = false,
): { checked: boolean; indeterminate: boolean } {
  const selfKey = serializeCascaderPath(currentPath);
  if (changeOnSelect || isCascaderOptionLeaf(option, fields)) {
    return { checked: selectedKeySet.has(selfKey), indeterminate: false };
  }

  const leaves = getLeafPathsUnderOption(option, currentPath, fields);
  if (leaves.length === 0) {
    return { checked: selectedKeySet.has(selfKey), indeterminate: false };
  }

  let selectedCount = 0;
  for (const leafPath of leaves) {
    if (selectedKeySet.has(serializeCascaderPath(leafPath))) {
      selectedCount += 1;
    }
  }

  if (selectedCount === 0) {
    return { checked: false, indeterminate: false };
  }
  if (selectedCount === leaves.length) {
    return { checked: true, indeterminate: false };
  }
  return { checked: false, indeterminate: true };
}
