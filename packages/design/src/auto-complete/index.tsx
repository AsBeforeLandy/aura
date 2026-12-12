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
import { Close } from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  type OverlayContainer,
} from '../_utils/overlay';
import {
  useComponentDisabled,
  useComponentSize,
  usePopupContainer,
  type ComponentSize,
} from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import {
  resolveControlStatus,
  useFormItemStatus,
  type FormControlStatus,
} from '../form/statusContext';
import { useLocale } from '../locale';
import {
  buildAutoCompleteRows,
  findNextEnabledIndex,
  type AutoCompleteOption,
  type AutoCompleteOptionGroup,
  type AutoCompleteOptionItem,
} from './utils';
import './index.less';

export type {
  AutoCompleteOption,
  AutoCompleteOptionGroup,
  AutoCompleteOptionItem,
};

/** 自定义输入子元素可接收的注入属性子集 */
interface CustomInputInjectedProps {
  value?: string;
  disabled?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  role?: string;
  'aria-autocomplete'?: 'list';
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-activedescendant'?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'false' | 'true' | 'grammar' | 'spelling';
  onChange?: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
  onFocus?: React.FocusEventHandler<HTMLElement>;
  onBlur?: React.FocusEventHandler<HTMLElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
}

export interface AutoCompleteProps extends React.AriaAttributes {
  /** 当前输入值（受控模式） */
  value?: string;
  /** 默认输入值（非受控模式） */
  defaultValue?: string;
  /** 自动完成建议列表，支持平铺选项与分组选项混合配置 */
  options?: AutoCompleteOptionItem[];
  /** 输入框占位文本 */
  placeholder?: string;
  /** 是否禁用（缺省自动继承表单与全局禁用态） */
  disabled?: boolean;
  /** 是否显示清除按钮
   *  @default false
   */
  allowClear?: boolean;
  /** 控件尺寸（缺省继承 ConfigProvider）
   *  @default 'md'
   */
  size?: ComponentSize;
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: FormControlStatus;
  /** 下拉建议面板展开状态（受控） */
  open?: boolean;
  /** 下拉建议面板默认展开状态（非受控）
   *  @default false
   */
  defaultOpen?: boolean;
  /** 选项过滤规则：`true` 大小写不敏感本地匹配；`false` 关闭本地过滤；函数自定义过滤逻辑
   *  @default true
   */
  filterOption?:
    boolean | ((inputValue: string, option: AutoCompleteOption) => boolean);
  /** 无匹配建议时展示的内容；传入 `null` 时空列表不弹出面板 */
  notFoundContent?: React.ReactNode;
  /** 使用方向键切换高亮项时，是否自动将高亮项值回填至输入框
   *  @default false
   */
  backfill?: boolean;
  /** 是否在挂载时自动获取焦点
   *  @default false
   */
  autoFocus?: boolean;
  /** 弹层挂载容器（缺省继承 ConfigProvider，传 `false` 原地渲染） */
  getPopupContainer?: OverlayContainer;
  /** 输入值或选中值变化回调 */
  onChange?: (value: string) => void;
  /** 输入内容触发搜索时回调 */
  onSearch?: (value: string) => void;
  /** 选中某项建议时回调 */
  onSelect?: (value: string, option: AutoCompleteOption) => void;
  /** 下拉面板展开或收起时回调 */
  onDropdownVisibleChange?: (open: boolean) => void;
  /** 获取焦点时回调 */
  onFocus?: React.FocusEventHandler<HTMLElement>;
  /** 失去焦点时回调 */
  onBlur?: React.FocusEventHandler<HTMLElement>;
  /** 自定义输入元素（如 `<Textarea>` 或定制 `<Input>`） */
  children?: React.ReactElement;
  /** 自定义根容器类名 */
  className?: string;
  /** 自定义根容器样式 */
  style?: React.CSSProperties;
}

