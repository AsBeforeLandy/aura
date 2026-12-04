/** 树节点字段映射配置 */
export interface TreeFieldNames {
  /** 节点标题字段名 @default 'title' */
  title?: string;
  /** 节点唯一键字段名 @default 'key' */
  key?: string;
  /** 子节点数组字段名 @default 'children' */
  children?: string;
}

/** 已解析的树节点字段名 */
export interface ResolvedTreeFieldNames {
  title: string;
  key: string;
  children: string;
}

/** 供纯树算法使用的无 React 依赖节点结构 */
export interface TreeNodeLike {
  key?: string;
  children?: TreeNodeLike[];
  disabled?: boolean;
  disableCheckbox?: boolean;
  selectable?: boolean;
  isLeaf?: boolean;
  [field: string]: unknown;
}

/** 树节点索引项 */
export interface IndexedTreeNode<T extends TreeNodeLike = TreeNodeLike> {
  key: string;
  parentKey: string | null;
  level: number;
  isLeaf: boolean;
  disabled: boolean;
  disableCheckbox: boolean;
  selectable: boolean;
  childrenKeys: string[];
  raw: T;
}

/** 整棵树的快速查找索引 */
export interface TreeIndex<T extends TreeNodeLike = TreeNodeLike> {
  keyMap: Map<string, IndexedTreeNode<T>>;
  rootKeys: string[];
  allParentKeys: string[];
}

/** 可见扁平节点（用于列表渲染与键盘导航） */
export interface FlattenedTreeNode<T extends TreeNodeLike = TreeNodeLike> {
  key: string;
  parentKey: string | null;
  level: number;
  isLeaf: boolean;
  disabled: boolean;
  disableCheckbox: boolean;
  selectable: boolean;
  isLastChild: boolean;
  /** 各祖先层级是否需要绘制延续连接线（showLine 模式） */
  ancestorHasNextSibling: boolean[];
  raw: T;
}

/** 复选框级联计算结果 */
export interface CascadeCheckedResult {
  checkedKeys: string[];
  halfCheckedKeys: string[];
}

/** 规范化 fieldNames 配置 */
export function resolveTreeFieldNames(
  fieldNames?: TreeFieldNames,
): ResolvedTreeFieldNames {
  return {
    title: fieldNames?.title || 'title',
    key: fieldNames?.key || 'key',
    children: fieldNames?.children || 'children',
  };
}

/** 从节点中提取唯一字符串键 */
export function getTreeNodeKey(
  node: TreeNodeLike,
  fields: ResolvedTreeFieldNames,
  fallbackKey: string,
): string {
  const rawVal = node[fields.key];
  if (typeof rawVal === 'string' && rawVal.length > 0) {
    return rawVal;
  }
  if (typeof rawVal === 'number') {
    return String(rawVal);
  }
  if (typeof node.key === 'string' && node.key.length > 0) {
    return node.key;
  }
  return fallbackKey;
}

/** 从节点中提取子节点数组 */
export function getTreeNodeChildren<T extends TreeNodeLike>(
  node: T,
  fields: ResolvedTreeFieldNames,
): T[] {
  const rawChildren = node[fields.children];
  return Array.isArray(rawChildren) ? (rawChildren as T[]) : [];
}

