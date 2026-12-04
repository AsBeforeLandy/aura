import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronDown, Close } from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import {
  useComponentSize,
  usePopupContainer,
  type ComponentSize,
} from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import { useLocale } from '../locale';
import { Tree, type TreeFieldNames, type TreeNodeData } from '../tree';
import {
  buildTreeIndex,
  filterTreeData,
  getTreeNodeChildren,
  resolveTreeFieldNames,
  type ResolvedTreeFieldNames,
} from '../tree/utils';
import './index.less';

/** TreeSelect 选中值形态（单选为 string/number，多选为数组） */
export type TreeSelectValue = string | number | (string | number)[];

/** TreeSelect 组件属性 */
export interface TreeSelectProps extends React.AriaAttributes {
  /** 树形数据源 */
  treeData?: TreeNodeData[];
  /** 自定义节点 title / key / children 字段名 */
  fieldNames?: TreeFieldNames;
  /** 当前选中值（受控） */
  value?: TreeSelectValue;
  /** 默认选中值（非受控） */
  defaultValue?: TreeSelectValue;
  /** 选中值变化回调 */
  onChange?: (
    value: TreeSelectValue | undefined,
    labelList: React.ReactNode[],
    extra?: { triggerNode?: TreeNodeData; checked?: boolean },
  ) => void;
  /**
   * 是否支持多选
   * @default false
   */
  multiple?: boolean;
  /**
   * 是否显示复选框进行多选（开启后自动进入多选模式）
   * @default false
   */
  treeCheckable?: boolean;
  /**
   * 复选框模式下是否取消父子联动
   * @default false
   */
  treeCheckStrictly?: boolean;
  /** 多选模式下最多展示的标签数量，超出折叠为 `+N...` */
  maxTagCount?: number;
  /**
   * 是否支持实时搜索过滤
   * @default false
   */
  showSearch?: boolean;
  /** 受控搜索关键字 */
  searchValue?: string;
  /** 搜索关键字变化回调 */
  onSearch?: (value: string) => void;
  /**
   * 搜索过滤逻辑：`true` 默认按节点标题模糊匹配并保留祖先路径；`false` 关闭本地过滤；函数为自定义匹配
   * @default true
   */
  filterTreeNode?:
    boolean | ((inputValue: string, treeNode: TreeNodeData) => boolean);
  /**
   * 是否显示一键清除按钮
   * @default false
   */
  allowClear?: boolean;
  /**
   * 下拉树默认展开全部父节点
   * @default false
   */
  treeDefaultExpandAll?: boolean;
  /** 下拉树默认展开的节点 key 列表 */
  treeDefaultExpandedKeys?: string[];
  /** 下拉树受控展开节点 key 列表 */
  treeExpandedKeys?: string[];
  /** 下拉树展开变化回调 */
  onTreeExpand?: (expandedKeys: string[]) => void;
  /**
   * 是否显示树节点连接线
   * @default false
   */
  treeLine?: boolean;
  /**
   * 是否显示树节点图标
   * @default false
   */
  treeIcon?: boolean;
  /** 占位提示文本 */
  placeholder?: string;
  /** 无匹配数据时的展示内容 */
  notFoundContent?: React.ReactNode;
  /**
   * 控件尺寸
   * @default 'md'
   */
  size?: ComponentSize;
  /** 是否禁用 */
  disabled?: boolean;
  /** 校验反馈状态 */
  status?: 'default' | 'error' | 'warning';
  /** 下拉面板是否展开（受控） */
  open?: boolean;
  /** 下拉面板默认展开状态（非受控） */
  defaultOpen?: boolean;
  /** 下拉面板显隐变化回调 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 下拉弹层位置
   * @default 'bottomLeft'
   */
  placement?: AnchoredPlacement;
  /** 自定义浮层挂载容器（传 `false` 原地渲染） */
  getPopupContainer?:
    OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);
  /** 下拉面板自定义类名 */
  dropdownClassName?: string;
  /** 下拉面板自定义样式 */
  dropdownStyle?: React.CSSProperties;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

interface NormalizedEntry {
  key: string;
  rawValue: string | number;
  label: React.ReactNode;
  node: TreeNodeData;
}

