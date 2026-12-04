import React, { forwardRef, useCallback, useContext, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronDown, ChevronUp } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { useFormItemStatus, resolveControlStatus } from '../form/statusContext';
import {
  addNumbers,
  clampNumber,
  formatNumberValue,
  parseNumberText,
  resolveSafeStep,
  roundToPrecision,
} from './utils';
import './index.less';

/** 步进触发详情 */
export interface InputNumberStepInfo {
  /** 每次步进的偏移步长 */
  offset: number;
  /** 步进方向 */
  type: 'up' | 'down';
}

export interface InputNumberProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'size'
  | 'prefix'
  | 'min'
  | 'max'
  | 'step'
> {
  /** 当前数值（受控） */
  value?: number | null;
  /** 默认数值（非受控） */
  defaultValue?: number | null;
  /** 数值变化回调 */
  onChange?: (value: number | null) => void;
  /** 最小值 */
  min?: number;
  /** 最大值 */
  max?: number;
  /**
   * 每次改变步数（支持小数）
   * @default 1
   */
  step?: number;
  /** 数值定点精度（小数位数，非负整数） */
  precision?: number;
  /** 指定输入框展示值的格式化函数 */
  formatter?: (value: number | string | undefined) => string;
  /** 指定从 formatter 展示值还原为数值字符串的解析函数 */
  parser?: (displayValue: string | undefined) => number | string;
  /**
   * 是否显示增减步进按钮
   * @default true
   */
  controls?: boolean;
  /**
   * 是否启用键盘上下方向键增减
   * @default true
   */
  keyboard?: boolean;
  /**
   * 输入框变体样式
   * @default 'default'
   */
  variant?: 'default' | 'filled' | 'bordered';
  /**
   * 输入框尺寸
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 校验状态 */
  status?: 'default' | 'error' | 'warning';
  /** 前缀图标或文案 */
  prefix?: React.ReactNode;
  /** 后缀图标或文案 */
  suffix?: React.ReactNode;
  /** 前置附加标签（渲染在边框外） */
  addonBefore?: React.ReactNode;
  /** 后置附加标签（渲染在边框外） */
  addonAfter?: React.ReactNode;
  /**
   * 是否允许鼠标滚轮增减数值
   * @default false
   */
  changeOnWheel?: boolean;
  /** 占位提示文案 */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否只读 */
  readOnly?: boolean;
  /** 点击上下步进按钮或按上下键触发的回调 */
  onStep?: (value: number, info: InputNumberStepInfo) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 归一化外部传入的可空数值 */
function normalizeNullableNumber(
  val: number | null | undefined,
): number | null {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return null;
  }
  return val;
}