/** 构建整棵树的 Map 索引，支持 O(1) 查找父子与状态 */
export function buildTreeIndex<T extends TreeNodeLike>(
  treeData: T[],
  fields: ResolvedTreeFieldNames,
  treeDisabled = false,
  treeSelectable = true,
): TreeIndex<T> {
  const keyMap = new Map<string, IndexedTreeNode<T>>();
  const rootKeys: string[] = [];
  const allParentKeys: string[] = [];

  const traverse = (
    nodes: T[],
    parentKey: string | null,
    level: number,
    pathPrefix: string,
  ): string[] => {
    const keys: string[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node || typeof node !== 'object') continue;
      const fallback = pathPrefix ? `${pathPrefix}-${i}` : String(i);
      const key = getTreeNodeKey(node, fields, fallback);
      const children = getTreeNodeChildren(node, fields);
      const isLeaf =
        node.isLeaf !== undefined
          ? Boolean(node.isLeaf)
          : children.length === 0;
      const disabled = Boolean(treeDisabled || node.disabled);
      const disableCheckbox = Boolean(disabled || node.disableCheckbox);
      const selectable =
        !disabled &&
        (node.selectable !== undefined
          ? Boolean(node.selectable)
          : treeSelectable);

      const childrenKeys = isLeaf
        ? []
        : traverse(children, key, level + 1, fallback);

      if (!isLeaf && childrenKeys.length > 0) {
        allParentKeys.push(key);
      }

      keyMap.set(key, {
        key,
        parentKey,
        level,
        isLeaf,
        disabled,
        disableCheckbox,
        selectable,
        childrenKeys,
        raw: node,
      });

      keys.push(key);
    }
    return keys;
  };

  if (Array.isArray(treeData)) {
    rootKeys.push(...traverse(treeData, null, 0, ''));
  }

  return { keyMap, rootKeys, allParentKeys };
}

/** 仅展平当前已展开的可见节点，供渲染与键盘方向键导航复用 */
export function flattenVisibleTreeNodes<T extends TreeNodeLike>(
  treeData: T[],
  expandedKeys: Set<string>,
  fields: ResolvedTreeFieldNames,
  index: TreeIndex<T>,
): FlattenedTreeNode<T>[] {
  const result: FlattenedTreeNode<T>[] = [];

  const visit = (
    nodes: T[],
    parentKey: string | null,
    level: number,
    pathPrefix: string,
    ancestorHasNextSibling: boolean[],
  ) => {
    const validNodes: Array<{ node: T; fallback: string }> = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node || typeof node !== 'object') continue;
      const fallback = pathPrefix ? `${pathPrefix}-${i}` : String(i);
      validNodes.push({ node, fallback });
    }

    for (let i = 0; i < validNodes.length; i += 1) {
      const { node, fallback } = validNodes[i];
      const key = getTreeNodeKey(node, fields, fallback);
      const indexed = index.keyMap.get(key);
      if (!indexed) continue;
      const isLastChild = i === validNodes.length - 1;

      result.push({
        key,
        parentKey,
        level,
        isLeaf: indexed.isLeaf,
        disabled: indexed.disabled,
        disableCheckbox: indexed.disableCheckbox,
        selectable: indexed.selectable,
        isLastChild,
        ancestorHasNextSibling,
        raw: node,
      });

      if (!indexed.isLeaf && expandedKeys.has(key)) {
        const children = getTreeNodeChildren(node, fields);
        if (children.length > 0) {
          visit(children, key, level + 1, fallback, [
            ...ancestorHasNextSibling,
            !isLastChild,
          ]);
        }
      }
    }
  };

  if (Array.isArray(treeData)) {
    visit(treeData, null, 0, '', []);
  }

  return result;
}

/** 向下收集所有可勾选（未禁用复选框）的子孙节点 key */
function collectCheckableDescendants<T extends TreeNodeLike>(
  startKey: string,
  index: TreeIndex<T>,
  target: string[],
): void {
  const node = index.keyMap.get(startKey);
  if (!node) return;
  for (const childKey of node.childrenKeys) {
    const child = index.keyMap.get(childKey);
    if (!child) continue;
    if (!child.disableCheckbox) {
      target.push(childKey);
    }
    collectCheckableDescendants(childKey, index, target);
  }
}

/**
 * 按自底向上的后序聚合计算父子联动选中态与半选态：
 * - 若某父节点所有可勾选子节点均全选，则父节点本身也视为全选；
 * - 若部分子节点被选中或存在半选子节点，则父节点进入 halfCheckedKeys。
 */
