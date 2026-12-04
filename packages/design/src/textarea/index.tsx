import React, {
  forwardRef,
  useState,
  useCallback,
  useRef,
  useImperativeHandle,
  useEffect,
  useContext,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import { useLocale } from '../locale';
import { FormDisabledContext } from '../form/disabledContext';
import { useFormItemStatus, resolveControlStatus } from '../form/statusContext';
import './index.less';

export interface TextareaCountConfig {
  /** 自定义字数统计文案渲染 */
  formatter?: (args: {
    value: string;
    count: number;
    maxLength?: number;
  }) => React.ReactNode;
}

export interface TextareaAutoSizeConfig {
  /** 最小行数 */
  minRows?: number;
  /** 最大行数 */
  maxRows?: number;
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 输入框变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'filled' | 'bordered';
  /** 输入框尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 是否自适应高度
   *  true 时自动调整，也可指定单边或双边 { minRows?, maxRows? }
   */
  autoSize?: boolean | TextareaAutoSizeConfig;
  /** 是否显示字符计数；传对象可用 formatter 自定义渲染 */
  showCount?: boolean | TextareaCountConfig;
  /** 是否允许一键清除内容
   *  @default false
   */
  allowClear?: boolean;
  /** 按下回车键的回调 */
  onPressEnter?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  /** 最大字符长度 */
  maxLength?: number;
  /** 校验状态
   *  @default 'default'
   */
  status?: 'default' | 'error' | 'warning';
}

/**
 * 根据行数计算 textarea 高度（像素）
 */
function calculateHeight(textarea: HTMLTextAreaElement, rows: number): number {
  const computedStyle = window.getComputedStyle(textarea);
  const lineHeight = parseFloat(computedStyle.lineHeight) || 20;
  const paddingTop = parseFloat(computedStyle.paddingTop) || 0;
  const paddingBottom = parseFloat(computedStyle.paddingBottom) || 0;
  return lineHeight * rows + paddingTop + paddingBottom;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      variant = 'default',
      size,
      autoSize,
      showCount = false,
      allowClear = false,
      onPressEnter,
      maxLength,
      status,
      disabled,
      className,
      style,
      value,
      defaultValue,
      onChange,
      onKeyDown,
      rows = 4,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);
    const { status: contextStatus } = useFormItemStatus();
    const resolvedSize = size ?? configSize ?? 'md';
    const mergedDisabled = disabled ?? formDisabled ?? false;
    const mergedStatus = resolveControlStatus(status, contextStatus);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const [internalValue, setInternalValue] = useState(defaultValue ?? '');
    const isControlled = value !== undefined;
    const currentValue = String(isControlled ? (value ?? '') : internalValue);

    // 合并 ref
    useImperativeHandle(ref, () => textareaRef.current!);

    // 自适应高度逻辑
    const resizeTextarea = useCallback(() => {
      const textarea = textareaRef.current;
      if (!textarea || !autoSize) return;

      // 先重置高度以获取准确的 scrollHeight
      textarea.style.height = 'auto';

      const minRows =
        typeof autoSize === 'object' && autoSize.minRows !== undefined
          ? autoSize.minRows
          : 1;
      const maxRows =
        typeof autoSize === 'object' && autoSize.maxRows !== undefined
          ? autoSize.maxRows
          : Infinity;

      const minHeight = calculateHeight(textarea, minRows);
      const maxHeight = Number.isFinite(maxRows)
        ? calculateHeight(textarea, maxRows)
        : Infinity;
      const scrollHeight = textarea.scrollHeight;

      const newHeight = Math.max(minHeight, Math.min(scrollHeight, maxHeight));
      textarea.style.height = `${newHeight}px`;
      // 隐藏溢出滚动条（当内容在范围内时）
      textarea.style.overflowY = scrollHeight > maxHeight ? 'auto' : 'hidden';
    }, [autoSize]);

    useEffect(() => {
      resizeTextarea();
    }, [currentValue, resizeTextarea]);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (!isControlled) {
          setInternalValue(e.target.value);
        }
        onChange?.(e);
      },
      [isControlled, onChange],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') onPressEnter?.(e);
        onKeyDown?.(e);
      },
      [onPressEnter, onKeyDown],
    );

    const handleClear = useCallback(() => {
      if (mergedDisabled) return;
      if (!isControlled) {
        setInternalValue('');
      }
      const syntheticEvent = {
        target: { value: '' },
        currentTarget: { value: '' },
      } as React.ChangeEvent<HTMLTextAreaElement>;
      onChange?.(syntheticEvent);
      textareaRef.current?.focus();
    }, [mergedDisabled, isControlled, onChange]);

    const showClear = allowClear && currentValue.length > 0 && !mergedDisabled;
    const countConfig = typeof showCount === 'object' ? showCount : undefined;
    const showCountNode = Boolean(showCount);
    const currentLength = currentValue.length;

    const cls = classNames(
      prefixCls('textarea'),
      variant !== 'default' && prefixCls(`textarea-${variant}`),
      prefixCls(`textarea-${resolvedSize}`),
      mergedStatus && prefixCls(`textarea-${mergedStatus}`),
      mergedDisabled && prefixCls('textarea-disabled'),
      showCountNode && prefixCls('textarea-show-count'),
      allowClear && prefixCls('textarea-allow-clear'),
      className,
    );

    return (
      <div className={cls} style={style}>
        <textarea
          ref={textareaRef}
          className={prefixCls('textarea-element')}
          value={isControlled ? (value ?? '') : internalValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={mergedDisabled}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={mergedStatus === 'error' || undefined}
          {...rest}
        />
        {showClear && (
          <span
            className={prefixCls('textarea-clear')}
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClear();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={locale.input.clearAriaLabel}
          >
            &times;
          </span>
        )}
        {showCountNode && (
          <span className={prefixCls('textarea-count')}>
            {countConfig?.formatter
              ? countConfig.formatter({
                  value: currentValue,
                  count: currentLength,
                  maxLength,
                })
              : maxLength
                ? `${currentLength}/${maxLength}`
                : currentLength}
          </span>
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
