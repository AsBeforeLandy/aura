import React, { forwardRef, CSSProperties, HTMLAttributes } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

export interface FlexProps extends HTMLAttributes<HTMLDivElement> {
  /** 主轴方向
   *  @default 'row'
   */
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  /** 是否垂直方向排列（等价于 direction='column'，显式传 direction 时以 direction 为准）
   *  @default false
   */
  vertical?: boolean;
  /** 主轴对齐方式 */
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  /** 交叉轴对齐方式 */
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  /** 是否换行，传 true 等价于 'wrap'，false 等价于 'nowrap'
   *  @default 'nowrap'
   */
  wrap?: boolean | 'nowrap' | 'wrap' | 'wrap-reverse';
  /** 间距：预设值或具体像素值 */
  gap?: 'sm' | 'md' | 'lg' | number;
}

/** justify 映射 */
const justifyMap: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

/** align 映射 */
const alignMap: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

/** gap 预设映射 */
const gapMap: Record<string, number> = {
  sm: 8,
  md: 16,
  lg: 24,
};

export const Flex = forwardRef<HTMLDivElement, FlexProps>(
  (
    {
      direction,
      vertical = false,
      justify,
      align,
      wrap = 'nowrap',
      gap,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const cls = classNames(prefixCls('flex'), className);
    const resolvedDirection = direction ?? (vertical ? 'column' : 'row');
    const resolvedWrap =
      typeof wrap === 'boolean' ? (wrap ? 'wrap' : 'nowrap') : wrap;

    // 构建 inline style 用于动态 flex 属性
    const flexStyle: CSSProperties = {
      ...style,
      flexDirection: resolvedDirection,
      flexWrap: resolvedWrap,
      ...(justify ? { justifyContent: justifyMap[justify] } : {}),
      ...(align ? { alignItems: alignMap[align] } : {}),
      ...(gap !== undefined
        ? { gap: typeof gap === 'number' ? `${gap}px` : `${gapMap[gap]}px` }
        : {}),
    };

    return (
      <div ref={ref} className={cls} style={flexStyle} {...rest}>
        {children}
      </div>
    );
  },
);

Flex.displayName = 'Flex';
