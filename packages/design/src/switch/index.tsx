import React, { forwardRef, useState, useCallback, useContext } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import './index.less';

/**
 * Switch 的可访问性依赖调用方通过 `aria-label` / `aria-labelledby` 提供名称，
 * 因此这里继承 button 的原生属性并向下转发（`onChange` 因签名不同而排除）。
 */
export interface SwitchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange'
> {
  /** 开关尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否加载中 */
  loading?: boolean;
  /** 是否选中（受控） */
  checked?: boolean;
  /** 默认是否选中 */
  defaultChecked?: boolean;
  /** 选中时显示的内容 */
  checkedChildren?: React.ReactNode;
  /** 未选中时显示的内容 */
  unCheckedChildren?: React.ReactNode;
  /** 切换回调 */
  onChange?: (checked: boolean) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      size,
      disabled,
      loading = false,
      checked: controlledChecked,
      defaultChecked = false,
      checkedChildren,
      unCheckedChildren,
      onChange,
      onClick,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);
    const resolvedSize = size ?? configSize ?? 'md';
    const mergedDisabled = disabled ?? formDisabled ?? false;

    const isControlled = controlledChecked !== undefined;
    const [internalChecked, setInternalChecked] = useState(defaultChecked);
    const checked = isControlled ? controlledChecked : internalChecked;

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        if (mergedDisabled || loading) return;
        const nextChecked = !checked;
        if (!isControlled) {
          setInternalChecked(nextChecked);
        }
        onChange?.(nextChecked);
        onClick?.(e);
      },
      [checked, mergedDisabled, loading, isControlled, onChange, onClick],
    );

    const cls = classNames(
      prefixCls('switch'),
      prefixCls(`switch-${resolvedSize}`),
      checked && prefixCls('switch-checked'),
      mergedDisabled && prefixCls('switch-disabled'),
      loading && prefixCls('switch-loading'),
      className,
    );

    return (
      <button
        ref={ref}
        type="button"
        {...rest}
        role="switch"
        aria-checked={checked}
        aria-busy={loading || undefined}
        className={cls}
        style={style}
        onClick={handleClick}
        disabled={mergedDisabled}
      >
        <span className={prefixCls('switch-inner')}>
          {checked ? checkedChildren : unCheckedChildren}
        </span>
        <span className={prefixCls('switch-handle')}>
          {loading && <span className={prefixCls('switch-loading-icon')} />}
        </span>
      </button>
    );
  },
);

Switch.displayName = 'Switch';
