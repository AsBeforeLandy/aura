import React, {
  forwardRef,
  useState,
  useRef,
  useEffect,
  useCallback,
  useContext,
  useId,
  useMemo,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { formatLocaleMessage, useLocale } from '../locale';
import { useComponentSize, usePopupContainer } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import {
  buildSelectRows,
  computeVirtualWindow,
  flattenSelectOptions,
  getOptionLabel,
  isOptionSelected,
  toOutValue,
  toRawValue,
  type LabelInValueObject,
  type SelectOption,
  type SelectOptionGroup,
  type SelectOptionItem,
  type SelectOutValue,
} from './utils';
import './index.less';

export type {
  LabelInValueObject,
  SelectOption,
  SelectOptionGroup,
  SelectOptionItem,
  SelectOutValue,
};

/** 自定义标签渲染回调参数 */
export interface SelectTagRenderProps {
  /** 标签显示内容 */
  label: React.ReactNode;
  /** 选项值 */
  value: string | number;
  /** 是否整体禁用 */
  disabled: boolean;
  /** 是否可关闭 */
  closable: boolean;
  /** 关闭标签回调 */
  onClose: (event?: React.MouseEvent<HTMLElement>) => void;
}

/** 弹层挂载容器配置 */
export type SelectPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

export interface SelectProps extends React.AriaAttributes {
  /** 变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'filled' | 'bordered';
  /** 尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: 'error' | 'warning';
  /** 是否禁用（缺省继承 FormDisabledContext） */
  disabled?: boolean;
  /** 是否加载中 */
  loading?: boolean;
  /** 选项列表，支持普通选项与分组选项混合传入 */
  options: SelectOptionItem[];
  /** 当前值（受控）；labelInValue 时为 `{ value, label }` 形态 */
  value?: SelectOutValue;
  /** 默认值（非受控）；labelInValue 时为 `{ value, label }` 形态 */
  defaultValue?: SelectOutValue;
  /** 选择模式：`'multiple'` 多选、`'tags'` 可输入自由标签（优先于 `multiple`） */
  mode?: 'multiple' | 'tags';
  /** 是否多选（兼容旧用法，等价于 `mode="multiple"`） */
  multiple?: boolean;
  /** 取值是否携带 label（`{ value, label }` 形态），影响 value / defaultValue / onChange
   *  @default false
   */
  labelInValue?: boolean;
  /** 是否可搜索 */
  searchable?: boolean;
  /** 是否可清除（与 `clearable` 兼容等价） */
  allowClear?: boolean;
  /** 是否可清除（兼容旧用法） */
  clearable?: boolean;
  /** 搜索过滤行为：默认按 label 本地包含匹配；传 `false` 关闭本地过滤（配合 onSearch 远程搜索）；传函数自定义
   *  @default true
   */
  filterOption?:
    boolean | ((inputValue: string, option: SelectOption) => boolean);
  /** 搜索输入变化回调（配合 filterOption={false} 做远程搜索） */
  onSearch?: (value: string) => void;
  /** 多选模式下最多显示的标签数量，超出以 `+N...` 收敛 */
  maxTagCount?: number;
  /** 下拉列表为空时展示的内容 */
  notFoundContent?: React.ReactNode;
  /** 占位文本 */
  placeholder?: string;
  /** 下拉面板展开状态（受控） */
  open?: boolean;
  /** 下拉面板默认展开状态（非受控） */
  defaultOpen?: boolean;
  /** 下拉面板展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 下拉面板弹出方位
   *  @default 'bottomLeft'
   */
  placement?: AnchoredPlacement;
  /** 下拉面板宽度是否与选择器同宽
   *  @default true
   */
  popupMatchSelectWidth?: boolean;
  /** 下拉面板挂载容器（缺省继承 ConfigProvider.getPopupContainer，默认 document.body，传 false 原地渲染） */
  getPopupContainer?: SelectPopupContainer;
  /** 下拉面板自定义类名 */
  popupClassName?: string;
  /** 下拉面板自定义样式 */
  popupStyle?: React.CSSProperties;
  /** 自定义单个选项内容渲染 */
  optionRender?: (option: SelectOption) => React.ReactNode;
  /** 自定义多选/标签模式下的已选标签渲染 */
  tagRender?: (props: SelectTagRenderProps) => React.ReactNode;
  /** 自定义下拉面板外层包裹内容（如底部新增操作栏） */
  dropdownRender?: (menu: React.ReactNode) => React.ReactNode;
  /** 是否启用轻量虚拟滚动（适用于上千条大数据量选项）
   *  @default false
   */
  virtual?: boolean;
  /** 虚拟滚动列表视口高度（px）
   *  @default 256
   */
  listHeight?: number;
  /** 虚拟滚动单项高度（px）
   *  @default 36
   */
  listItemHeight?: number;
  /** 值变化回调 */
  onChange?: (value: SelectOutValue) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const DEFAULT_LIST_HEIGHT = 256;
const DEFAULT_ITEM_HEIGHT = 36;

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      variant = 'default',
      size,
      status,
      disabled: disabledProp,
      loading = false,
      options,
      value: controlledValue,
      defaultValue,
      mode,
      multiple = false,
      labelInValue = false,
      searchable = false,
      allowClear,
      clearable = false,
      filterOption,
      onSearch,
      maxTagCount,
      notFoundContent,
      placeholder,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      placement = 'bottomLeft',
      popupMatchSelectWidth = true,
      getPopupContainer,
      popupClassName,
      popupStyle,
      optionRender,
      tagRender,
      dropdownRender,
      virtual = false,
      listHeight = DEFAULT_LIST_HEIGHT,
      listItemHeight = DEFAULT_ITEM_HEIGHT,
      onChange,
      className,
      style,
      // role="combobox" 的元素无法被 <label> 关联，名称只能由 aria-* 提供
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const configPopupContainer = usePopupContainer();
    const formDisabled = useContext(FormDisabledContext);
    const formItemStatus = useFormItemStatus();

    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? false;
    const mergedStatus = resolveControlStatus(status, formItemStatus.status);
    const resolvedPlaceholder = placeholder ?? locale.select.placeholder;
    const canClear = allowClear !== undefined ? allowClear : Boolean(clearable);

    const isTags = mode === 'tags';
    const isMultiple = mode === 'multiple' || isTags || Boolean(multiple);
    const isSearchable = Boolean(searchable || isTags);

    // 拍平选项列表（支持 SelectOption 与 SelectOptionGroup 混合）
    const flatOptions = useMemo(
      () => flattenSelectOptions(options ?? []),
      [options],
    );

    // 收集 labelInValue 传入的回显 label（当远程搜索或动态选项暂未包含该值时兜底）
    const fallbackLabelMap = useMemo(() => {
      const map = new Map<string | number, React.ReactNode>();
      if (!labelInValue) return map;
      const collect = (val: SelectOutValue | undefined) => {
        if (!val) return;
        if (Array.isArray(val)) {
          for (const item of val) {
            if (typeof item === 'object' && item !== null && 'value' in item) {
              if (item.label !== undefined) map.set(item.value, item.label);
            }
          }
        } else if (typeof val === 'object' && 'value' in val) {
          if (val.label !== undefined) map.set(val.value, val.label);
        }
      };
      collect(defaultValue);
      collect(controlledValue);
      return map;
    }, [labelInValue, defaultValue, controlledValue]);

    // 内部维护的值（非受控模式，一律为原始值）
    const [internalValue, setInternalValue] = useState<
      string | number | (string | number)[]
    >(() => {
      const rawDefault = toRawValue(defaultValue, labelInValue);
      if (rawDefault !== undefined) return rawDefault;
      return isMultiple ? [] : '';
    });

    // 当前生效的值（内部一律使用原始值，labelInValue 的转换发生在边界）
    const rawControlled = toRawValue(controlledValue, labelInValue);
    const currentValue =
      rawControlled !== undefined ? rawControlled : internalValue;

    // 下拉面板展开状态（支持受控 / 非受控）
    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const open = disabled
      ? false
      : isOpenControlled
        ? Boolean(controlledOpen)
        : internalOpen;

    const setOpenState = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && disabled) return;
        if (!isOpenControlled) {
          setInternalOpen(nextOpen);
        }
        if (nextOpen !== open) {
          onOpenChange?.(nextOpen);
        }
      },
      [disabled, isOpenControlled, open, onOpenChange],
    );

    // 搜索关键字与键盘高亮索引
    const [searchText, setSearchText] = useState('');
    const [activeIndex, setActiveIndex] = useState<number>(-1);
    const [scrollTop, setScrollTop] = useState(0);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const virtualListRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const scrollRafRef = useRef<number | null>(null);
    const listId = useId();

    // 构建过滤后的渲染行与扁平可选列表
    const { rows, selectableOptions, optionRowIndices } = useMemo(
      () => buildSelectRows(options ?? [], searchText, filterOption, isTags),
      [options, searchText, filterOption, isTags],
    );

    // 锚点弹层定位（Portal 防裁切 + 自动翻转）
    const { style: overlayStyle, updatePosition } = useAnchoredOverlay({
      open,
      triggerRef: containerRef,
      popupRef,
      placement,
      gap: 4,
      matchTriggerWidth: popupMatchSelectWidth,
    });

    // 当多选标签数量变化导致选择器高度变化时，同步弹层位置
    const valueLengthKey = Array.isArray(currentValue)
      ? currentValue.length
      : currentValue;
    useEffect(() => {
      if (open) {
        updatePosition();
      }
    }, [open, valueLengthKey, updatePosition]);

    // 监听打开状态或过滤关键字变化，重置高亮索引与虚拟滚动位置
    useEffect(() => {
      setActiveIndex(-1);
      setScrollTop(0);
      if (virtualListRef.current) {
        virtualListRef.current.scrollTop = 0;
      }
    }, [open, searchText]);

    // 卸载时清理滚动 rAF
    useEffect(() => {
      return () => {
        if (scrollRafRef.current !== null) {
          window.cancelAnimationFrame(scrollRafRef.current);
          scrollRafRef.current = null;
        }
      };
    }, []);

    // 当 activeIndex 变化时，自动将高亮项滚动到可视区域
    useEffect(() => {
      if (!open || activeIndex < 0) return;

      if (virtual) {
        const listEl = virtualListRef.current;
        const rowIndex = optionRowIndices[activeIndex];
        if (listEl && rowIndex !== undefined) {
          const itemTop = rowIndex * listItemHeight;
          const itemBottom = itemTop + listItemHeight;
          const currentScroll = listEl.scrollTop;
          if (itemTop < currentScroll) {
            listEl.scrollTop = itemTop;
            setScrollTop(itemTop);
          } else if (itemBottom > currentScroll + listHeight) {
            const nextScroll = itemBottom - listHeight;
            listEl.scrollTop = nextScroll;
            setScrollTop(nextScroll);
          }
        }
        return;
      }

      const dropdown = popupRef.current;
      if (dropdown) {
        const activeEl = dropdown.querySelectorAll<HTMLElement>(
          `.${prefixCls('select-option')}`,
        )[activeIndex];
        if (activeEl && typeof activeEl.scrollIntoView === 'function') {
          activeEl.scrollIntoView({ block: 'nearest' });
        }
      }
    }, [
      activeIndex,
      open,
      virtual,
      optionRowIndices,
      listItemHeight,
      listHeight,
    ]);

    // 点击外部关闭下拉面板（需同时识别 trigger 容器与 Portal 弹层）
    useEffect(() => {
      if (!open) return undefined;
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node;
        const inTrigger = Boolean(containerRef.current?.contains(target));
        const inPopup = Boolean(popupRef.current?.contains(target));
        if (!inTrigger && !inPopup) {
          setOpenState(false);
          setSearchText('');
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }, [open, setOpenState]);

    // 展开时自动聚焦搜索框
    useEffect(() => {
      if (open && isSearchable && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, [open, isSearchable]);

    // 选中/取消选中某个值
    const handleSelect = useCallback(
      (optionValue: string | number) => {
        if (disabled) return;
        let nextValue: string | number | (string | number)[];

        if (isMultiple) {
          const arr = Array.isArray(currentValue) ? [...currentValue] : [];
          const idx = arr.indexOf(optionValue);
          if (idx >= 0) {
            arr.splice(idx, 1);
          } else {
            arr.push(optionValue);
          }
          nextValue = arr;
        } else {
          nextValue = optionValue;
        }

        if (controlledValue === undefined) {
          setInternalValue(nextValue);
        }
        onChange?.(
          toOutValue(nextValue, labelInValue, flatOptions, fallbackLabelMap),
        );

        if (!isMultiple) {
          setOpenState(false);
          setSearchText('');
        } else if (isTags) {
          setSearchText('');
        }
      },
      [
        disabled,
        controlledValue,
        currentValue,
        isMultiple,
        isTags,
        labelInValue,
        flatOptions,
        fallbackLabelMap,
        onChange,
        setOpenState,
      ],
    );

    // tags 模式下按 Enter 直接创建新标签（不重复添加）
    const handleCreateTag = useCallback(
      (rawTag: string) => {
        if (disabled) return;
        const trimmed = rawTag.trim();
        if (!trimmed) return;
        const arr = Array.isArray(currentValue) ? [...currentValue] : [];
        if (!arr.includes(trimmed)) {
          arr.push(trimmed);
          if (controlledValue === undefined) {
            setInternalValue(arr);
          }
          onChange?.(
            toOutValue(arr, labelInValue, flatOptions, fallbackLabelMap),
          );
        }
        setSearchText('');
      },
      [
        disabled,
        currentValue,
        controlledValue,
        labelInValue,
        flatOptions,
        fallbackLabelMap,
        onChange,
      ],
    );

    // 移除单个已选标签（用于 tag 关闭按钮与 Backspace）
    const handleRemoveTag = useCallback(
      (tagValue: string | number, e?: React.MouseEvent<HTMLElement>) => {
        e?.stopPropagation();
        if (disabled) return;
        if (!Array.isArray(currentValue)) return;
        const nextArr = currentValue.filter((v) => v !== tagValue);
        if (controlledValue === undefined) {
          setInternalValue(nextArr);
        }
        onChange?.(
          toOutValue(nextArr, labelInValue, flatOptions, fallbackLabelMap),
        );
      },
      [
        disabled,
        currentValue,
        controlledValue,
        labelInValue,
        flatOptions,
        fallbackLabelMap,
        onChange,
      ],
    );

    // 清除选择
    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled) return;
        const nextValue = isMultiple ? [] : '';
        if (controlledValue === undefined) {
          setInternalValue(nextValue);
        }
        setSearchText('');
        onChange?.(
          toOutValue(nextValue, labelInValue, flatOptions, fallbackLabelMap),
        );
      },
      [
        disabled,
        controlledValue,
        isMultiple,
        labelInValue,
        flatOptions,
        fallbackLabelMap,
        onChange,
      ],
    );

    // 虚拟滚动容器按帧合并 scrollTop 更新
    const handleVirtualScroll = useCallback(
      (e: React.UIEvent<HTMLDivElement>) => {
        const nextTop = e.currentTarget.scrollTop;
        if (scrollRafRef.current !== null) return;
        scrollRafRef.current = window.requestAnimationFrame(() => {
          scrollRafRef.current = null;
          setScrollTop(nextTop);
        });
      },
      [],
    );

    // 判断是否有值
    const hasValue = Array.isArray(currentValue)
      ? currentValue.length > 0
      : currentValue !== '' && currentValue !== undefined;

    // 解析 Portal 挂载目标
    const resolvedPopupContainer = useMemo<OverlayContainer | undefined>(() => {
      if (getPopupContainer === false) return false;
      if (typeof getPopupContainer === 'function') {
        return () => getPopupContainer(containerRef.current ?? undefined);
      }
      if (getPopupContainer !== undefined) {
        return getPopupContainer;
      }
      if (configPopupContainer) {
        return () => configPopupContainer(containerRef.current ?? undefined);
      }
      return undefined;
    }, [getPopupContainer, configPopupContainer]);

    // 渲染多选/标签模式的内联内容（标签 + 内联搜索框共存，不覆盖已选标签）
    const renderMultipleContent = () => {
      const selectedArr = Array.isArray(currentValue) ? currentValue : [];
      const shownTags =
        maxTagCount !== undefined
          ? selectedArr.slice(0, maxTagCount)
          : selectedArr;
      const omittedCount = selectedArr.length - shownTags.length;
      const showInlineInput = isSearchable && open && !disabled;

      if (selectedArr.length === 0 && !showInlineInput) {
        return (
          <span className={prefixCls('select-placeholder')}>
            {resolvedPlaceholder}
          </span>
        );
      }

      return (
        <span className={prefixCls('select-tags')}>
          {shownTags.map((val) => {
            const label = getOptionLabel(flatOptions, val, fallbackLabelMap);
            const closable = !disabled;
            const onClose = (event?: React.MouseEvent<HTMLElement>) => {
              handleRemoveTag(val, event);
            };
            if (tagRender) {
              return (
                <React.Fragment key={String(val)}>
                  {tagRender({
                    label,
                    value: val,
                    disabled,
                    closable,
                    onClose,
                  })}
                </React.Fragment>
              );
            }
            return (
              <span key={String(val)} className={prefixCls('select-tag')}>
                <span className={prefixCls('select-tag-content')}>{label}</span>
                {closable && (
                  <span
                    className={prefixCls('select-tag-close')}
                    aria-hidden="true"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onClose}
                  >
                    &times;
                  </span>
                )}
              </span>
            );
          })}
          {omittedCount > 0 && (
            <span
              className={prefixCls('select-tag')}
              title={formatLocaleMessage(locale.select.omittedTitle, {
                count: omittedCount,
              })}
            >
              +{omittedCount}...
            </span>
          )}
          {showInlineInput && (
            <input
              ref={searchInputRef}
              className={classNames(
                prefixCls('select-search-input'),
                prefixCls('select-search-input-inline'),
              )}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                onSearch?.(e.target.value);
              }}
              placeholder={selectedArr.length > 0 ? '' : resolvedPlaceholder}
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </span>
      );
    };

    // 渲染单选模式的内容
    const renderSingleContent = () => {
      if (isSearchable && open && !disabled) {
        const selectedLabel =
          hasValue && !Array.isArray(currentValue)
            ? getOptionLabel(flatOptions, currentValue, fallbackLabelMap)
            : undefined;
        const inputPlaceholder =
          typeof selectedLabel === 'string'
            ? selectedLabel
            : resolvedPlaceholder;
        return (
          <input
            ref={searchInputRef}
            className={prefixCls('select-search-input')}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              onSearch?.(e.target.value);
            }}
            placeholder={inputPlaceholder}
            onClick={(e) => e.stopPropagation()}
          />
        );
      }

      if (
        currentValue !== '' &&
        currentValue !== undefined &&
        !Array.isArray(currentValue)
      ) {
        return (
          <span className={prefixCls('select-selection-item')}>
            {getOptionLabel(flatOptions, currentValue, fallbackLabelMap)}
          </span>
        );
      }

      return (
        <span className={prefixCls('select-placeholder')}>
          {resolvedPlaceholder}
        </span>
      );
    };

    // 渲染单行（分组标题或选项）
    const renderRowNode = (
      row: (typeof rows)[number],
      isVirtualRow: boolean,
    ) => {
      if (row.type === 'group') {
        return (
          <div
            key={row.key}
            role="presentation"
            className={prefixCls('select-group-title')}
            style={isVirtualRow ? { height: listItemHeight } : undefined}
          >
            {row.label}
          </div>
        );
      }

      const { option, flatIndex } = row;
      const selected = isOptionSelected(currentValue, option.value);
      const active = activeIndex === flatIndex;

      return (
        <div
          key={row.key}
          className={classNames(
            prefixCls('select-option'),
            selected && prefixCls('select-option-selected'),
            active && prefixCls('select-option-active'),
            option.disabled && prefixCls('select-option-disabled'),
          )}
          style={isVirtualRow ? { height: listItemHeight } : undefined}
          role="option"
          aria-selected={selected}
          aria-disabled={option.disabled || undefined}
          onMouseEnter={() => {
            if (!option.disabled) {
              setActiveIndex(flatIndex);
            }
          }}
          onClick={() => {
            if (option.disabled) return;
            handleSelect(option.value);
          }}
        >
          {isMultiple && (
            <span className={prefixCls('select-option-checkbox')}>
              {selected && (
                <span className={prefixCls('select-option-check')} />
              )}
            </span>
          )}
          <span className={prefixCls('select-option-label')}>
            {optionRender ? optionRender(option) : option.label}
          </span>
          {!isMultiple && selected && (
            <span className={prefixCls('select-option-tick')} />
          )}
        </div>
      );
    };

    // 渲染菜单列表主体（常规 / 虚拟滚动）
    const renderMenuContent = () => {
      if (loading) {
        return (
          <div className={prefixCls('select-loading')}>
            <span className={prefixCls('select-loading-icon')} />
            {locale.select.loadingText}
          </div>
        );
      }

      if (rows.length === 0) {
        return (
          <div className={prefixCls('select-empty')}>
            {notFoundContent ?? locale.select.notFoundContent}
          </div>
        );
      }

      if (virtual) {
        const win = computeVirtualWindow(
          rows.length,
          scrollTop,
          listHeight,
          listItemHeight,
        );
        const visibleRows = rows.slice(win.startIndex, win.endIndex);
        return (
          <div
            ref={virtualListRef}
            className={prefixCls('select-virtual-list')}
            style={{ maxHeight: listHeight }}
            onScroll={handleVirtualScroll}
          >
            <div
              className={prefixCls('select-virtual-holder')}
              style={{ height: win.totalHeight }}
            >
              <div
                className={prefixCls('select-virtual-window')}
                style={{ transform: `translateY(${win.offsetY}px)` }}
              >
                {visibleRows.map((row) => renderRowNode(row, true))}
              </div>
            </div>
          </div>
        );
      }

      return rows.map((row) => renderRowNode(row, false));
    };

    const cls = classNames(
      prefixCls('select'),
      variant !== 'default' && prefixCls(`select-${variant}`),
      prefixCls(`select-${resolvedSize}`),
      mergedStatus && prefixCls(`select-${mergedStatus}`),
      open && prefixCls('select-open'),
      disabled && prefixCls('select-disabled'),
      isMultiple && prefixCls('select-multiple'),
      isTags && prefixCls('select-tags-mode'),
      className,
    );

    const dropdownCls = classNames(
      prefixCls('select-dropdown'),
      prefixCls(`select-dropdown-${resolvedSize}`),
      virtual && prefixCls('select-dropdown-virtual'),
      popupClassName,
    );

    const menuNode = renderMenuContent();

    const dropdownNode =
      open && !disabled
        ? renderOverlayPortal(
            <div
              ref={popupRef}
              className={dropdownCls}
              style={{ ...overlayStyle, ...popupStyle }}
              role="listbox"
              id={listId}
              aria-multiselectable={isMultiple || undefined}
              onMouseDown={(e) => {
                // 避免点击选项或自定义底部按钮时让输入框失焦，但不阻止自定义输入控件聚焦
                if (!(e.target instanceof HTMLInputElement)) {
                  e.preventDefault();
                }
              }}
            >
              {dropdownRender ? dropdownRender(menuNode) : menuNode}
            </div>,
            resolvedPopupContainer,
          )
        : null;

    return (
      <div ref={containerRef} className={cls} style={style}>
        {/* 选择器触发区域 */}
        <div
          ref={ref}
          className={prefixCls('select-selector')}
          onClick={() => {
            if (disabled) return;
            if (isSearchable && open) {
              searchInputRef.current?.focus();
              return;
            }
            setOpenState(!open);
          }}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={
            ariaInvalid ?? (mergedStatus === 'error' ? true : undefined)
          }
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (disabled) return;

            const isInput = e.target instanceof HTMLInputElement;
            if (isInput && e.key === ' ') {
              return;
            }

            // tags/多选模式下，输入框为空时按 Backspace 删除最后一个标签
            if (
              isInput &&
              isMultiple &&
              e.key === 'Backspace' &&
              searchText === '' &&
              Array.isArray(currentValue) &&
              currentValue.length > 0
            ) {
              handleRemoveTag(currentValue[currentValue.length - 1]);
              return;
            }

            if (!open) {
              if (
                e.key === 'ArrowDown' ||
                e.key === 'ArrowUp' ||
                e.key === 'Enter' ||
                e.key === ' '
              ) {
                e.preventDefault();
                setOpenState(true);
              }
              return;
            }

            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (selectableOptions.length === 0) return;

              let nextIndex = activeIndex;
              let count = 0;
              do {
                nextIndex = (nextIndex + 1) % selectableOptions.length;
                count += 1;
              } while (
                selectableOptions[nextIndex].disabled &&
                count < selectableOptions.length
              );

              if (!selectableOptions[nextIndex].disabled) {
                setActiveIndex(nextIndex);
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (selectableOptions.length === 0) return;

              let prevIndex =
                activeIndex < 0 ? selectableOptions.length : activeIndex;
              let count = 0;
              do {
                prevIndex =
                  (prevIndex - 1 + selectableOptions.length) %
                  selectableOptions.length;
                count += 1;
              } while (
                selectableOptions[prevIndex].disabled &&
                count < selectableOptions.length
              );

              if (!selectableOptions[prevIndex].disabled) {
                setActiveIndex(prevIndex);
              }
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (activeIndex >= 0 && activeIndex < selectableOptions.length) {
                const activeOpt = selectableOptions[activeIndex];
                if (!activeOpt.disabled) {
                  handleSelect(activeOpt.value);
                }
              } else if (isTags && searchText.trim() !== '') {
                handleCreateTag(searchText);
              } else {
                setOpenState(false);
                setSearchText('');
              }
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setOpenState(false);
              setSearchText('');
            }
          }}
        >
          {isMultiple ? renderMultipleContent() : renderSingleContent()}
        </div>

        {/* 箭头和清除按钮区域（置于 combobox 兄弟节点，避免嵌套交互控件） */}
        <span className={prefixCls('select-arrow')}>
          {canClear && hasValue && !disabled ? (
            <button
              type="button"
              className={prefixCls('select-clear')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              aria-label={locale.select.clearAriaLabel}
            >
              &times;
            </button>
          ) : (
            <span
              className={prefixCls('select-arrow-icon')}
              aria-hidden="true"
            />
          )}
        </span>

        {/* Portal 下拉面板 */}
        {dropdownNode}
      </div>
    );
  },
);

Select.displayName = 'Select';
