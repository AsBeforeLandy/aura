import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronRight, File, Folder, FolderOpen } from '@aura-react-comp/icons';
import { Checkbox } from '../checkbox';
import { useLocale } from '../locale';
import {
  buildTreeIndex,
  computeCascadeCheckedState,
  flattenVisibleTreeNodes,
  resolveTreeFieldNames,
  toggleCascadeCheck,
  type TreeFieldNames,
  type TreeNodeLike,
} from './utils';
import './index.less';

export type { TreeFieldNames };

/** 树节点数据结构 */
export interface TreeNodeData extends TreeNodeLike {
  /** 节点唯一标识 */
  key?: string;
  /** 节点展示标题 */
  title?: React.ReactNode;
  /** 子节点列表 */
  children?: TreeNodeData[];
  /** 是否禁用当前节点 */
  disabled?: boolean;
  /** 是否禁用当前节点的复选框 */
  disableCheckbox?: boolean;
  /** 当前节点是否可选中 */
  selectable?: boolean;
  /** 自定义节点图标（需配合 showIcon 使用） */
  icon?: React.ReactNode;
  /** 是否强制作为叶子节点 */
  isLeaf?: boolean;
}

/** Tree 组件属性 */
export interface TreeProps extends React.AriaAttributes {
  /** 树形数据源 */
  treeData?: TreeNodeData[];
  /** 自定义节点 title / key / children 字段名 */
  fieldNames?: TreeFieldNames;
  /** 展开的节点 key 列表（受控） */
  expandedKeys?: string[];
  /** 默认展开的节点 key 列表（非受控） */
  defaultExpandedKeys?: string[];
  /**
   * 默认展开所有父节点（仅非受控初始生效）
   * @default false
   */
  defaultExpandAll?: boolean;
  /** 展开/收起节点时触发 */
  onExpand?: (
    expandedKeys: string[],
    info: { node: TreeNodeData; expanded: boolean },
  ) => void;
  /**
   * 是否允许选中节点
   * @default true
   */
  selectable?: boolean;
  /**
   * 是否支持多选节点
   * @default false
   */
  multiple?: boolean;
  /** 选中的节点 key 列表（受控） */
  selectedKeys?: string[];
  /** 默认选中的节点 key 列表（非受控） */
  defaultSelectedKeys?: string[];
  /** 点击选中节点时触发 */
  onSelect?: (
    selectedKeys: string[],
    info: { node: TreeNodeData; selected: boolean },
  ) => void;
  /**
   * 节点前是否显示复选框
   * @default false
   */
  checkable?: boolean;
  /**
   * 复选框是否完全受控（父子节点选中状态不再级联）
   * @default false
   */
  checkStrictly?: boolean;
  /** 勾选的节点 key 列表（受控） */
  checkedKeys?: string[];
  /** 默认勾选的节点 key 列表（非受控） */
  defaultCheckedKeys?: string[];
  /** 点击复选框触发 */
  onCheck?: (
    checkedKeys: string[],
    info: { node: TreeNodeData; checked: boolean; halfCheckedKeys: string[] },
  ) => void;
  /**
   * 是否展示节点连接线
   * @default false
   */
  showLine?: boolean;
  /**
   * 是否展示节点图标
   * @default false
   */
  showIcon?: boolean;
  /**
   * 节点是否占据整行宽度
   * @default false
   */
  blockNode?: boolean;
  /** 按条件高亮匹配节点 */
  filterTreeNode?: (node: TreeNodeData) => boolean;
  /** 自定义节点标题渲染 */
  titleRender?: (node: TreeNodeData) => React.ReactNode;
  /**
   * 是否禁用整棵树
   * @default false
   */
  disabled?: boolean;
  /** 空数据时的展示内容 */
  emptyText?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 渲染节点标题（兼容 fieldNames） */
function renderNodeTitle(
  node: TreeNodeData,
  titleField: string,
  titleRender?: (node: TreeNodeData) => React.ReactNode,
): React.ReactNode {
  if (titleRender) {
    return titleRender(node);
  }
  const rawTitle = node[titleField];
  if (rawTitle !== undefined) {
    return rawTitle as React.ReactNode;
  }
  return node.title ?? node.key ?? '';
}

/**
 * 树形控件：用于展示层级结构数据，支持展开收起、单选/多选、
 * 复选框父子级联与半选态、连接线、自定义图标与键盘无障碍导航。
 */
export const Tree = forwardRef<HTMLDivElement, TreeProps>(
  (
    {
      treeData = [],
      fieldNames,
      expandedKeys: controlledExpandedKeys,
      defaultExpandedKeys,
      defaultExpandAll = false,
      onExpand,
      selectable = true,
      multiple = false,
      selectedKeys: controlledSelectedKeys,
      defaultSelectedKeys,
      onSelect,
      checkable = false,
      checkStrictly = false,
      checkedKeys: controlledCheckedKeys,
      defaultCheckedKeys,
      onCheck,
      showLine = false,
      showIcon = false,
      blockNode = false,
      filterTreeNode,
      titleRender,
      disabled = false,
      emptyText,
      className,
      style,
      ...ariaProps
    },
    ref,
  ) => {
    const locale = useLocale();
    const fields = useMemo(
      () => resolveTreeFieldNames(fieldNames),
      [fieldNames],
    );

    const safeTreeData = useMemo(
      () => (Array.isArray(treeData) ? treeData : []),
      [treeData],
    );

    const treeIndex = useMemo(
      () => buildTreeIndex(safeTreeData, fields, disabled, selectable),
      [safeTreeData, fields, disabled, selectable],
    );

    // 展开状态（受控 / 非受控）
    const isExpandedControlled = controlledExpandedKeys !== undefined;
    const [internalExpandedKeys, setInternalExpandedKeys] = useState<string[]>(
      () => {
        if (defaultExpandAll) {
          return treeIndex.allParentKeys;
        }
        return Array.isArray(defaultExpandedKeys) ? defaultExpandedKeys : [];
      },
    );
    const currentExpandedKeys = isExpandedControlled
      ? controlledExpandedKeys
      : internalExpandedKeys;
    const expandedSet = useMemo(
      () => new Set(currentExpandedKeys),
      [currentExpandedKeys],
    );

    // 选中状态（受控 / 非受控）
    const isSelectedControlled = controlledSelectedKeys !== undefined;
    const [internalSelectedKeys, setInternalSelectedKeys] = useState<string[]>(
      () => (Array.isArray(defaultSelectedKeys) ? defaultSelectedKeys : []),
    );
    const currentSelectedKeys = isSelectedControlled
      ? controlledSelectedKeys
      : internalSelectedKeys;
    const selectedSet = useMemo(
      () => new Set(currentSelectedKeys),
      [currentSelectedKeys],
    );

    // 勾选状态（受控 / 非受控）
    const isCheckedControlled = controlledCheckedKeys !== undefined;
    const [internalCheckedKeys, setInternalCheckedKeys] = useState<string[]>(
      () => (Array.isArray(defaultCheckedKeys) ? defaultCheckedKeys : []),
    );
    const rawCheckedKeys = isCheckedControlled
      ? controlledCheckedKeys
      : internalCheckedKeys;

    const { checkedSet, halfCheckedSet, resolvedCheckedKeys } = useMemo(() => {
      if (!checkable) {
        return {
          checkedSet: new Set<string>(),
          halfCheckedSet: new Set<string>(),
          resolvedCheckedKeys: [] as string[],
        };
      }
      if (checkStrictly) {
        return {
          checkedSet: new Set(rawCheckedKeys),
          halfCheckedSet: new Set<string>(),
          resolvedCheckedKeys: rawCheckedKeys,
        };
      }
      const cascade = computeCascadeCheckedState(rawCheckedKeys, treeIndex);
      return {
        checkedSet: new Set(cascade.checkedKeys),
        halfCheckedSet: new Set(cascade.halfCheckedKeys),
        resolvedCheckedKeys: cascade.checkedKeys,
      };
    }, [checkable, checkStrictly, rawCheckedKeys, treeIndex]);

    // 当前可见节点扁平列表
    const visibleNodes = useMemo(
      () =>
        flattenVisibleTreeNodes(safeTreeData, expandedSet, fields, treeIndex),
      [safeTreeData, expandedSet, fields, treeIndex],
    );

    // 键盘 roving focus 状态
    const [focusedKey, setFocusedKey] = useState<string | null>(null);
    const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

    const activeFocusKey = useMemo(() => {
      if (visibleNodes.length === 0) return null;
      if (focusedKey && visibleNodes.some((item) => item.key === focusedKey)) {
        return focusedKey;
      }
      const firstEnabled = visibleNodes.find((item) => !item.disabled);
      return firstEnabled ? firstEnabled.key : visibleNodes[0].key;
    }, [focusedKey, visibleNodes]);

    const focusNodeByKey = useCallback((key: string) => {
      setFocusedKey(key);
      const el = itemRefs.current.get(key);
      if (el && typeof el.focus === 'function') {
        el.focus();
      }
    }, []);

    // 清理卸载节点的 ref
    useEffect(() => {
      const validKeys = new Set(visibleNodes.map((n) => n.key));
      for (const existingKey of itemRefs.current.keys()) {
        if (!validKeys.has(existingKey)) {
          itemRefs.current.delete(existingKey);
        }
      }
    }, [visibleNodes]);

    const handleToggleExpand = useCallback(
      (key: string, node: TreeNodeData) => {
        const nextExpanded = !expandedSet.has(key);
        const nextKeys = nextExpanded
          ? [...currentExpandedKeys, key]
          : currentExpandedKeys.filter((k) => k !== key);
        if (!isExpandedControlled) {
          setInternalExpandedKeys(nextKeys);
        }
        onExpand?.(nextKeys, { node, expanded: nextExpanded });
      },
      [expandedSet, currentExpandedKeys, isExpandedControlled, onExpand],
    );

    const handleSelectNode = useCallback(
      (key: string, node: TreeNodeData, nodeSelectable: boolean) => {
        if (!nodeSelectable) return;
        const alreadySelected = selectedSet.has(key);
        let nextSelectedKeys: string[];
        let nextSelected: boolean;

        if (multiple) {
          nextSelected = !alreadySelected;
          nextSelectedKeys = nextSelected
            ? [...currentSelectedKeys, key]
            : currentSelectedKeys.filter((k) => k !== key);
        } else {
          nextSelected = !alreadySelected;
          nextSelectedKeys = nextSelected ? [key] : [];
        }

        if (!isSelectedControlled) {
          setInternalSelectedKeys(nextSelectedKeys);
        }
        onSelect?.(nextSelectedKeys, { node, selected: nextSelected });
      },
      [
        selectedSet,
        multiple,
        currentSelectedKeys,
        isSelectedControlled,
        onSelect,
      ],
    );

    const handleCheckNode = useCallback(
      (key: string, node: TreeNodeData, nextChecked: boolean) => {
        const indexed = treeIndex.keyMap.get(key);
        if (!indexed || indexed.disableCheckbox) return;

        if (checkStrictly) {
          const nextKeys = nextChecked
            ? Array.from(new Set([...resolvedCheckedKeys, key]))
            : resolvedCheckedKeys.filter((k) => k !== key);
          if (!isCheckedControlled) {
            setInternalCheckedKeys(nextKeys);
          }
          onCheck?.(nextKeys, {
            node,
            checked: nextChecked,
            halfCheckedKeys: [],
          });
          return;
        }

        const result = toggleCascadeCheck(
          key,
          nextChecked,
          resolvedCheckedKeys,
          treeIndex,
        );
        if (!isCheckedControlled) {
          setInternalCheckedKeys(result.checkedKeys);
        }
        onCheck?.(result.checkedKeys, {
          node,
          checked: nextChecked,
          halfCheckedKeys: result.halfCheckedKeys,
        });
      },
      [
        treeIndex,
        checkStrictly,
        resolvedCheckedKeys,
        isCheckedControlled,
        onCheck,
      ],
    );

    const handleItemKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>, indexInVisible: number) => {
        const item = visibleNodes[indexInVisible];
        if (!item) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = visibleNodes[indexInVisible + 1];
          if (next) focusNodeByKey(next.key);
          return;
        }

        if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = visibleNodes[indexInVisible - 1];
          if (prev) focusNodeByKey(prev.key);
          return;
        }