/** 归一化树数据：兼容 key/value 与 title/label，并建立值与标题映射表 */
function normalizeTreeSelectData(
  treeData: TreeNodeData[],
  fields: ResolvedTreeFieldNames,
  hasCustomKeyField: boolean,
  hasCustomTitleField: boolean,
): {
  normalizedTree: TreeNodeData[];
  entryMap: Map<string, NormalizedEntry>;
} {
  const entryMap = new Map<string, NormalizedEntry>();

  const walk = (nodes: TreeNodeData[], prefix: string): TreeNodeData[] => {
    const output: TreeNodeData[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node || typeof node !== 'object') continue;
      const fallback = prefix ? `${prefix}-${i}` : String(i);

      const fieldKeyVal = node[fields.key];
      let rawValue: string | number;
      if (typeof fieldKeyVal === 'string' || typeof fieldKeyVal === 'number') {
        rawValue = fieldKeyVal;
      } else if (
        !hasCustomKeyField &&
        (typeof node.value === 'string' || typeof node.value === 'number')
      ) {
        rawValue = node.value;
      } else {
        rawValue = fallback;
      }

      const strKey = String(rawValue);
      const fieldTitleVal = node[fields.title];
      const label: React.ReactNode =
        fieldTitleVal !== undefined
          ? (fieldTitleVal as React.ReactNode)
          : !hasCustomTitleField && node.label !== undefined
            ? (node.label as React.ReactNode)
            : strKey;

      const rawChildren = getTreeNodeChildren(node, fields);
      const normalizedChildren =
        rawChildren.length > 0 ? walk(rawChildren, fallback) : undefined;

      entryMap.set(strKey, {
        key: strKey,
        rawValue,
        label,
        node,
      });

      const cloned: TreeNodeData = {
        ...node,
        key: strKey,
        title: label,
        ...(normalizedChildren ? { children: normalizedChildren } : undefined),
      };
      output.push(cloned);
    }
    return output;
  };

  const normalizedTree = Array.isArray(treeData) ? walk(treeData, '') : [];
  return { normalizedTree, entryMap };
}

/** 将外部值统一为字符串 key 数组，便于与内部 Tree 同步 */
function toKeyArray(val: TreeSelectValue | undefined): string[] {
  if (val === undefined) return [];
  if (Array.isArray(val)) {
    return val.map((item) => String(item));
  }
  return [String(val)];
}

/** 提取节点文本供默认搜索匹配 */
function extractLabelText(label: React.ReactNode): string {
  if (typeof label === 'string' || typeof label === 'number') {
    return String(label);
  }
  return '';
}

/**
 * 树选择器：融合输入框触发器与防裁切浮层树面板，支持单选/多选、
 * 复选框级联、实时搜索保留祖先路径、一键清空及表单上下文联动。
 */
