import React, { forwardRef, HTMLAttributes, CSSProperties } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

/** 间距预设或像素数值 */
export type SpaceSize = 'sm' | 'md' | 'lg' | number;

export interface SpaceProps extends HTMLAttributes<HTMLDivElement> {
  /** 排列方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 间距大小，支持预设尺寸、自定义像素值或 [水平, 垂直] 双轴元组
   *  @default 'md'
   */
  size?: SpaceSize | [SpaceSize, SpaceSize];
  /** 是否自动换行（仅水平方向有效） */
  wrap?: boolean;
  /** 对齐方式
   *  @default 'start'
   */
  align?: 'start' | 'center' | 'end' | 'baseline';
  /** 相邻子元素之间的分隔符节点 */
  split?: React.ReactNode;
}

export interface SpaceCompactProps extends HTMLAttributes<HTMLDivElement> {
  /** 紧凑排列方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 是否撑满父容器宽度
   *  @default false
   */
  block?: boolean;
}

const sizeMap: Record<string, number> = {
  sm: 8,
  md: 16,
  lg: 24,
};

function resolveGap(value: SpaceSize): number {
  return typeof value === 'number' ? value : (sizeMap[value] ?? 16);
}

/** 紧凑组合容器：消除相邻子元素间重复边框与内侧圆角 */
export const SpaceCompact = forwardRef<HTMLDivElement, SpaceCompactProps>(
  (
    {
      direction = 'horizontal',
      block = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const cls = classNames(
      prefixCls('space-compact'),
      direction === 'vertical' && prefixCls('space-compact-vertical'),
      block && prefixCls('space-compact-block'),
      className,
    );

    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

SpaceCompact.displayName = 'SpaceCompact';

const SpaceBase = forwardRef<HTMLDivElement, SpaceProps>(
  (
    {
      direction = 'horizontal',
      size = 'md',
      wrap = false,
      align = 'start',
      split,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const cls = classNames(
      prefixCls('space'),
      direction === 'vertical' && prefixCls('space-vertical'),
      wrap && prefixCls('space-wrap'),
      align && prefixCls(`space-align-${align}`),
      className,
    );

    const gapStyle: CSSProperties = Array.isArray(size)
      ? {
          columnGap: `${resolveGap(size[0])}px`,
          rowGap: `${resolveGap(size[1])}px`,
        }
      : {
          gap: `${resolveGap(size)}px`,
        };

    const mergedStyle: CSSProperties = {
      ...style,
      ...gapStyle,
    };

    const renderChildren = () => {
      if (split === undefined || split === null) {
        return children;
      }
      const items = React.Children.toArray(children);
      return items.map((child, idx) => (
        <React.Fragment key={idx}>
          {child}
          {idx < items.length - 1 && (
            <span className={prefixCls('space-split')}>{split}</span>
          )}
        </React.Fragment>
      ));
    };

    return (
      <div ref={ref} className={cls} style={mergedStyle} {...rest}>
        {renderChildren()}
      </div>
    );
  },
);

SpaceBase.displayName = 'Space';

export interface SpaceComponent extends React.ForwardRefExoticComponent<
  SpaceProps & React.RefAttributes<HTMLDivElement>
> {
  Compact: typeof SpaceCompact;
}

export const Space = SpaceBase as SpaceComponent;
Space.Compact = SpaceCompact;