        if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (!item.isLeaf) {
            if (!expandedSet.has(item.key)) {
              handleToggleExpand(item.key, item.raw);
            } else {
              const firstChild = visibleNodes[indexInVisible + 1];
              if (firstChild && firstChild.parentKey === item.key) {
                focusNodeByKey(firstChild.key);
              }
            }
          }
          return;
        }

        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (!item.isLeaf && expandedSet.has(item.key)) {
            handleToggleExpand(item.key, item.raw);
          } else if (item.parentKey) {
            focusNodeByKey(item.parentKey);
          }
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          if (item.disabled) return;
          if (item.selectable) {
            handleSelectNode(item.key, item.raw, item.selectable);
          } else if (checkable && !item.disableCheckbox) {
            handleCheckNode(item.key, item.raw, !checkedSet.has(item.key));
          }
        }
      },
      [
        visibleNodes,
        focusNodeByKey,
        expandedSet,
        handleToggleExpand,
        handleSelectNode,
        checkable,
        handleCheckNode,
        checkedSet,
      ],
    );

    const rootCls = classNames(
      prefixCls('tree'),
      showLine && prefixCls('tree-show-line'),
      blockNode && prefixCls('tree-block-node'),
      disabled && prefixCls('tree-disabled'),
      className,
    );

    const resolvedEmptyText = emptyText ?? locale.tree.emptyText;

    return (
      <div
        ref={ref}
        className={rootCls}
        style={style}
        role="tree"
        aria-multiselectable={multiple || checkable || undefined}
        aria-disabled={disabled || undefined}
        {...ariaProps}
      >
        {visibleNodes.length === 0 ? (
          <div className={prefixCls('tree-empty')}>{resolvedEmptyText}</div>
        ) : (
          visibleNodes.map((item, idx) => {
            const isExpanded = !item.isLeaf && expandedSet.has(item.key);
            const isSelected = selectedSet.has(item.key);
            const isChecked = checkedSet.has(item.key);
            const isHalfChecked = !isChecked && halfCheckedSet.has(item.key);
            const isFiltered = filterTreeNode
              ? filterTreeNode(item.raw)
              : false;
            const isFocused = activeFocusKey === item.key;

            const switcherLabel = isExpanded
              ? locale.tree.collapseAriaLabel
              : locale.tree.expandAriaLabel;

            const nodeCls = classNames(
              prefixCls('tree-node'),
              isSelected && prefixCls('tree-node-selected'),
              item.disabled && prefixCls('tree-node-disabled'),
              isFiltered && prefixCls('tree-node-filtered'),
              item.isLeaf && prefixCls('tree-node-leaf'),
            );

            const contentCls = classNames(
              prefixCls('tree-node-content'),
              isSelected && prefixCls('tree-node-content-selected'),
              !item.selectable && prefixCls('tree-node-content-unselectable'),
            );

            const nodeIcon = showIcon
              ? (item.raw.icon ??
                (item.isLeaf ? (
                  <File size={14} aria-hidden="true" />
                ) : isExpanded ? (
                  <FolderOpen size={14} aria-hidden="true" />
                ) : (
                  <Folder size={14} aria-hidden="true" />
                )))
              : null;

            return (
              <div
                key={item.key}
                ref={(el) => {
                  if (el) {
                    itemRefs.current.set(item.key, el);
                  } else {
                    itemRefs.current.delete(item.key);
                  }
                }}
                role="treeitem"
                aria-expanded={!item.isLeaf ? isExpanded : undefined}
                aria-selected={isSelected}
                aria-disabled={item.disabled || undefined}
                aria-level={item.level + 1}
                tabIndex={isFocused ? 0 : -1}
                className={nodeCls}
                data-tree-key={item.key}
                onFocus={() => setFocusedKey(item.key)}
                onKeyDown={(e) => handleItemKeyDown(e, idx)}
              >
                {/* 缩进与连接线 */}
                {item.level > 0 && (
                  <span className={prefixCls('tree-indent')} aria-hidden="true">
                    {Array.from({ length: item.level }).map((_, unitIdx) => {
                      const hasLine =
                        showLine &&
                        (unitIdx < item.level - 1
                          ? item.ancestorHasNextSibling[unitIdx]
                          : true);
                      const isEndBranch =
                        showLine &&
                        unitIdx === item.level - 1 &&
                        item.isLastChild;
                      return (
                        <span
                          key={unitIdx}
                          className={classNames(
                            prefixCls('tree-indent-unit'),
                            hasLine && prefixCls('tree-indent-unit-line'),
                            isEndBranch && prefixCls('tree-indent-unit-end'),
                          )}
                        />
                      );
                    })}
                  </span>
                )}

                {/* 展开/收起切换器 */}
                {!item.isLeaf ? (
                  <span
                    className={classNames(
                      prefixCls('tree-switcher'),
                      isExpanded && prefixCls('tree-switcher-open'),
                    )}
                    title={switcherLabel}
                    data-switcher={item.key}
                    aria-hidden="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleExpand(item.key, item.raw);
                    }}
                  >
                    <ChevronRight
                      size={14}
                      className={prefixCls('tree-switcher-icon')}
                    />
                  </span>
                ) : (
                  <span
                    className={classNames(
                      prefixCls('tree-switcher'),
                      prefixCls('tree-switcher-noop'),
                    )}
                    aria-hidden="true"
                  />
                )}

                {/* 复选框（复用 ../checkbox，传递 indeterminate） */}
                {checkable && (
                  <span
                    className={prefixCls('tree-checkbox-wrapper')}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      size="sm"
                      checked={isChecked}
                      indeterminate={isHalfChecked}
                      disabled={item.disableCheckbox}
                      tabIndex={-1}
                      aria-label={
                        typeof item.raw[fields.title] === 'string'
                          ? (item.raw[fields.title] as string)
                          : item.key
                      }
                      onChange={() =>
                        handleCheckNode(item.key, item.raw, !isChecked)
                      }
                    />
                  </span>
                )}

                {/* 节点内容区（图标 + 标题） */}
                <span
                  className={contentCls}
                  onClick={() => {
                    setFocusedKey(item.key);
                    handleSelectNode(item.key, item.raw, item.selectable);
                  }}
                >
                  {nodeIcon && (
                    <span className={prefixCls('tree-icon')}>{nodeIcon}</span>
                  )}
                  <span className={prefixCls('tree-title')}>
                    {renderNodeTitle(item.raw, fields.title, titleRender)}
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    );
  },
);

Tree.displayName = 'Tree';
