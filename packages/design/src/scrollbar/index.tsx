import React, { forwardRef, HTMLAttributes } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useLocale } from '../locale';
import './index.less';

export interface ScrollbarProps extends HTMLAttributes<HTMLDivElement> {
  /** 最大高度 */
  maxHeight?: number | string;
  /** 最大宽度 */
  maxWidth?: number | string;
  /** 是否始终显示滚动条
   *  @default false
   */
  alwaysShow?: boolean;
}

export const Scrollbar = forwardRef<HTMLDivElement, ScrollbarProps>(
  (
    {
      maxHeight,
      maxWidth,
      alwaysShow = false,
      className,
      style,
      children,
      role = 'region',
      tabIndex = 0,
      'aria-label': ariaLabel,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const cls = classNames(
      prefixCls('scrollbar'),
      alwaysShow && prefixCls('scrollbar-always'),
      className,
    );

    // 处理尺寸值
    const normalizeSize = (
      value: number | string | undefined,
    ): string | undefined => {
      if (value === undefined) return undefined;
      return typeof value === 'number' ? `${value}px` : value;
    };

    const scrollbarStyle: React.CSSProperties = {
      ...style,
      maxHeight: normalizeSize(maxHeight),
      maxWidth: normalizeSize(maxWidth),
    };

    return (
      <div
        ref={ref}
        className={cls}
        style={scrollbarStyle}
        role={role}
        aria-label={ariaLabel ?? locale.scrollbar.ariaLabel}
        tabIndex={tabIndex}
        {...rest}
      >
        {children}
      </div>
    );
  },
);

Scrollbar.displayName = 'Scrollbar';