/** 自动完成输入框，支持本地/远程建议、分组展示、键盘导航与自定义输入元素 */
export const AutoComplete = forwardRef<HTMLDivElement, AutoCompleteProps>(
  (
    {
      value: controlledValue,
      defaultValue = '',
      options = [],
      placeholder,
      disabled: disabledProp,
      allowClear = false,
      size,
      status,
      open: controlledOpen,
      defaultOpen = false,
      filterOption = true,
      notFoundContent,
      backfill = false,
      autoFocus = false,
      getPopupContainer,
      onChange,
      onSearch,
      onSelect,
      onDropdownVisibleChange,
      onFocus,
      onBlur,
      children,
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
    const configDisabled = useComponentDisabled();
    const configPopupContainer = usePopupContainer();
    const formDisabled = useContext(FormDisabledContext);
    const formItemStatus = useFormItemStatus();

    const resolvedSize: ComponentSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? configDisabled ?? false;
    const mergedStatus = resolveControlStatus(status, formItemStatus.status);
    const resolvedPlaceholder = placeholder ?? locale.autoComplete.placeholder;

    const isControlled = controlledValue !== undefined;
    const [innerValue, setInnerValue] = useState<string>(
      typeof defaultValue === 'string' ? defaultValue : '',
    );
    const committedValue = isControlled
      ? typeof controlledValue === 'string'
        ? controlledValue
        : ''
      : innerValue;

    // backfill 模式下方向键预览的临时回填值（不改变过滤关键字，避免列表骤减）
    const [backfillValue, setBackfillValue] = useState<string | null>(null);
    const displayValue =
      backfillValue !== null ? backfillValue : committedValue;

    const isOpenControlled = controlledOpen !== undefined;
    const [innerOpen, setInnerOpen] = useState<boolean>(defaultOpen);
    const mergedOpen = disabled
      ? false
      : isOpenControlled
        ? Boolean(controlledOpen)
        : innerOpen;

    const [activeIndex, setActiveIndex] = useState<number>(-1);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const listId = useId();

    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        containerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const updateOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && disabled) return;
        if (!isOpenControlled) {
          setInnerOpen(nextOpen);
        }
        if (nextOpen !== mergedOpen) {
          onDropdownVisibleChange?.(nextOpen);
        }
        if (!nextOpen) {
          setActiveIndex(-1);
          setBackfillValue(null);
        }
      },
      [disabled, isOpenControlled, mergedOpen, onDropdownVisibleChange],
    );

    const { rows, filteredOptions } = useMemo(
      () =>
        buildAutoCompleteRows(
          Array.isArray(options) ? options : [],
          committedValue,
          filterOption,
        ),
      [options, committedValue, filterOption],
    );

    // 若明确传 notFoundContent={null} 且无选项，则隐藏空面板
    const hasEmptyContent =
      notFoundContent === undefined
        ? Boolean(locale.autoComplete.notFoundContent)
        : notFoundContent !== null;
    const shouldRenderPopup =
      mergedOpen && (filteredOptions.length > 0 || hasEmptyContent);

    const { style: overlayStyle } = useAnchoredOverlay({
      open: shouldRenderPopup,
      triggerRef: containerRef,
      popupRef,
      placement: 'bottomLeft',
      gap: 4,
      matchTriggerWidth: true,
    });

    // 选项变化后若当前高亮越界，则重置高亮索引
    useEffect(() => {
      if (activeIndex >= filteredOptions.length) {
        setActiveIndex(-1);
      }
    }, [activeIndex, filteredOptions.length]);

    // 高亮项变化时保持在可视范围内
    useEffect(() => {
      if (!shouldRenderPopup || activeIndex < 0) return;
      const popupEl = popupRef.current;
      if (!popupEl) return;
      const optionEl = popupEl.querySelector<HTMLElement>(
        `[data-option-index="${activeIndex}"]`,
      );
      if (optionEl && typeof optionEl.scrollIntoView === 'function') {
        optionEl.scrollIntoView({ block: 'nearest' });
      }
    }, [activeIndex, shouldRenderPopup]);

    // 点击外部关闭建议面板
    useEffect(() => {
      if (!mergedOpen) return undefined;
      const handleOutsideMouseDown = (e: MouseEvent) => {
        const target = e.target as Node;
        const inTrigger = Boolean(containerRef.current?.contains(target));
        const inPopup = Boolean(popupRef.current?.contains(target));
        if (!inTrigger && !inPopup) {
          updateOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutsideMouseDown);
      return () => {
        document.removeEventListener('mousedown', handleOutsideMouseDown);
      };
    }, [mergedOpen, updateOpen]);

    const commitInputChange = useCallback(
      (nextVal: string) => {
        setBackfillValue(null);
        setActiveIndex(-1);
        if (!isControlled) {
          setInnerValue(nextVal);
        }
        onChange?.(nextVal);
        onSearch?.(nextVal);
        updateOpen(true);
      },
      [isControlled, onChange, onSearch, updateOpen],
    );

    const handleSelectOption = useCallback(
      (option: AutoCompleteOption) => {
        if (disabled || option.disabled) return;
        setBackfillValue(null);
        if (!isControlled) {
          setInnerValue(option.value);
        }
        onChange?.(option.value);
        onSelect?.(option.value, option);
        updateOpen(false);
      },
      [disabled, isControlled, onChange, onSelect, updateOpen],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled) return;
        setBackfillValue(null);
        setActiveIndex(-1);
        if (!isControlled) {
          setInnerValue('');
        }
        onChange?.('');
        onSearch?.('');
        inputRef.current?.focus();
      },
      [disabled, isControlled, onChange, onSearch],
    );

    const handleInputFocus = useCallback(
      (e: React.FocusEvent<HTMLElement>) => {
        if (!disabled) {
          updateOpen(true);
        }
        onFocus?.(e);
      },
      [disabled, updateOpen, onFocus],
    );

    const handleInputBlur = useCallback(
      (e: React.FocusEvent<HTMLElement>) => {
        onBlur?.(e);
      },
      [onBlur],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLElement>) => {
        if (disabled) return;

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const step: 1 | -1 = e.key === 'ArrowDown' ? 1 : -1;
          if (!mergedOpen) {
            updateOpen(true);
          }
          const nextIdx = findNextEnabledIndex(
            filteredOptions,
            mergedOpen ? activeIndex : -1,
            step,
          );
          setActiveIndex(nextIdx);
          if (backfill && nextIdx >= 0 && filteredOptions[nextIdx]) {
            setBackfillValue(filteredOptions[nextIdx].value);
          }
          return;
        }

        if (e.key === 'Enter') {
          if (mergedOpen && activeIndex >= 0) {
            const targetOption = filteredOptions[activeIndex];
            if (targetOption && !targetOption.disabled) {
              e.preventDefault();
              handleSelectOption(targetOption);
            }
          }
          return;
        }

        if (e.key === 'Escape' && mergedOpen) {
          e.preventDefault();
          updateOpen(false);
        }
      },
      [
        disabled,
        mergedOpen,
        filteredOptions,
        activeIndex,
        backfill,
        updateOpen,
        handleSelectOption,
      ],
    );

    const activeOptionId =
      shouldRenderPopup && activeIndex >= 0
        ? `${listId}-opt-${activeIndex}`
        : undefined;

    const resolvedPopupContainer: OverlayContainer | undefined =
      getPopupContainer !== undefined
        ? getPopupContainer
        : configPopupContainer
          ? () => configPopupContainer(containerRef.current ?? undefined)
          : undefined;

    const rootCls = classNames(
      prefixCls('auto-complete'),
      prefixCls(`auto-complete-${resolvedSize}`),
      mergedOpen && prefixCls('auto-complete-open'),
      mergedStatus && prefixCls(`auto-complete-${mergedStatus}`),
      disabled && prefixCls('auto-complete-disabled'),
      className,
    );

    const hasCustomChild =
      React.isValidElement<CustomInputInjectedProps>(children);

    const comboboxAriaProps: Partial<CustomInputInjectedProps> = {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': shouldRenderPopup,
      'aria-controls': shouldRenderPopup ? listId : undefined,
      'aria-activedescendant': activeOptionId,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid':
        ariaInvalid ?? (mergedStatus === 'error' ? true : undefined),
    };

    const renderInputElement = () => {
      if (hasCustomChild) {
        const childProps = children.props;
        return React.cloneElement(children, {
          ...comboboxAriaProps,
          value: displayValue,
          disabled: childProps.disabled ?? disabled,
          placeholder: childProps.placeholder ?? resolvedPlaceholder,
          autoFocus: childProps.autoFocus ?? autoFocus,
          onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => {
            childProps.onChange?.(e);
            commitInputChange(e.target.value);
          },
          onFocus: (e: React.FocusEvent<HTMLElement>) => {
            childProps.onFocus?.(e);
            handleInputFocus(e);
          },
          onBlur: (e: React.FocusEvent<HTMLElement>) => {
            childProps.onBlur?.(e);
            handleInputBlur(e);
          },
          onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
            childProps.onKeyDown?.(e);
            handleKeyDown(e);
          },
        });
      }

      const showClear = allowClear && !disabled && displayValue.length > 0;

      return (
        <div className={prefixCls('auto-complete-input-wrap')}>
          <input
            ref={inputRef}
            type="text"
            className={prefixCls('auto-complete-input')}
            value={displayValue}
            placeholder={resolvedPlaceholder}
            disabled={disabled}
            autoFocus={autoFocus}
            autoComplete="off"
            {...comboboxAriaProps}
            onChange={(e) => commitInputChange(e.target.value)}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
          />
          {showClear && (
            <button
              type="button"
              className={prefixCls('auto-complete-clear')}
              aria-label={locale.autoComplete.clearAriaLabel}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
            >
              <Close size={12} />
            </button>
          )}
        </div>
      );
    };

    const emptyNode =
      notFoundContent !== undefined
        ? notFoundContent
        : locale.autoComplete.notFoundContent;

    const popupNode = shouldRenderPopup ? (
      <div
        ref={popupRef}
        id={listId}
        role="listbox"
        className={classNames(
          prefixCls('auto-complete-dropdown'),
          prefixCls(`auto-complete-dropdown-${resolvedSize}`),
        )}
        style={overlayStyle}
      >
        {rows.length > 0 ? (
          rows.map((row) => {
            if (row.type === 'group') {
              return (
                <div
                  key={row.key}
                  className={prefixCls('auto-complete-group-title')}
                  role="presentation"
                >
                  {row.label}
                </div>
              );
            }

            const { option, optionIndex } = row;
            const isActive = optionIndex === activeIndex;
            const isSelected = option.value === committedValue;

            return (
              <div
                key={row.key}
                id={`${listId}-opt-${optionIndex}`}
                role="option"
                data-option-index={optionIndex}
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                className={classNames(
                  prefixCls('auto-complete-option'),
                  isActive && prefixCls('auto-complete-option-active'),
                  isSelected && prefixCls('auto-complete-option-selected'),
                  option.disabled && prefixCls('auto-complete-option-disabled'),
                )}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => {
                  if (!option.disabled) {
                    setActiveIndex(optionIndex);
                  }
                }}
                onClick={() => handleSelectOption(option)}
              >
                {option.label !== undefined ? option.label : option.value}
              </div>
            );
          })
        ) : (
          <div className={prefixCls('auto-complete-empty')}>{emptyNode}</div>
        )}
      </div>
    ) : null;

    return (
      <div ref={setRootRef} className={rootCls} style={style}>
        {renderInputElement()}
        {popupNode && renderOverlayPortal(popupNode, resolvedPopupContainer)}
      </div>
    );
  },
);

AutoComplete.displayName = 'AutoComplete';
