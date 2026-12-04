import React, {
  forwardRef,
  useEffect,
  useState,
  useRef,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** 状态点模式（不计数）：success / processing（带光环）/ error / warning / default，
   *  配合 `text` 展示状态说明；设置后 count / dot 等属性不生效 */
  status?: 'success' | 'processing' | 'error' | 'warning' | 'default';
  /** 状态点模式的说明文本 */
  text?: React.ReactNode;
  /** 徽标数字或自定义节点，数字 0 时默认隐藏 */
  count?: number | React.ReactNode;
  /** 是否只显示小圆点 */
  dot?: boolean;
  /** 徽标变体颜色
   *  @default 'error'
   */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  /** 自定义徽标颜色 */
  color?: string;
  /** 徽标尺寸
   *  @default 'default'
   */
  size?: 'default' | 'small';
  /** 徽标位置偏移量 [水平, 垂直]（单位 px） */
  offset?: [number, number];
  /** 溢出计数阈值
   *  @default 99
   */
  overflowCount?: number;
  /** 是否在 count 为 0 时显示 */
  showZero?: boolean;
  /** 包裹的子元素，有则徽标定位在右上角 */
  children?: React.ReactNode;
}

export interface BadgeRibbonProps extends HTMLAttributes<HTMLDivElement> {
  /** 缎带内填充文本 */
  text?: React.ReactNode;
  /** 缎带位置
   *  @default 'end'
   */
  placement?: 'start' | 'end';
  /** 变体颜色
   *  @default 'primary'
   */
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
  /** 自定义缎带颜色 */
  color?: string;
  /** 包裹的子元素 */
  children?: React.ReactNode;
}

/** 缎带徽标 */
export const BadgeRibbon = forwardRef<HTMLDivElement, BadgeRibbonProps>(
  (
    {
      text,
      placement = 'end',
      variant = 'primary',
      color,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const wrapperCls = classNames(prefixCls('badge-ribbon-wrapper'), className);
    const ribbonCls = classNames(
      prefixCls('badge-ribbon'),
      prefixCls(`badge-ribbon-placement-${placement}`),
      !color && prefixCls(`badge-ribbon-${variant}`),
    );
    const ribbonStyle: React.CSSProperties | undefined = color
      ? { backgroundColor: color }
      : undefined;
    const cornerStyle: React.CSSProperties | undefined = color
      ? { color }
      : undefined;

    return (
      <div ref={ref} className={wrapperCls} style={style} {...rest}>
        {children}
        <div className={ribbonCls} style={ribbonStyle}>
          <span className={prefixCls('badge-ribbon-text')}>{text}</span>
          <div
            className={prefixCls('badge-ribbon-corner')}
            style={cornerStyle}
          />
        </div>
      </div>
    );
  },
);

BadgeRibbon.displayName = 'BadgeRibbon';

const BadgeBase = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      status,
      text,
      count,
      dot = false,
      variant = 'error',
      color,
      size = 'default',
      offset,
      overflowCount = 99,
      showZero = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const isNumericCount = typeof count === 'number';
    const numericCount = isNumericCount ? count : 0;

    // 数字翻滚动画：count 为数字且变化时记录旧值与方向（增大 up / 减小 down），
    // 徽标容器与背景保持不动，只有内部数字层做垂直翻滚
    const [roll, setRoll] = useState<{
      from: number;
      dir: 'up' | 'down';
    } | null>(null);
    const prevCountRef = useRef(numericCount);

    useEffect(() => {
      if (isNumericCount && prevCountRef.current !== numericCount) {
        const dir = numericCount > prevCountRef.current ? 'up' : 'down';
        setRoll({ from: prevCountRef.current, dir });
        prevCountRef.current = numericCount;
        const timer = setTimeout(() => setRoll(null), 400);
        return () => clearTimeout(timer);
      }
      prevCountRef.current = numericCount;
    }, [isNumericCount, numericCount]);

    // 状态点模式：不计数，仅状态圆点 + 文本
    if (status) {
      return (
        <span
          ref={ref}
          className={classNames(prefixCls('badge-status'), className)}
          style={style}
          {...rest}
        >
          <span
            className={classNames(
              prefixCls('badge-status-dot'),
              prefixCls(`badge-status-${status}`),
            )}
            style={color ? { backgroundColor: color } : undefined}
          />
          {text != null && (
            <span className={prefixCls('badge-status-text')}>{text}</span>
          )}
        </span>
      );
    }

    const displayCount =
      numericCount > overflowCount ? `${overflowCount}+` : String(numericCount);
    const hasCustomCount =
      !isNumericCount &&
      count !== undefined &&
      count !== null &&
      count !== false;
    const showBadge =
      dot ||
      hasCustomCount ||
      (isNumericCount ? numericCount !== 0 || showZero : showZero);

    // 翻滚层的旧值展示（沿用同一溢出规则）
    const displayFrom =
      roll && roll.from > overflowCount
        ? `${overflowCount}+`
        : roll
          ? String(roll.from)
          : '';

    const badgeCls = classNames(
      prefixCls('badge-dot'),
      variant !== 'default' && !color && prefixCls(`badge-dot-${variant}`),
      dot && prefixCls('badge-dot-small'),
      !dot && size === 'small' && prefixCls('badge-size-small'),
      hasCustomCount && !dot && prefixCls('badge-custom'),
    );

    const badgeInlineStyle: React.CSSProperties | undefined =
      color || offset
        ? {
            ...(color ? { backgroundColor: color } : {}),
            ...(offset
              ? { marginRight: `${-offset[0]}px`, marginTop: `${offset[1]}px` }
              : {}),
          }
        : undefined;

    /** 数字或自定义节点层 */
    const renderCount = () => {
      if (hasCustomCount) {
        return <span className={prefixCls('badge-text')}>{count}</span>;
      }
      if (roll) {
        return (
          <span
            key={numericCount}
            className={classNames(
              prefixCls('badge-roll'),
              prefixCls(`badge-roll-${roll.dir}`),
            )}
          >
            <span className={prefixCls('badge-roll-item')}>{displayFrom}</span>
            <span className={prefixCls('badge-roll-item')}>{displayCount}</span>
          </span>
        );
      }
      return <span className={prefixCls('badge-text')}>{displayCount}</span>;
    };

    // 无子元素：独立显示
    if (children === undefined) {
      const wrapperCls = classNames(prefixCls('badge-standalone'), className);
      return (
        <span ref={ref} className={wrapperCls} style={style} {...rest}>
          {dot && showBadge && (
            <span className={badgeCls} style={badgeInlineStyle} />
          )}
          {!dot && showBadge && (
            <span className={badgeCls} style={badgeInlineStyle}>
              {renderCount()}
            </span>
          )}
        </span>
      );
    }

    // 有子元素：徽标定位在右上角
    const wrapperCls = classNames(prefixCls('badge'), className);

    return (
      <span ref={ref} className={wrapperCls} style={style} {...rest}>
        {children}
        {dot && showBadge && (
          <sup className={badgeCls} style={badgeInlineStyle} />
        )}
        {!dot && showBadge && (
          <sup className={badgeCls} style={badgeInlineStyle}>
            {renderCount()}
          </sup>
        )}
      </span>
    );
  },
);

BadgeBase.displayName = 'Badge';

export interface BadgeComponent extends React.ForwardRefExoticComponent<
  BadgeProps & React.RefAttributes<HTMLSpanElement>
> {
  Ribbon: typeof BadgeRibbon;
}

export const Badge = BadgeBase as BadgeComponent;
Badge.Ribbon = BadgeRibbon;