export function computeCascadeCheckedState<T extends TreeNodeLike>(
  rawCheckedKeys: string[],
  index: TreeIndex<T>,
): CascadeCheckedResult {
  const checkedSet = new Set<string>();

  // 1. 向下填充：外部直接传入父节点 key 时，自动级联勾选可勾选后代
  for (const key of rawCheckedKeys) {
    const node = index.keyMap.get(key);
    if (!node) continue;
    checkedSet.add(key);
    if (!node.disableCheckbox) {
      const descendants: string[] = [];
      collectCheckableDescendants(key, index, descendants);
      for (const descKey of descendants) {
        checkedSet.add(descKey);
      }
    }
  }

  const halfCheckedSet = new Set<string>();

  // 2. 自底向上后序聚合
  const evaluate = (key: string): { checked: boolean; half: boolean } => {
    const node = index.keyMap.get(key);
    if (!node) return { checked: false, half: false };

    if (node.childrenKeys.length === 0) {
      return { checked: checkedSet.has(key), half: false };
    }

    let checkableChildCount = 0;
    let checkedCheckableChildCount = 0;
    let hasAnyCheckedOrHalf = false;

    for (const childKey of node.childrenKeys) {
      const child = index.keyMap.get(childKey);
      if (!child) continue;
      const childState = evaluate(childKey);
      if (childState.checked || childState.half) {
        hasAnyCheckedOrHalf = true;
      }
      if (!child.disableCheckbox) {
        checkableChildCount += 1;
        if (childState.checked) {
          checkedCheckableChildCount += 1;
        }
      }
    }

    if (checkableChildCount === 0) {
      const selfChecked = checkedSet.has(key);
      if (!selfChecked && hasAnyCheckedOrHalf) {
        halfCheckedSet.add(key);
        return { checked: false, half: true };
      }
      return { checked: selfChecked, half: false };
    }

    if (checkedCheckableChildCount === checkableChildCount) {
      if (!node.disableCheckbox) {
        checkedSet.add(key);
        halfCheckedSet.delete(key);
        return { checked: true, half: false };
      }
      const selfChecked = checkedSet.has(key);
      if (!selfChecked) {
        halfCheckedSet.add(key);
        return { checked: false, half: true };
      }
      return { checked: true, half: false };
    }

    checkedSet.delete(key);
    if (checkedCheckableChildCount > 0 || hasAnyCheckedOrHalf) {
      halfCheckedSet.add(key);
      return { checked: false, half: true };
    }

    halfCheckedSet.delete(key);
    return { checked: false, half: false };
  };

  for (const rootKey of index.rootKeys) {
    evaluate(rootKey);
  }

  return {
    checkedKeys: Array.from(checkedSet),
    halfCheckedKeys: Array.from(halfCheckedSet),
  };
}