export const InputNumber = forwardRef<HTMLInputElement, InputNumberProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      min,
      max,
      step = 1,
      precision,
      formatter,
      parser,
      controls = true,
      keyboard = true,
      variant = 'default',
      size,
      status,
      prefix: prefixNode,
      suffix: suffixNode,
      addonBefore,
      addonAfter,
      changeOnWheel = false,
      placeholder,
      disabled: disabledProp,
      readOnly = false,
      onStep,
      onFocus,
      onBlur,
      onKeyDown,
      onWheel,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);
    const { status: contextStatus } = useFormItemStatus();

    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? false;
    const mergedStatus = resolveControlStatus(status, contextStatus);
    const safeStep = resolveSafeStep(step);
    const isControlled = value !== undefined;

    const [internalValue, setInternalValue] = useState<number | null>(() =>
      normalizeNullableNumber(defaultValue),
    );
    const currentValue = isControlled
      ? normalizeNullableNumber(value)
      : internalValue;

    const [isEditing, setIsEditing] = useState(false);
    const [inputText, setInputText] = useState<string>(() =>
      formatNumberValue(currentValue, precision, formatter),
    );

    const displayValue = isEditing
      ? inputText
      : formatNumberValue(currentValue, precision, formatter);

    const commitValue = useCallback(
      (nextVal: number | null) => {
        if (!isControlled) {
          setInternalValue(nextVal);
        }
        if (!Object.is(nextVal, currentValue)) {
          onChange?.(nextVal);
        }
      },
      [isControlled, currentValue, onChange],
    );

    const applyPrecisionAndClamp = useCallback(
      (num: number): number => {
        const clamped = clampNumber(num, min, max);
        if (precision !== undefined && Number.isFinite(precision)) {
          return clampNumber(roundToPrecision(clamped, precision), min, max);
        }
        return clamped;
      },
      [min, max, precision],
    );

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled || readOnly) return;
        const raw = e.target.value;
        setIsEditing(true);
        setInputText(raw);

        const parsed = parseNumberText(raw, parser);
        if (parsed.empty) {
          commitValue(null);
          return;
        }
        if (parsed.valid && parsed.value !== null) {
          const withinMin =
            min === undefined || !Number.isFinite(min) || parsed.value >= min;
          const withinMax =
            max === undefined || !Number.isFinite(max) || parsed.value <= max;
          if (withinMin && withinMax) {
            commitValue(parsed.value);
          }
        }
      },
      [disabled, readOnly, parser, min, max, commitValue],
    );

    const handleFocus = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        setInputText(formatNumberValue(currentValue, precision, formatter));
        setIsEditing(true);
        onFocus?.(e);
      },
      [currentValue, precision, formatter, onFocus],
    );

    const handleBlur = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        if (isEditing) {
          const parsed = parseNumberText(inputText, parser);
          if (parsed.empty) {
            commitValue(null);
          } else if (parsed.valid && parsed.value !== null) {
            const finalized = applyPrecisionAndClamp(parsed.value);
            commitValue(finalized);
          }
          setIsEditing(false);
        }
        onBlur?.(e);
      },
      [
        isEditing,
        inputText,
        parser,
        commitValue,
        applyPrecisionAndClamp,
        onBlur,
      ],
    );

    const handleStep = useCallback(
      (type: 'up' | 'down') => {
        if (disabled || readOnly) return;

        let base = currentValue;
        if (isEditing) {
          const parsed = parseNumberText(inputText, parser);
          if (parsed.valid && !parsed.empty && parsed.value !== null) {
            base = parsed.value;
          }
        }

        const effectiveBase = base ?? 0;
        const offset = type === 'up' ? safeStep : -safeStep;
        const rawNext = addNumbers(effectiveBase, offset, precision);
        const nextVal = applyPrecisionAndClamp(rawNext);

        setIsEditing(false);
        setInputText(formatNumberValue(nextVal, precision, formatter));
        commitValue(nextVal);
        onStep?.(nextVal, { offset: safeStep, type });
      },
      [
        disabled,
        readOnly,
        currentValue,
        isEditing,
        inputText,
        parser,
        safeStep,
        precision,
        applyPrecisionAndClamp,
        formatter,
        commitValue,
        onStep,
      ],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (keyboard && !disabled && !readOnly) {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            handleStep('up');
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            handleStep('down');
          }
        }
        onKeyDown?.(e);
      },
      [keyboard, disabled, readOnly, handleStep, onKeyDown],
    );

    const handleWheel = useCallback(
      (e: React.WheelEvent<HTMLInputElement>) => {
        if (changeOnWheel && !disabled && !readOnly && e.deltaY !== 0) {
          e.preventDefault();
          handleStep(e.deltaY < 0 ? 'up' : 'down');
        }
        onWheel?.(e);
      },
      [changeOnWheel, disabled, readOnly, handleStep, onWheel],
    );

    const isUpDisabled =
      disabled ||
      readOnly ||
      (max !== undefined &&
        Number.isFinite(max) &&
        currentValue !== null &&
        currentValue >= max);

    const isDownDisabled =
      disabled ||
      readOnly ||
      (min !== undefined &&
        Number.isFinite(min) &&
        currentValue !== null &&
        currentValue <= min);

    const hasAddon = Boolean(addonBefore) || Boolean(addonAfter);

    const innerCls = classNames(
      prefixCls('input-number'),
      variant !== 'default' && prefixCls(`input-number-${variant}`),
      prefixCls(`input-number-${resolvedSize}`),
      mergedStatus && prefixCls(`input-number-${mergedStatus}`),
      disabled && prefixCls('input-number-disabled'),
      readOnly && prefixCls('input-number-readonly'),
      !controls && prefixCls('input-number-no-controls'),
      !hasAddon && className,
    );

    const innerContent = (
      <div className={innerCls} style={hasAddon ? undefined : style}>
        {prefixNode && (
          <span className={prefixCls('input-number-prefix')}>{prefixNode}</span>
        )}
        <input
          ref={ref}
          className={prefixCls('input-number-input')}
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-valuenow={currentValue ?? undefined}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-invalid={mergedStatus === 'error' || undefined}
          value={displayValue}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          {...rest}
        />
        {suffixNode && (
          <span className={prefixCls('input-number-suffix')}>{suffixNode}</span>
        )}
        {controls && (
          <div className={prefixCls('input-number-controls')}>
            <button
              type="button"
              tabIndex={-1}
              className={classNames(
                prefixCls('input-number-control'),
                prefixCls('input-number-control-up'),
              )}
              disabled={isUpDisabled}
              aria-label={locale.inputNumber.increaseAriaLabel}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleStep('up')}
            >
              <ChevronUp size={12} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              className={classNames(
                prefixCls('input-number-control'),
                prefixCls('input-number-control-down'),
              )}
              disabled={isDownDisabled}
              aria-label={locale.inputNumber.decreaseAriaLabel}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleStep('down')}
            >
              <ChevronDown size={12} />
            </button>
          </div>
        )}
      </div>
    );

    if (hasAddon) {
      const wrapperCls = classNames(
        prefixCls('input-number-group-wrapper'),
        prefixCls(`input-number-group-wrapper-${resolvedSize}`),
        disabled && prefixCls('input-number-group-wrapper-disabled'),
        Boolean(addonBefore) && prefixCls('input-number-group-has-before'),
        Boolean(addonAfter) && prefixCls('input-number-group-has-after'),
        className,
      );
      return (
        <div className={wrapperCls} style={style}>
          {addonBefore && (
            <span className={prefixCls('input-number-addon')}>
              {addonBefore}
            </span>
          )}
          {innerContent}
          {addonAfter && (
            <span className={prefixCls('input-number-addon')}>
              {addonAfter}
            </span>
          )}
        </div>
      );
    }

    return innerContent;
  },
);

InputNumber.displayName = 'InputNumber';
