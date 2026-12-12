import React, { forwardRef, isValidElement, useMemo } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Loading } from '@aura-react-comp/icons';
import './index.less';

/** 时间轴布局模式 */
export type TimelineMode = 'left' | 'alternate' | 'right';

/** 时间轴节点颜色（支持内置语义色与任意 CSS 颜色值） */
export type TimelineItemColor =
  'primary' | 'success' | 'warning' | 'error' | 'gray' | (string & {});

/** 时间轴单条节点属性 */
export interface TimelineItemProps {
  /** 条目唯一标识（`items` 数据模式） */
  key?: React.Key;
  /**
   * 节点圆点颜色（预设语义色走主题令牌，其他字符串按自定义颜色处理）
   * @default 'primary'
   */
  color?: TimelineItemColor;
  /** 自定义时间轴节点图标 */
  dot?: React.ReactNode;
  /** 独立展示在轴线另一侧的标签（如时间戳） */
  label?: React.ReactNode;
  /** 自定义节点内容所在位置（在 alternate 或带 label 模式下生效） */
  position?: 'left' | 'right';
  /** 节点描述内容 */
  children?: React.ReactNode;
  /** 自定义节点类名 */
  className?: string;
  /** 自定义节点样式 */
  style?: React.CSSProperties;
}

/** Timeline 时间轴组件属性 */
export interface TimelineProps extends React.OlHTMLAttributes<HTMLOListElement> {
  /** 数据驱动条目配置（优先级高于 `<Timeline.Item>` 子节点） */
  items?: TimelineItemProps[];
  /**
   * 时间轴与内容的相对排布模式
   * @default 'left'
   */
  mode?: TimelineMode;
  /**
   * 是否存在进行中/待定幽灵节点，传入节点时展示其内容
   * @default false
   */
  pending?: React.ReactNode | boolean;
  /** 自定义幽灵节点的时间轴图标 */
  pendingDot?: React.ReactNode;
  /**
   * 是否倒序排列节点（开启时 pending 节点置顶）
   * @default false
   */
  reverse?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 声明式 `<Timeline.Item>` 子节点 */
  children?: React.ReactNode;
}

const PRESET_COLORS = new Set([
  'primary',
  'success',
  'warning',
  'error',
  'gray',
]);

interface NormalizedTimelineEntry {
  key: React.Key;
  item: TimelineItemProps;
  isPending?: boolean;
}

/** 从 children 中收集 `<Timeline.Item>` 节点配置 */
function collectTimelineItems(
  children: React.ReactNode,
): NormalizedTimelineEntry[] {
  const result: NormalizedTimelineEntry[] = [];
  React.Children.forEach(children, (child, index) => {
    if (!isValidElement<TimelineItemProps>(child)) {
      return;
    }
    result.push({
      key: child.key ?? index,
      item: {
        color: child.props.color,
        dot: child.props.dot,
        label: child.props.label,
        position: child.props.position,
        children: child.props.children,
        className: child.props.className,
        style: child.props.style,
      },
    });
  });
  return result;
}

/** 计算节点在时间轴上的内容侧方向 */
function resolveItemSide(
  item: TimelineItemProps,
  index: number,
  mode: TimelineMode,
  hasLabel: boolean,
): 'left' | 'right' {
  if (item.position === 'left' || item.position === 'right') {
    return item.position;
  }
  if (mode === 'alternate') {
    return index % 2 === 0 ? 'left' : 'right';
  }
  if (mode === 'right') {
    return 'right';
  }
  return hasLabel ? 'left' : 'left';
}

/**
 * 声明式时间轴子项组件。
 * 在 `<Timeline>` 内使用时由父容器解析并统一布局；单独渲染时也提供语义 `<li>` 兜底。
 */
export const TimelineItem = forwardRef<HTMLLIElement, TimelineItemProps>(
  ({ color = 'primary', dot, label, className, style, children }, ref) => {
    const isPreset = PRESET_COLORS.has(color);
    const headStyle: React.CSSProperties | undefined = isPreset
      ? undefined
      : { borderColor: color, color };

    return (
      <li
        ref={ref}
        className={classNames(prefixCls('timeline-item'), className)}
        style={style}
      >
        <div className={prefixCls('timeline-item-tail')} aria-hidden="true" />
        <div
          className={classNames(
            prefixCls('timeline-item-head'),
            isPreset && prefixCls(`timeline-item-head-${color}`),
            dot !== undefined &&
              dot !== null &&
              prefixCls('timeline-item-head-custom'),
          )}
          style={headStyle}
          aria-hidden="true"
        >
          {dot}
        </div>
        {label !== undefined && label !== null && (
          <div className={prefixCls('timeline-item-label')}>{label}</div>
        )}
        <div className={prefixCls('timeline-item-content')}>{children}</div>
      </li>
    );
  },
);

