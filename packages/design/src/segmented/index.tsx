import React, {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import './index.less';

/** Segmented 选项值类型 */
export type SegmentedValue = string | number;

/** Segmented 对象形态选项 */
export interface SegmentedOption {
  /** 选项展示文本或节点 */
  label: React.ReactNode;
  /** 选项唯一值 */
  value: SegmentedValue;
  /** 选项前缀图标 */
  icon?: React.ReactNode;
  /** 是否禁用该选项 */
  disabled?: boolean;
  /** 自定义选项类名 */
  className?: string;
}

/** Segmented 原始选项类型（支持字符串、数字或对象） */
export type SegmentedRawOption = SegmentedValue | SegmentedOption;

export interface SegmentedProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** 选项列表，支持字符串、数字或配置对象 */
  options: SegmentedRawOption[];
  /** 当前选中值（受控） */
  value?: SegmentedValue;
  /** 默认选中值（非受控；缺省默认选中第一项） */
  defaultValue?: SegmentedValue;
  /** 选中值变化回调 */
  onChange?: (value: SegmentedValue) => void;
  /**
   * 尺寸
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 是否撑满父容器宽度
   * @default false
   */
  block?: boolean;
  /**
   * 是否禁用全部选项
   * @default false
   */
  disabled?: boolean;
  /** 原生表单字段名（传入时同步渲染隐藏 input 便于表单提交） */
  name?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 将原始选项归一化为统一对象形态 */
function normalizeOptions(options: SegmentedRawOption[]): SegmentedOption[] {
  if (!Array.isArray(options)) return [];
  return options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return opt;
    }
    return { label: opt, value: opt };
  });
}

/** 从指定起点按方向循环查找下一个未禁用选项索引 */
function findNextEnabledIndex(
  options: SegmentedOption[],
  startIndex: number,
  step: 1 | -1,
  groupDisabled: boolean,
): number {
  const len = options.length;
  if (len === 0 || groupDisabled) return -1;
  for (let i = 1; i <= len; i += 1) {
    const idx = (startIndex + step * i + len) % len;
    if (!options[idx].disabled) return idx;
  }
  return -1;
}

export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(
  (
    {
      options,
      value,
      defaultValue,
      onChange,
      size,
      block = false,
      disabled = false,
      name,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';

    const normalizedOptions = useMemo(
      () => normalizeOptions(options),
      [options],
    );

    const [internalValue, setInternalValue] = useState<
      SegmentedValue | undefined
    >(() =>
      defaultValue !== undefined ? defaultValue : normalizedOptions[0]?.value,
    );

    const isControlled = value !== undefined;
    const currentValue = isControlled ? value : internalValue;

    const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const selectOption = useCallback(
      (opt: SegmentedOption) => {
        if (disabled || opt.disabled) return;
        if (Object.is(currentValue, opt.value)) return;
        if (!isControlled) {
          setInternalValue(opt.value);
        }
        onChange?.(opt.value);
      },
      [disabled, currentValue, isControlled, onChange],
    );

    // Roving tabIndex：优先让当前已选中且可用项获得 tabIndex=0，否则取首个可用项
    const focusableIndex = useMemo(() => {
      if (disabled) return -1;
      const selectedIdx = normalizedOptions.findIndex(
        (opt) => !opt.disabled && Object.is(opt.value, currentValue),
      );
      if (selectedIdx >= 0) return selectedIdx;
      return normalizedOptions.findIndex((opt) => !opt.disabled);
    }, [disabled, normalizedOptions, currentValue]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
        if (disabled) return;
        let targetIndex = -1;

        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          targetIndex = findNextEnabledIndex(
            normalizedOptions,
            currentIndex,
            1,
            disabled,
          );
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          targetIndex = findNextEnabledIndex(
            normalizedOptions,
            currentIndex,
            -1,
            disabled,
          );
        } else if (e.key === 'Home') {
          targetIndex = normalizedOptions.findIndex((opt) => !opt.disabled);
        } else if (e.key === 'End') {
          for (let i = normalizedOptions.length - 1; i >= 0; i -= 1) {
            if (!normalizedOptions[i].disabled) {
              targetIndex = i;
              break;
            }
          }
        } else {
          return;
        }

        e.preventDefault();
        if (targetIndex >= 0) {
          itemRefs.current[targetIndex]?.focus();
          selectOption(normalizedOptions[targetIndex]);
        }
      },
      [disabled, normalizedOptions, selectOption],
    );

    const rootCls = classNames(
      prefixCls('segmented'),
      prefixCls(`segmented-${resolvedSize}`),
      block && prefixCls('segmented-block'),
      disabled && prefixCls('segmented-disabled'),
      className,
    );

    return (
      <div
        ref={ref}
        className={rootCls}
        style={style}
        role="radiogroup"
        aria-disabled={disabled || undefined}
        {...rest}
      >
        {name && (
          <input
            type="hidden"
            name={name}
            value={currentValue !== undefined ? String(currentValue) : ''}
          />
        )}
        {normalizedOptions.map((opt, index) => {
          const selected = Object.is(currentValue, opt.value);
          const itemDisabled = disabled || Boolean(opt.disabled);
          const itemCls = classNames(
            prefixCls('segmented-item'),
            selected && prefixCls('segmented-item-selected'),
            itemDisabled && prefixCls('segmented-item-disabled'),
            opt.className,
          );

          return (
            <button
              key={String(opt.value)}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={itemDisabled}
              tabIndex={!itemDisabled && index === focusableIndex ? 0 : -1}
              className={itemCls}
              onClick={() => selectOption(opt)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              {opt.icon && (
                <span className={prefixCls('segmented-item-icon')}>
                  {opt.icon}
                </span>
              )}
              <span className={prefixCls('segmented-item-label')}>
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  },
);

Segmented.displayName = 'Segmented';
