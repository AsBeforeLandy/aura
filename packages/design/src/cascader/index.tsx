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
import {
  CheckOutline,
  ChevronDown,
  ChevronRight,
  Close,
} from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import { Checkbox } from '../checkbox';
import {
  useComponentSize,
  usePopupContainer,
  type ComponentSize,
} from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import { useLocale } from '../locale';
import {
  filterCascaderPaths,
  findCascaderOptionPath,
  flattenCascaderPaths,
  getCascaderColumns,
  getCascaderOptionLabelText,
  getCascaderOptionValue,
  getLeafPathsUnderOption,
  getMultipleOptionCheckState,
  isCascaderOptionLeaf,
  resolveCascaderFieldNames,
  serializeCascaderPath,
  type CascaderFieldNames,
  type CascaderMultipleValue,
  type CascaderOptionLike,
  type CascaderOptionValue,
  type CascaderSingleValue,
  type CascaderValue,
} from './utils';
import './index.less';

export type { CascaderFieldNames, CascaderValue };

/** 级联选项数据结构 */
export interface CascaderOption extends CascaderOptionLike {
  /** 选项展示内容 */
  label?: React.ReactNode;
  /** 选项唯一值 */
  value?: CascaderOptionValue;
  /** 子级选项列表 */
  children?: CascaderOption[];
  /** 是否禁用当前选项 */
  disabled?: boolean;
  /** 是否强制作为叶子节点 */
  isLeaf?: boolean;
}

/** 搜索配置 */
export interface CascaderSearchConfig {
  /** 自定义扁平路径过滤函数 */
  filter?: (inputValue: string, path: CascaderOption[]) => boolean;
}