export const TreeSelect = forwardRef<HTMLDivElement, TreeSelectProps>(
  (
    {
      treeData = [],
      fieldNames,
      value: controlledValue,
      defaultValue,
      onChange,
      multiple = false,
      treeCheckable = false,
      treeCheckStrictly = false,
      maxTagCount,
      showSearch = false,
      searchValue: controlledSearchValue,
      onSearch,
      filterTreeNode = true,
      allowClear = false,
      treeDefaultExpandAll = false,
      treeDefaultExpandedKeys,
      treeExpandedKeys: controlledTreeExpandedKeys,
      onTreeExpand,
      treeLine = false,
      treeIcon = false,
      placeholder,
      notFoundContent,
      size,
      disabled,
      status,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      placement = 'bottomLeft',
      getPopupContainer,
      dropdownClassName,
      dropdownStyle,
      className,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const contextPopupContainer = usePopupContainer();
    const formDisabled = useContext(FormDisabledContext);
    const formStatusCtx = useFormItemStatus();

    const resolvedSize = size ?? configSize ?? 'md';
    const resolvedDisabled = disabled ?? formDisabled ?? false;
    const resolvedStatus = resolveControlStatus(status, formStatusCtx.status);
    const resolvedPlaceholder = placeholder ?? locale.treeSelect.placeholder;
    const resolvedNotFound =
      notFoundContent ?? locale.treeSelect.notFoundContent;
    const isMultiple = Boolean(multiple || treeCheckable);

    const fields = useMemo(
      () => resolveTreeFieldNames(fieldNames),
      [fieldNames],
    );
    const normalizedFields = useMemo(() => resolveTreeFieldNames(), []);

    const { normalizedTree, entryMap } = useMemo(
      () =>
        normalizeTreeSelectData(
          treeData,
          fields,
          Boolean(fieldNames?.key),
          Boolean(fieldNames?.title),
        ),
      [treeData, fields, fieldNames?.key, fieldNames?.title],
    );

    const fullTreeIndex = useMemo(
      () => buildTreeIndex(normalizedTree, normalizedFields),
      [normalizedTree, normalizedFields],
    );

    // 选中值（受控 / 非受控）
    const isValueControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = useState<
      TreeSelectValue | undefined
    >(() => defaultValue);
    const currentValue = isValueControlled ? controlledValue : internalValue;
    const selectedKeys = useMemo(
      () => toKeyArray(currentValue),
      [currentValue],
    );

    // 下拉显隐（受控 / 非受控）
    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState<boolean>(defaultOpen);
    const isOpen = isOpenControlled ? controlledOpen : internalOpen;

    // 搜索关键字（受控 / 非受控）
    const isSearchControlled = controlledSearchValue !== undefined;
    const [internalSearch, setInternalSearch] = useState('');
    const searchText = isSearchControlled
      ? controlledSearchValue
      : internalSearch;

    // 树节点展开态（受控 / 非受控）
    const isTreeExpandedControlled = controlledTreeExpandedKeys !== undefined;
    const [internalTreeExpanded, setInternalTreeExpanded] = useState<string[]>(
      () => {
        if (treeDefaultExpandAll) {
          return fullTreeIndex.allParentKeys;
        }
        return Array.isArray(treeDefaultExpandedKeys)
          ? treeDefaultExpandedKeys
          : [];
      },
    );
    const baseExpandedKeys = isTreeExpandedControlled
      ? controlledTreeExpandedKeys
      : internalTreeExpanded;

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const popupId = useId();

    const setMergedRef = useCallback(
      (node: HTMLDivElement | null) => {
        triggerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref],
    );

    const updateSearchText = useCallback(
      (next: string) => {
        if (!isSearchControlled) {
          setInternalSearch(next);
        }
        onSearch?.(next);
      },
      [isSearchControlled, onSearch],
    );

    const updateOpen = useCallback(
      (next: boolean) => {
        if (resolvedDisabled && next) return;
        if (!isOpenControlled) {
          setInternalOpen(next);
        }
        onOpenChange?.(next);
        if (!next) {
          updateSearchText('');
        }
      },
      [resolvedDisabled, isOpenControlled, onOpenChange, updateSearchText],
    );

    // ESC 关闭浮层
    useOverlayEffects(isOpen, true, false, () => {
      updateOpen(false);
    });

    // 动态锚点防裁切定位
    const { style: anchoredStyle } = useAnchoredOverlay({
      open: isOpen,
      triggerRef,
      popupRef,
      placement,
      gap: 4,
      matchTriggerWidth: true,
    });

    // 点击外部关闭
    useEffect(() => {
      if (!isOpen || typeof document === 'undefined') return undefined;
      const handleOutsideMouseDown = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          updateOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutsideMouseDown);
      return () => {
        document.removeEventListener('mousedown', handleOutsideMouseDown);
      };
    }, [isOpen, updateOpen]);

    // 展开时自动聚焦搜索框
    useEffect(() => {
      if (isOpen && showSearch && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, [isOpen, showSearch]);

    // 实时搜索过滤（递归保留匹配节点及其祖先路径）
    const { displayTreeData, searchExpandedKeys } = useMemo(() => {
      const keyword = searchText.trim();
      if (!showSearch || !keyword || filterTreeNode === false) {
        return {
          displayTreeData: normalizedTree,
          searchExpandedKeys: [] as string[],
        };
      }
      const lowerKeyword = keyword.toLowerCase();
      const matcher = (node: TreeNodeData): boolean => {
        if (typeof filterTreeNode === 'function') {
          const original = node.key ? entryMap.get(node.key)?.node : node;
          return filterTreeNode(keyword, original ?? node);
        }
        const text = extractLabelText(node.title).toLowerCase();
        return text.includes(lowerKeyword);
      };
      const result = filterTreeData(normalizedTree, matcher, normalizedFields);
      return {
        displayTreeData: result.filteredData,
        searchExpandedKeys: result.expandedKeys,
      };
    }, [
      searchText,
      showSearch,
      filterTreeNode,
      normalizedTree,
      entryMap,
      normalizedFields,
    ]);

    const effectiveExpandedKeys = useMemo(() => {
      if (searchExpandedKeys.length === 0) return baseExpandedKeys;
      return Array.from(new Set([...baseExpandedKeys, ...searchExpandedKeys]));
    }, [baseExpandedKeys, searchExpandedKeys]);

    const emitValueChange = useCallback(
      (
        nextKeys: string[],
        extra?: { triggerNode?: TreeNodeData; checked?: boolean },
      ) => {
        const rawValues = nextKeys.map((k) => entryMap.get(k)?.rawValue ?? k);
        const labels = nextKeys.map((k) => entryMap.get(k)?.label ?? k);

        const nextOut: TreeSelectValue | undefined = isMultiple
          ? rawValues
          : rawValues[0];

        if (!isValueControlled) {
          setInternalValue(nextOut);
        }
        onChange?.(nextOut, labels, extra);
      },
      [entryMap, isMultiple, isValueControlled, onChange],
    );

    const handleTreeSelect = useCallback(
      (nextKeys: string[], info: { node: TreeNodeData; selected: boolean }) => {
        const key = info.node.key;
        if (!key) return;
        const originalNode = entryMap.get(key)?.node ?? info.node;

        if (!isMultiple) {
          emitValueChange([key], { triggerNode: originalNode });
          updateOpen(false);
          return;
        }
        emitValueChange(nextKeys, { triggerNode: originalNode });
      },
      [entryMap, isMultiple, emitValueChange, updateOpen],
    );

    const handleTreeCheck = useCallback(
      (
        checkedKeys: string[],
        info: {
          node: TreeNodeData;
          checked: boolean;
          halfCheckedKeys: string[];
        },
      ) => {
        const key = info.node.key;
        const originalNode = key
          ? (entryMap.get(key)?.node ?? info.node)
          : info.node;
        emitValueChange(checkedKeys, {
          triggerNode: originalNode,
          checked: info.checked,
        });
      },
      [entryMap, emitValueChange],
    );

    const handleRemoveTag = useCallback(
      (keyToRemove: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (resolvedDisabled) return;
        const nextKeys = selectedKeys.filter((k) => k !== keyToRemove);
        const removedNode = entryMap.get(keyToRemove)?.node;
        emitValueChange(nextKeys, {
          triggerNode: removedNode,
          checked: false,
        });
      },
      [resolvedDisabled, selectedKeys, entryMap, emitValueChange],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (resolvedDisabled) return;
        const nextVal: TreeSelectValue | undefined = isMultiple
          ? []
          : undefined;
        if (!isValueControlled) {
          setInternalValue(nextVal);
        }
        onChange?.(nextVal, []);
        updateSearchText('');
      },
      [
        resolvedDisabled,
        isMultiple,
        isValueControlled,
        onChange,
        updateSearchText,
      ],
    );

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (resolvedDisabled) return;
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        if (!isOpen) {
          e.preventDefault();
          updateOpen(true);
        }
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        updateOpen(false);
      }
    };

    const hasValue = selectedKeys.length > 0;
    const showClearBtn = allowClear && hasValue && !resolvedDisabled;

    const resolvedContainer = useMemo<OverlayContainer | undefined>(() => {
      const getter = getPopupContainer ?? contextPopupContainer;
      if (getter === false || getter === undefined) return getter;
      if (typeof getter === 'function') {
        return () => getter(triggerRef.current ?? undefined);
      }
      return getter;
    }, [getPopupContainer, contextPopupContainer]);

    // 多选展示标签与 maxTagCount 收敛
    const visibleTagKeys =
      maxTagCount !== undefined && maxTagCount >= 0
        ? selectedKeys.slice(0, maxTagCount)
        : selectedKeys;
    const omittedCount = selectedKeys.length - visibleTagKeys.length;

    const rootCls = classNames(
      prefixCls('tree-select'),
      prefixCls(`tree-select-${resolvedSize}`),
      isOpen && prefixCls('tree-select-open'),
      isMultiple && prefixCls('tree-select-multiple'),
      resolvedDisabled && prefixCls('tree-select-disabled'),
      resolvedStatus && prefixCls(`tree-select-${resolvedStatus}`),
      className,
    );

    const popupNode = isOpen ? (
      <div
        ref={popupRef}
        id={popupId}
        className={classNames(
          prefixCls('tree-select-dropdown'),
          dropdownClassName,
        )}
        style={{ ...anchoredStyle, ...dropdownStyle }}
        onMouseDown={(e) => {
          // 阻止点击浮层使触发器意外失焦，但允许搜索框正常聚焦
          if (e.target !== searchInputRef.current) {
            e.preventDefault();
          }
        }}
      >
        {showSearch && (
          <div className={prefixCls('tree-select-search-box')}>
            <input
              ref={searchInputRef}
              type="text"
              className={prefixCls('tree-select-search-input')}
              value={searchText}
              placeholder={resolvedPlaceholder}
              aria-label={resolvedPlaceholder}
              onChange={(e) => updateSearchText(e.target.value)}
            />
          </div>
        )}
        <div className={prefixCls('tree-select-tree-wrapper')}>
          {displayTreeData.length === 0 ? (
            <div className={prefixCls('tree-select-empty')}>
              {resolvedNotFound}
            </div>
          ) : (
            <Tree
              treeData={displayTreeData}
              expandedKeys={effectiveExpandedKeys}
              onExpand={(nextExpanded) => {
                if (!isTreeExpandedControlled) {
                  setInternalTreeExpanded(nextExpanded);
                }
                onTreeExpand?.(nextExpanded);
              }}
              checkable={treeCheckable}
              checkStrictly={treeCheckStrictly}
              checkedKeys={treeCheckable ? selectedKeys : undefined}
              onCheck={treeCheckable ? handleTreeCheck : undefined}
              selectable={!treeCheckable}
              multiple={isMultiple && !treeCheckable}
              selectedKeys={!treeCheckable ? selectedKeys : undefined}
              onSelect={!treeCheckable ? handleTreeSelect : undefined}
              showLine={treeLine}
              showIcon={treeIcon}
              blockNode
              filterTreeNode={
                searchText.trim().length > 0
                  ? (node) =>
                      extractLabelText(node.title)
                        .toLowerCase()
                        .includes(searchText.trim().toLowerCase())
                  : undefined
              }
            />
          )}
        </div>
      </div>
    ) : null;

    return (
      <div ref={setMergedRef} className={rootCls} style={style}>
        <div
          className={prefixCls('tree-select-selector')}
          role="combobox"
          tabIndex={resolvedDisabled ? -1 : 0}
          aria-expanded={isOpen}
          aria-controls={isOpen ? popupId : undefined}
          aria-haspopup="tree"
          aria-disabled={resolvedDisabled || undefined}
          aria-invalid={resolvedStatus === 'error' ? true : ariaInvalid}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          onClick={() => updateOpen(!isOpen)}
          onKeyDown={handleTriggerKeyDown}
        >
          <div className={prefixCls('tree-select-selection-content')}>
            {!hasValue ? (
              <span className={prefixCls('tree-select-placeholder')}>
                {resolvedPlaceholder}
              </span>
            ) : isMultiple ? (
              <div className={prefixCls('tree-select-tags')}>
                {visibleTagKeys.map((key) => {
                  const label = entryMap.get(key)?.label ?? key;
                  return (
                    <span key={key} className={prefixCls('tree-select-tag')}>
                      <span className={prefixCls('tree-select-tag-text')}>
                        {label}
                      </span>
                      {!resolvedDisabled && (
                        <button
                          type="button"
                          className={prefixCls('tree-select-tag-close')}
                          aria-label={`${locale.treeSelect.clearAriaLabel} ${extractLabelText(label) || key}`}
                          onClick={(e) => handleRemoveTag(key, e)}
                        >
                          <Close size={10} aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  );
                })}
                {omittedCount > 0 && (
                  <span
                    className={classNames(
                      prefixCls('tree-select-tag'),
                      prefixCls('tree-select-tag-omitted'),
                    )}
                  >
                    +{omittedCount}...
                  </span>
                )}
              </div>
            ) : (
              <span className={prefixCls('tree-select-selection-item')}>
                {entryMap.get(selectedKeys[0])?.label ?? selectedKeys[0]}
              </span>
            )}
          </div>

          <span className={prefixCls('tree-select-suffix')}>
            {showClearBtn && (
              <button
                type="button"
                className={prefixCls('tree-select-clear')}
                aria-label={locale.treeSelect.clearAriaLabel}
                onClick={handleClear}
              >
                <Close size={12} aria-hidden="true" />
              </button>
            )}
            <span className={prefixCls('tree-select-arrow')} aria-hidden="true">
              <ChevronDown size={14} />
            </span>
          </span>
        </div>

        {popupNode && renderOverlayPortal(popupNode, resolvedContainer)}
      </div>
    );
  },
);

TreeSelect.displayName = 'TreeSelect';
