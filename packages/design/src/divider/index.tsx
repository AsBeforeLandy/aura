import React, { forwardRef, HTMLAttributes } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  /** 分割线方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 样式变体
   *  @default 'default'
   */
  variant?: 'default' | 'dashed';
  /** 文字位置（仅水平方向且有 children 时生效）
   *  @default 'center'
   */
  orientation?: 'left' | 'center' | 'right';
  /** 文字是否显示为普通正文样式
   *  @default false
   */
  plain?: boolean;
}

export const Divider = forwardRef<HTMLDivElement, DividerProps>(
  (
    {
      direction = 'horizontal',
      variant = 'default',
      orientation = 'center',
      plain = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const hasText =
      direction === 'horizontal' && children !== undefined && children !== null;

    const cls = classNames(
      prefixCls('divider'),
      prefixCls(`divider-${direction}`),
      variant === 'dashed' && prefixCls('divider-dashed'),
      hasText && prefixCls('divider-with-text'),
      hasText && prefixCls(`divider-with-text-${orientation}`),
      hasText && plain && prefixCls('divider-plain'),
      className,
    );

    if (hasText) {
      return (
        <div
          ref={ref}
          className={cls}
          style={style}
          role="separator"
          aria-orientation={direction}
          {...rest}
        >
          <span className={prefixCls('divider-inner-text')}>{children}</span>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cls}
        style={style}
        role="separator"
        aria-orientation={direction}
        {...rest}
      />
    );
  },
);

Divider.displayName = 'Divider';