/** 切换单个节点的级联复选框状态，返回规范化后的 checkedKeys 与 halfCheckedKeys */
export function toggleCascadeCheck<T extends TreeNodeLike>(
  targetKey: string,
  nextChecked: boolean,
  currentCheckedKeys: string[],
  index: TreeIndex<T>,
): CascadeCheckedResult {
  const node = index.keyMap.get(targetKey);
  if (!node || node.disableCheckbox) {
    return computeCascadeCheckedState(currentCheckedKeys, index);
  }

  // 先基于当前精确集合（仅保留叶子或已单独勾选项，避免取消子节点时父节点残留再次向下填充）
  const nextSet = new Set<string>(currentCheckedKeys);

  // 移除所有祖先（因为取消某子节点时，祖先不再全选，由后续自底向上重新判定）
  if (!nextChecked) {
    let ancestorKey = node.parentKey;
    while (ancestorKey !== null) {
      nextSet.delete(ancestorKey);
      ancestorKey = index.keyMap.get(ancestorKey)?.parentKey ?? null;
    }
  }

  const descendants: string[] = [];
  collectCheckableDescendants(targetKey, index, descendants);

  if (nextChecked) {
    nextSet.add(targetKey);
    for (const descKey of descendants) {
      nextSet.add(descKey);
    }
  } else {
    nextSet.delete(targetKey);
    for (const descKey of descendants) {
      nextSet.delete(descKey);
    }
  }

  // 若某个父节点在 nextSet 中但它的部分子节点未在 nextSet 中（例如先前包含禁用子节点），
  // 需避免 computeCascadeCheckedState 的第一步向下填充把刚取消的子节点又勾选回来：
  // 只对非目标祖先以外的节点直接做自底向上聚合。
  const halfCheckedSet = new Set<string>();
  const evaluate = (key: string): { checked: boolean; half: boolean } => {
    const cur = index.keyMap.get(key);
    if (!cur) return { checked: false, half: false };
    if (cur.childrenKeys.length === 0) {
      return { checked: nextSet.has(key), half: false };
    }

    let checkableChildCount = 0;
    let checkedCheckableChildCount = 0;
    let hasAnyCheckedOrHalf = false;

    for (const childKey of cur.childrenKeys) {
      const child = index.keyMap.get(childKey);
      if (!child) continue;
      const childState = evaluate(childKey);
      if (childState.checked || childState.half) {
        hasAnyCheckedOrHalf = true;
      }
      if (!child.disableCheckbox) {
        checkableChildCount += 1;
        if (childState.checked) {
          checkedCheckableChildCount += 1;
        }
      }
    }

    if (checkableChildCount === 0) {
      const selfChecked = nextSet.has(key);
      if (!selfChecked && hasAnyCheckedOrHalf) {
        halfCheckedSet.add(key);
        return { checked: false, half: true };
      }
      return { checked: selfChecked, half: false };
    }

    if (checkedCheckableChildCount === checkableChildCount) {
      if (!cur.disableCheckbox) {
        nextSet.add(key);
        halfCheckedSet.delete(key);
        return { checked: true, half: false };
      }
      const selfChecked = nextSet.has(key);
      if (!selfChecked) {
        halfCheckedSet.add(key);
        return { checked: false, half: true };
      }
      return { checked: true, half: false };
    }

    nextSet.delete(key);
    if (checkedCheckableChildCount > 0 || hasAnyCheckedOrHalf) {
      halfCheckedSet.add(key);
      return { checked: false, half: true };
    }

    halfCheckedSet.delete(key);
    return { checked: false, half: false };
  };

  for (const rootKey of index.rootKeys) {
    evaluate(rootKey);
  }

  return {
    checkedKeys: Array.from(nextSet),
    halfCheckedKeys: Array.from(halfCheckedSet),
  };
}

/** 递归过滤树数据：保留匹配节点及其全部祖先路径，并返回需要展开的父节点 keys */
export function filterTreeData<T extends TreeNodeLike>(
  treeData: T[],
  matcher: (node: T) => boolean,
  fields: ResolvedTreeFieldNames,
): { filteredData: T[]; expandedKeys: string[] } {
  const expandedSet = new Set<string>();

  const walk = (nodes: T[], pathPrefix: string): T[] => {
    const matched: T[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node || typeof node !== 'object') continue;
      const fallback = pathPrefix ? `${pathPrefix}-${i}` : String(i);
      const key = getTreeNodeKey(node, fields, fallback);
      const children = getTreeNodeChildren(node, fields);
      const filteredChildren =
        children.length > 0 ? walk(children, fallback) : [];
      const selfMatch = matcher(node);

      if (selfMatch || filteredChildren.length > 0) {
        if (filteredChildren.length > 0) {
          expandedSet.add(key);
        }
        const cloned = { ...node } as T;
        if (filteredChildren.length > 0) {
          (cloned as Record<string, unknown>)[fields.children] =
            filteredChildren;
        } else if (children.length > 0 && selfMatch) {
          // 节点自身命中时保留原完整子树以便查看其子项
          (cloned as Record<string, unknown>)[fields.children] = children;
        }
        matched.push(cloned);
      }
    }
    return matched;
  };

  const filteredData = Array.isArray(treeData) ? walk(treeData, '') : [];
  return {
    filteredData,
    expandedKeys: Array.from(expandedSet),
  };
}