/** Cascader 组件属性 */
export interface CascaderProps extends React.AriaAttributes {
  /** 级联选项数据源 */
  options?: CascaderOption[];
  /** 当前选中值（受控）：单选为值路径数组，多选为路径二维数组 */
  value?: CascaderValue;
  /** 默认选中值（非受控） */
  defaultValue?: CascaderValue;
  /** 选中值变化回调 */
  onChange?: (
    value: CascaderValue,
    selectedOptions?: CascaderOption[] | CascaderOption[][],
  ) => void;
  /**
   * 是否开启多选模式
   * @default false
   */
  multiple?: boolean;
  /**
   * 次级菜单展开触发方式
   * @default 'click'
   */
  expandTrigger?: 'click' | 'hover';
  /**
   * 是否允许选中任意中间层级（而非仅叶子节点）
   * @default false
   */
  changeOnSelect?: boolean;
  /**
   * 是否开启扁平路径搜索
   * @default false
   */
  showSearch?: boolean | CascaderSearchConfig;
  /** 自定义已选路径的展示文本 */
  displayRender?: (
    labels: string[],
    selectedOptions?: CascaderOption[],
  ) => React.ReactNode;
  /**
   * 是否显示一键清除按钮
   * @default false
   */
  allowClear?: boolean;
  /** 多选模式下最多展示的标签数量，超出折叠为 `+N...` */
  maxTagCount?: number;
  /** 自定义 label / value / children 字段名 */
  fieldNames?: CascaderFieldNames;
  /** 占位提示文本 */
  placeholder?: string;
  /** 无匹配选项时的展示内容 */
  notFoundContent?: React.ReactNode;
  /** 下拉面板是否展开（受控） */
  open?: boolean;
  /** 下拉面板默认展开状态（非受控） */
  defaultOpen?: boolean;
  /** 下拉面板显隐变化回调 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 控件尺寸
   * @default 'md'
   */
  size?: ComponentSize;
  /** 是否禁用 */
  disabled?: boolean;
  /** 校验反馈状态 */
  status?: 'default' | 'error' | 'warning';
  /**
   * 下拉弹层位置
   * @default 'bottomLeft'
   */
  placement?: AnchoredPlacement;
  /** 自定义弹层挂载容器（传 `false` 原地渲染） */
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

/** 归一化为多选路径二维数组 */
function normalizeMultipleValue(
  val: CascaderValue | undefined,
): CascaderMultipleValue {
  if (!Array.isArray(val) || val.length === 0) return [];
  if (Array.isArray(val[0])) {
    return val as CascaderMultipleValue;
  }
  return [val as CascaderSingleValue];
}

/** 归一化为单选路径一维数组 */
function normalizeSingleValue(
  val: CascaderValue | undefined,
): CascaderSingleValue {
  if (!Array.isArray(val) || val.length === 0) return [];
  if (Array.isArray(val[0])) {
    return (val[0] as CascaderSingleValue) ?? [];
  }
  return val as CascaderSingleValue;
}

/** 默认展示渲染器 */
function defaultDisplayRender(labels: string[]): React.ReactNode {
  return labels.join(' / ');
}

/**
 * 级联选择器：用于从关联的多层级数据集合中进行单选或多选，
 * 支持点击/悬停展开多级列、允许选中间层、扁平路径搜索与防裁切浮层。
 */
export const Cascader = forwardRef<HTMLDivElement, CascaderProps>(
  (
    {
      options = [],
      value: controlledValue,
      defaultValue,
      onChange,
      multiple = false,
      expandTrigger = 'click',
      changeOnSelect = false,
      showSearch = false,
      displayRender = defaultDisplayRender,
      allowClear = false,
      maxTagCount,
      fieldNames,
      placeholder,
      notFoundContent,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      size,
      disabled,
      status,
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
    const resolvedPlaceholder = placeholder ?? locale.cascader.placeholder;
    const resolvedNotFound = notFoundContent ?? locale.cascader.notFoundContent;
    const searchable = Boolean(showSearch);
    const customSearchFilter =
      typeof showSearch === 'object' ? showSearch.filter : undefined;

    const safeOptions = useMemo(
      () => (Array.isArray(options) ? options : []),
      [options],
    );
    const fields = useMemo(
      () => resolveCascaderFieldNames(fieldNames),
      [fieldNames],
    );

    // 选中值（受控 / 非受控）
    const isValueControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = useState<CascaderValue>(
      () => defaultValue ?? [],
    );
    const rawValue = isValueControlled ? controlledValue : internalValue;

    const singleValue = useMemo(
      () => (multiple ? [] : normalizeSingleValue(rawValue)),
      [multiple, rawValue],
    );
    const multipleValue = useMemo(
      () => (multiple ? normalizeMultipleValue(rawValue) : []),
      [multiple, rawValue],
    );
    const multipleKeySet = useMemo(
      () => new Set(multipleValue.map((path) => serializeCascaderPath(path))),
      [multipleValue],
    );

    // 弹层显隐（受控 / 非受控）
    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState<boolean>(defaultOpen);
    const isOpen = isOpenControlled ? controlledOpen : internalOpen;

    // 当前展开中的激活路径
    const [activePath, setActivePath] = useState<CascaderSingleValue>(() =>
      multiple ? (multipleValue[0] ?? []) : singleValue,
    );
    const [searchText, setSearchText] = useState('');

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

    const updateOpen = useCallback(
      (next: boolean) => {
        if (resolvedDisabled && next) return;
        if (next) {
          setActivePath(multiple ? (multipleValue[0] ?? []) : singleValue);
        } else {
          setSearchText('');
        }
        if (!isOpenControlled) {
          setInternalOpen(next);
        }
        onOpenChange?.(next);
      },
      [
        resolvedDisabled,
        multiple,
        multipleValue,
        singleValue,
        isOpenControlled,
        onOpenChange,
      ],
    );

    // ESC 关闭浮层
    useOverlayEffects(isOpen, true, false, () => {
      updateOpen(false);
    });

    // 动态防裁切定位
    const { style: anchoredStyle, updatePosition } = useAnchoredOverlay({
      open: isOpen,
      triggerRef,
      popupRef,
      placement,
      gap: 4,
      matchTriggerWidth: false,
    });

    // 列数变化时重新校对浮层防裁切位置
    const columns = useMemo(
      () => getCascaderColumns(safeOptions, activePath, fields),
      [safeOptions, activePath, fields],
    );

    useEffect(() => {
      if (isOpen) {
        updatePosition();
      }
    }, [isOpen, columns.length, searchText, updatePosition]);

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

    // 打开时若可搜索则自动聚焦搜索输入
    useEffect(() => {
      if (isOpen && searchable && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, [isOpen, searchable]);

    // 扁平搜索列表
    const flatPaths = useMemo(() => {
      if (!searchable) return [];
      return flattenCascaderPaths(safeOptions, fields, changeOnSelect);
    }, [searchable, safeOptions, fields, changeOnSelect]);

    const filteredPaths = useMemo(() => {
      if (!searchable || !searchText.trim()) return [];
      return filterCascaderPaths(flatPaths, searchText, customSearchFilter);
    }, [searchable, searchText, flatPaths, customSearchFilter]);

    const commitSingle = useCallback(
      (nextPath: CascaderSingleValue, shouldClose: boolean) => {
        const optionPath = findCascaderOptionPath(
          safeOptions,
          nextPath,
          fields,
        );
        if (!isValueControlled) {
          setInternalValue(nextPath);
        }
        onChange?.(nextPath, optionPath);
        if (shouldClose) {
          updateOpen(false);
        }
      },
      [safeOptions, fields, isValueControlled, onChange, updateOpen],
    );

    const commitMultiple = useCallback(
      (nextPaths: CascaderMultipleValue) => {
        const optionPaths = nextPaths.map((p) =>
          findCascaderOptionPath(safeOptions, p, fields),
        );
        if (!isValueControlled) {
          setInternalValue(nextPaths);
        }
        onChange?.(nextPaths, optionPaths);
      },
      [safeOptions, fields, isValueControlled, onChange],
    );

    const handleOptionActivate = useCallback(
      (option: CascaderOption, colIndex: number) => {
        if (option.disabled) return;
        const val = getCascaderOptionValue(option, fields);
        const nextActive = [...activePath.slice(0, colIndex), val];
        setActivePath(nextActive);
      },
      [activePath, fields],
    );

    const handleToggleMultipleOption = useCallback(
      (option: CascaderOption, path: CascaderSingleValue) => {
        if (option.disabled) return;
        const targetPaths =
          changeOnSelect || isCascaderOptionLeaf(option, fields)
            ? [path]
            : getLeafPathsUnderOption(option, path, fields);
        if (targetPaths.length === 0) return;

        const targetKeys = targetPaths.map((p) => serializeCascaderPath(p));
        const allSelected = targetKeys.every((k) => multipleKeySet.has(k));

        let nextPaths: CascaderMultipleValue;
        if (allSelected) {
          const removeSet = new Set(targetKeys);
          nextPaths = multipleValue.filter(
            (p) => !removeSet.has(serializeCascaderPath(p)),
          );
        } else {
          const existingSet = new Set(multipleKeySet);
          nextPaths = [...multipleValue];
          for (let i = 0; i < targetPaths.length; i += 1) {
            if (!existingSet.has(targetKeys[i])) {
              existingSet.add(targetKeys[i]);
              nextPaths.push(targetPaths[i]);
            }
          }
        }
        commitMultiple(nextPaths);
      },
      [changeOnSelect, fields, multipleKeySet, multipleValue, commitMultiple],
    );

    const handleOptionClick = useCallback(
      (option: CascaderOption, colIndex: number) => {
        if (option.disabled) return;
        const val = getCascaderOptionValue(option, fields);
        const nextPath = [...activePath.slice(0, colIndex), val];
        setActivePath(nextPath);

        const leaf = isCascaderOptionLeaf(option, fields);
        if (multiple) {
          if (leaf) {
            handleToggleMultipleOption(option, nextPath);
          }
          return;
        }

        if (leaf) {
          commitSingle(nextPath, true);
        } else if (changeOnSelect) {
          commitSingle(nextPath, false);
        }
      },
      [
        activePath,
        fields,
        multiple,
        changeOnSelect,
        commitSingle,
        handleToggleMultipleOption,
      ],
    );

    const handleSearchItemClick = useCallback(
      (item: (typeof flatPaths)[number]) => {
        if (item.disabled) return;
        if (!multiple) {
          commitSingle(item.valuePath, true);
          return;
        }
        const key = item.serializedKey;
        const nextPaths = multipleKeySet.has(key)
          ? multipleValue.filter((p) => serializeCascaderPath(p) !== key)
          : [...multipleValue, item.valuePath];
        commitMultiple(nextPaths);
      },
      [multiple, commitSingle, multipleKeySet, multipleValue, commitMultiple],
    );

    const handleRemoveTag = useCallback(
      (pathKey: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (resolvedDisabled) return;
        const nextPaths = multipleValue.filter(
          (p) => serializeCascaderPath(p) !== pathKey,
        );
        commitMultiple(nextPaths);
      },
      [resolvedDisabled, multipleValue, commitMultiple],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (resolvedDisabled) return;
        if (!isValueControlled) {
          setInternalValue([]);
        }
        setActivePath([]);
        setSearchText('');
        onChange?.([], []);
      },
      [resolvedDisabled, isValueControlled, onChange],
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

    const renderPathLabel = useCallback(
      (path: CascaderSingleValue): React.ReactNode => {
        const optionPath = findCascaderOptionPath(safeOptions, path, fields);
        const labels =
          optionPath.length > 0
            ? optionPath.map((opt) => getCascaderOptionLabelText(opt, fields))
            : path.map((seg) => String(seg));
        return displayRender(labels, optionPath);
      },
      [safeOptions, fields, displayRender],
    );

    const hasValue = multiple
      ? multipleValue.length > 0
      : singleValue.length > 0;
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
    const visibleMultiplePaths =
      maxTagCount !== undefined && maxTagCount >= 0
        ? multipleValue.slice(0, maxTagCount)
        : multipleValue;
    const omittedCount = multipleValue.length - visibleMultiplePaths.length;

    const rootCls = classNames(
      prefixCls('cascader'),
      prefixCls(`cascader-${resolvedSize}`),
      isOpen && prefixCls('cascader-open'),
      multiple && prefixCls('cascader-multiple'),
      resolvedDisabled && prefixCls('cascader-disabled'),
      resolvedStatus && prefixCls(`cascader-${resolvedStatus}`),
      className,
    );

    const isSearching = searchable && searchText.trim().length > 0;

    const popupNode = isOpen ? (
      <div
        ref={popupRef}
        id={popupId}
        className={classNames(
          prefixCls('cascader-dropdown'),
          dropdownClassName,
        )}
        style={{ ...anchoredStyle, ...dropdownStyle }}
        onMouseDown={(e) => {
          if (e.target !== searchInputRef.current) {
            e.preventDefault();
          }
        }}
      >
        {searchable && (
          <div className={prefixCls('cascader-search-box')}>
            <input
              ref={searchInputRef}
              type="text"
              className={prefixCls('cascader-search-input')}
              value={searchText}
              placeholder={resolvedPlaceholder}
              aria-label={resolvedPlaceholder}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
        )}

        {isSearching ? (
          <div className={prefixCls('cascader-search-list')} role="listbox">
            {filteredPaths.length === 0 ? (
              <div className={prefixCls('cascader-empty')}>
                {resolvedNotFound}
              </div>
            ) : (
              filteredPaths.map((item) => {
                const isSelected = multiple
                  ? multipleKeySet.has(item.serializedKey)
                  : serializeCascaderPath(singleValue) === item.serializedKey;
                return (
                  <div
                    key={item.serializedKey}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={item.disabled || undefined}
                    className={classNames(
                      prefixCls('cascader-search-item'),
                      isSelected && prefixCls('cascader-search-item-selected'),
                      item.disabled &&
                        prefixCls('cascader-search-item-disabled'),
                    )}
                    onClick={() => handleSearchItemClick(item)}
                  >
                    <span className={prefixCls('cascader-search-item-label')}>
                      {displayRender(item.labelPath, item.optionPath)}
                    </span>
                    {isSelected && (
                      <CheckOutline
                        size={14}
                        className={prefixCls('cascader-check-icon')}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : columns.length === 0 ? (
          <div className={prefixCls('cascader-empty')}>{resolvedNotFound}</div>
        ) : (
          <div className={prefixCls('cascader-menus')}>
            {columns.map((colOptions, colIdx) => (
              <div
                key={colIdx}
                className={prefixCls('cascader-menu')}
                role="listbox"
                aria-label={`第 ${colIdx + 1} 级选项`}
              >
                {colOptions.map((option) => {
                  const val = getCascaderOptionValue(option, fields);
                  const path = [...activePath.slice(0, colIdx), val];
                  const pathKey = serializeCascaderPath(path);
                  const leaf = isCascaderOptionLeaf(option, fields);
                  const isActive = activePath[colIdx] === val;
                  const isSingleSelected =
                    !multiple &&
                    singleValue.length > colIdx &&
                    singleValue[colIdx] === val &&
                    serializeCascaderPath(singleValue.slice(0, colIdx + 1)) ===
                      pathKey;

                  const multiState = multiple
                    ? getMultipleOptionCheckState(
                        option,
                        path,
                        multipleKeySet,
                        fields,
                        changeOnSelect,
                      )
                    : { checked: false, indeterminate: false };

                  const rawLabel = option[fields.label];
                  const labelNode: React.ReactNode =
                    rawLabel !== undefined
                      ? (rawLabel as React.ReactNode)
                      : getCascaderOptionLabelText(option, fields);

                  return (
                    <div
                      key={String(val)}
                      role="option"
                      aria-selected={
                        multiple ? multiState.checked : isSingleSelected
                      }
                      aria-disabled={option.disabled || undefined}
                      className={classNames(
                        prefixCls('cascader-menu-item'),
                        isActive && prefixCls('cascader-menu-item-active'),
                        (isSingleSelected || multiState.checked) &&
                          prefixCls('cascader-menu-item-selected'),
                        option.disabled &&
                          prefixCls('cascader-menu-item-disabled'),
                      )}
                      onMouseEnter={() => {
                        if (expandTrigger === 'hover' && !leaf) {
                          handleOptionActivate(option, colIdx);
                        }
                      }}
                      onClick={() => handleOptionClick(option, colIdx)}
                    >
                      {multiple && (
                        <span
                          className={prefixCls('cascader-checkbox')}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            size="sm"
                            checked={multiState.checked}
                            indeterminate={multiState.indeterminate}
                            disabled={option.disabled}
                            tabIndex={-1}
                            aria-label={getCascaderOptionLabelText(
                              option,
                              fields,
                            )}
                            onChange={() =>
                              handleToggleMultipleOption(option, path)
                            }
                          />
                        </span>
                      )}
                      <span className={prefixCls('cascader-menu-item-label')}>
                        {labelNode}
                      </span>
                      {!leaf && (
                        <ChevronRight
                          size={14}
                          className={prefixCls('cascader-expand-icon')}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    ) : null;

    return (
      <div ref={setMergedRef} className={rootCls} style={style}>
        <div
          className={prefixCls('cascader-selector')}
          role="combobox"
          tabIndex={resolvedDisabled ? -1 : 0}
          aria-expanded={isOpen}
          aria-controls={isOpen ? popupId : undefined}
          aria-haspopup="listbox"
          aria-disabled={resolvedDisabled || undefined}
          aria-invalid={resolvedStatus === 'error' ? true : ariaInvalid}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          onClick={() => updateOpen(!isOpen)}
          onKeyDown={handleTriggerKeyDown}
        >
          <div className={prefixCls('cascader-selection-content')}>
            {!hasValue ? (
              <span className={prefixCls('cascader-placeholder')}>
                {resolvedPlaceholder}
              </span>
            ) : multiple ? (
              <div className={prefixCls('cascader-tags')}>
                {visibleMultiplePaths.map((path) => {
                  const key = serializeCascaderPath(path);
                  const label = renderPathLabel(path);
                  return (
                    <span key={key} className={prefixCls('cascader-tag')}>
                      <span className={prefixCls('cascader-tag-text')}>
                        {label}
                      </span>
                      {!resolvedDisabled && (
                        <button
                          type="button"
                          className={prefixCls('cascader-tag-close')}
                          aria-label={`${locale.cascader.clearAriaLabel} ${path.join('/')}`}
                          onClick={(e) => handleRemoveTag(key, e)}
                        >
                          <Close size={10} aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  );
                })}
                {omittedCount > 0 && (
                  <span className={prefixCls('cascader-tag')}>
                    +{omittedCount}...
                  </span>
                )}
              </div>
            ) : (
              <span className={prefixCls('cascader-selection-item')}>
                {renderPathLabel(singleValue)}
              </span>
            )}
          </div>

          <span className={prefixCls('cascader-suffix')}>
            {showClearBtn && (
              <button
                type="button"
                className={prefixCls('cascader-clear')}
                aria-label={locale.cascader.clearAriaLabel}
                onClick={handleClear}
              >
                <Close size={12} aria-hidden="true" />
              </button>
            )}
            <span className={prefixCls('cascader-arrow')} aria-hidden="true">
              <ChevronDown size={14} />
            </span>
          </span>
        </div>

        {popupNode && renderOverlayPortal(popupNode, resolvedContainer)}
      </div>
    );
  },
);

Cascader.displayName = 'Cascader';