TimelineItem.displayName = 'TimelineItem';

const TimelineBase = forwardRef<HTMLOListElement, TimelineProps>(
  (
    {
      items,
      mode = 'left',
      pending = false,
      pendingDot,
      reverse = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const hasPending =
      pending !== false && pending !== null && pending !== undefined;

    const entries = useMemo<NormalizedTimelineEntry[]>(() => {
      const rawEntries: NormalizedTimelineEntry[] = Array.isArray(items)
        ? items.map((item, idx) => ({
            key: item.key ?? idx,
            item,
          }))
        : collectTimelineItems(children);

      const ordered = reverse ? [...rawEntries].reverse() : rawEntries;

      if (!hasPending) {
        return ordered;
      }

      const pendingEntry: NormalizedTimelineEntry = {
        key: '__aura_timeline_pending__',
        isPending: true,
        item: {
          color: 'primary',
          dot: pendingDot ?? (
            <Loading
              size={14}
              className={prefixCls('timeline-item-pending-icon')}
            />
          ),
          children: pending === true ? null : pending,
        },
      };

      return reverse ? [pendingEntry, ...ordered] : [...ordered, pendingEntry];
    }, [items, children, reverse, hasPending, pending, pendingDot]);

    const hasLabel = useMemo(
      () =>
        entries.some(
          ({ item }) => item.label !== undefined && item.label !== null,
        ),
      [entries],
    );

    const rootCls = classNames(
      prefixCls('timeline'),
      prefixCls(`timeline-${mode}`),
      hasLabel && prefixCls('timeline-label'),
      hasPending && prefixCls('timeline-pending'),
      reverse && prefixCls('timeline-reverse'),
      className,
    );

    return (
      <ol ref={ref} className={rootCls} style={style} {...rest}>
        {entries.map(({ key, item, isPending }, index) => {
          const color = item.color ?? 'primary';
          const isPreset = PRESET_COLORS.has(color);
          const hasCustomDot = item.dot !== undefined && item.dot !== null;
          const isLast = index === entries.length - 1;
          const isBeforePending =
            !reverse && hasPending && index === entries.length - 2;
          const side = resolveItemSide(item, index, mode, hasLabel);

          const itemCls = classNames(
            prefixCls('timeline-item'),
            isLast && prefixCls('timeline-item-last'),
            isPending && prefixCls('timeline-item-pending'),
            isBeforePending && prefixCls('timeline-item-pending-prev'),
            (mode === 'alternate' || hasLabel || item.position) &&
              prefixCls(`timeline-item-${side}`),
            item.className,
          );

          const headStyle: React.CSSProperties | undefined = isPreset
            ? undefined
            : { borderColor: color, color };

          return (
            <li key={key} className={itemCls} style={item.style}>
              {hasLabel && (
                <div className={prefixCls('timeline-item-label')}>
                  {item.label}
                </div>
              )}
              <div
                className={prefixCls('timeline-item-tail')}
                aria-hidden="true"
              />
              <div
                className={classNames(
                  prefixCls('timeline-item-head'),
                  isPreset && prefixCls(`timeline-item-head-${color}`),
                  hasCustomDot && prefixCls('timeline-item-head-custom'),
                )}
                style={headStyle}
                aria-hidden="true"
              >
                {item.dot}
              </div>
              <div className={prefixCls('timeline-item-content')}>
                {item.children}
              </div>
            </li>
          );
        })}
      </ol>
    );
  },
);

TimelineBase.displayName = 'Timeline';

type TimelineCompoundComponent = React.ForwardRefExoticComponent<
  TimelineProps & React.RefAttributes<HTMLOListElement>
> & {
  Item: typeof TimelineItem;
};

export const Timeline = TimelineBase as TimelineCompoundComponent;
Timeline.Item = TimelineItem;

export default Timeline;
