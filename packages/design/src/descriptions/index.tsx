import React, {
  forwardRef,
  isValidElement,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import './index.less';

/** 详情列表响应式断点 */
type DescriptionsBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

/** 声明式子项组件属性 */
export interface DescriptionsItemProps {
  /** 内容的标签描述 */
  label?: React.ReactNode;
  /** 详情值内容 */
  children?: React.ReactNode;
  /**
   * 包含列的数量，设为 `'filled'` 时自动填满当前行剩余列
   * @default 1
   */
  span?: number | 'filled';
  /** 自定义单元格类名 */
  className?: string;
  /** 自定义单元格样式 */
  style?: React.CSSProperties;
  /** 自定义标签样式 */
  labelStyle?: React.CSSProperties;
  /** 自定义内容样式 */
  contentStyle?: React.CSSProperties;
}

/** 数据驱动模式下的条目配置 */
export interface DescriptionsItemType extends DescriptionsItemProps {
  /** 唯一键值 */
  key?: React.Key;
}

/** Descriptions 描述列表组件属性 */
export interface DescriptionsProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title'
> {
  /** 数据驱动条目列表（优先级高于 `<Descriptions.Item>` 子节点） */
  items?: DescriptionsItemType[];
  /** 描述列表标题，显示在左上方 */
  title?: React.ReactNode;
  /** 描述列表右上角操作区 */
  extra?: React.ReactNode;
  /**
   * 是否展示边框与表头底色
   * @default false
   */
  bordered?: boolean;
  /**
   * 一行包含的条目列数，支持数字或响应式断点对象
   * @default 3
   */
  column?: number | Partial<Record<DescriptionsBreakpoint, number>>;
  /**
   * 列表尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 描述布局方向
   * @default 'horizontal'
   */
  layout?: 'horizontal' | 'vertical';
  /**
   * 是否在标签后展示冒号（带边框模式下默认不展示）
   * @default true
   */
  colon?: boolean;
  /** 统一标签样式（可被单条 labelStyle 覆盖） */
  labelStyle?: React.CSSProperties;
  /** 统一内容样式（可被单条 contentStyle 覆盖） */
  contentStyle?: React.CSSProperties;
  /** 声明式 `<Descriptions.Item>` 子节点 */
  children?: React.ReactNode;
}

/** 声明式描述子项占位组件（由 Descriptions 解析渲染） */
export const DescriptionsItem: React.FC<DescriptionsItemProps> = () => null;
DescriptionsItem.displayName = 'DescriptionsItem';

const BREAKPOINT_ORDER: readonly DescriptionsBreakpoint[] = [
  'xxl',
  'xl',
  'lg',
  'md',
  'sm',
  'xs',
];

const BREAKPOINT_QUERIES: ReadonlyArray<{
  key: DescriptionsBreakpoint;
  query: string;
}> = [
  { key: 'xxl', query: '(min-width: 1600px)' },
  { key: 'xl', query: '(min-width: 1200px)' },
  { key: 'lg', query: '(min-width: 992px)' },
  { key: 'md', query: '(min-width: 768px)' },
  { key: 'sm', query: '(min-width: 576px)' },
];

type ScreenMap = Partial<Record<DescriptionsBreakpoint, boolean>>;

const DEFAULT_SCREENS: ScreenMap = { xs: true };

/** SSR 安全的响应式断点监听 */
function useResponsiveColumnScreens(enabled: boolean): ScreenMap {
  const [screens, setScreens] = useState<ScreenMap>(DEFAULT_SCREENS);

  useEffect(() => {
    if (
      !enabled ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined;
    }

    const entries = BREAKPOINT_QUERIES.map(({ key, query }) => ({
      key,
      mql: window.matchMedia(query),
    }));

    const read = (): ScreenMap => {
      const next: ScreenMap = { xs: true };
      for (const { key, mql } of entries) {
        next[key] = mql.matches;
      }
      return next;
    };

    setScreens(read());

    const handleChange = () => {
      setScreens(read());
    };

    for (const { mql } of entries) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(handleChange);
      }
    }

    return () => {
      for (const { mql } of entries) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handleChange);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(handleChange);
        }
      }
    };
  }, [enabled]);

  return screens;
}

/** 将列数规范化为至少 1 的正整数 */
function normalizeColumnCount(val: unknown, fallback = 3): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return fallback;
  }
  const count = Math.floor(val);
  return count >= 1 ? count : 1;
}

/** 解析当前生效列数 */
function resolveColumn(
  column: DescriptionsProps['column'],
  screens: ScreenMap,
): number {
  if (typeof column === 'number') {
    return normalizeColumnCount(column, 3);
  }
  if (column && typeof column === 'object') {
    for (const bp of BREAKPOINT_ORDER) {
      if (screens[bp] && column[bp] !== undefined) {
        return normalizeColumnCount(column[bp], 3);
      }
    }
    for (let i = BREAKPOINT_ORDER.length - 1; i >= 0; i -= 1) {
      const bp = BREAKPOINT_ORDER[i];
      if (column[bp] !== undefined) {
        return normalizeColumnCount(column[bp], 3);
      }
    }
  }
  return 3;
}

interface ResolvedRowItem {
  key: React.Key;
  item: DescriptionsItemType;
  colSpan: number;
}

/** 从 children 中收集 `<Descriptions.Item>` 配置 */
function collectItemsFromChildren(
  children: React.ReactNode,
): DescriptionsItemType[] {
  const result: DescriptionsItemType[] = [];
  React.Children.forEach(children, (child, index) => {
    if (!isValidElement<DescriptionsItemProps>(child)) return;
    result.push({
      key: child.key ?? index,
      label: child.props.label,
      children: child.props.children,
      span: child.props.span,
      className: child.props.className,
      style: child.props.style,
      labelStyle: child.props.labelStyle,
      contentStyle: child.props.contentStyle,
    });
  });
  return result;
}

/** 根据总列数与单条 span（含 'filled'）拆分为语义表格行 */
function buildDescriptionRows(
  items: DescriptionsItemType[],
  columns: number,
): ResolvedRowItem[][] {
  const rows: ResolvedRowItem[][] = [];
  let currentRow: ResolvedRowItem[] = [];
  let remaining = columns;

  items.forEach((item, index) => {
    const isLast = index === items.length - 1;
    const key = item.key ?? index;

    if (item.span === 'filled') {
      currentRow.push({ key, item, colSpan: remaining });
      rows.push(currentRow);
      currentRow = [];
      remaining = columns;
      return;
    }

    const rawSpan =
      typeof item.span === 'number' && Number.isFinite(item.span)
        ? Math.max(1, Math.floor(item.span))
        : 1;
    const clampedSpan = Math.min(rawSpan, columns);

    if (clampedSpan > remaining && currentRow.length > 0) {
      // 上一行尾项补齐剩余列，避免表格出现空洞
      currentRow[currentRow.length - 1].colSpan += remaining;
      rows.push(currentRow);
      currentRow = [];
      remaining = columns;
    }

    const allocatedSpan = Math.min(clampedSpan, remaining);
    currentRow.push({ key, item, colSpan: allocatedSpan });
    remaining -= allocatedSpan;

    if (remaining === 0) {
      rows.push(currentRow);
      currentRow = [];
      remaining = columns;
    } else if (isLast && currentRow.length > 0) {
      // 最后一行尾项自动补齐剩余列宽，保证边框与列宽齐整
      currentRow[currentRow.length - 1].colSpan += remaining;
      rows.push(currentRow);
      currentRow = [];
      remaining = columns;
    }
  });

  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  return rows;
}

const DescriptionsBase = forwardRef<HTMLDivElement, DescriptionsProps>(
  (
    {
      items,
      title,
      extra,
      bordered = false,
      column = 3,
      size,
      layout = 'horizontal',
      colon,
      labelStyle,
      contentStyle,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const isResponsiveColumn = typeof column === 'object' && column !== null;
    const screens = useResponsiveColumnScreens(isResponsiveColumn);
    const resolvedColumns = useMemo(
      () => resolveColumn(column, screens),
      [column, screens],
    );

    const showColon = colon !== undefined ? colon : !bordered;

    const normalizedItems = useMemo<DescriptionsItemType[]>(() => {
      if (Array.isArray(items)) {
        return items;
      }
      return collectItemsFromChildren(children);
    }, [items, children]);

    const rows = useMemo(
      () => buildDescriptionRows(normalizedItems, resolvedColumns),
      [normalizedItems, resolvedColumns],
    );

    const rootCls = classNames(
      prefixCls('descriptions'),
      prefixCls(`descriptions-${resolvedSize}`),
      bordered && prefixCls('descriptions-bordered'),
      layout === 'vertical' && prefixCls('descriptions-vertical'),
      className,
    );

    const renderRow = (row: ResolvedRowItem[], rowIndex: number) => {
      if (layout === 'vertical') {
        return (
          <React.Fragment key={`row-${rowIndex}`}>
            <tr className={prefixCls('descriptions-row')}>
              {row.map(({ key, item, colSpan }) => (
                <th
                  key={`label-${key}`}
                  colSpan={colSpan}
                  scope="col"
                  className={classNames(
                    prefixCls('descriptions-item-label'),
                    showColon &&
                      item.label !== undefined &&
                      item.label !== null &&
                      prefixCls('descriptions-item-label-colon'),
                    item.className,
                  )}
                  style={{ ...labelStyle, ...item.labelStyle }}
                >
                  {item.label}
                </th>
              ))}
            </tr>
            <tr className={prefixCls('descriptions-row')}>
              {row.map(({ key, item, colSpan }) => (
                <td
                  key={`content-${key}`}
                  colSpan={colSpan}
                  className={classNames(
                    prefixCls('descriptions-item-content'),
                    item.className,
                  )}
                  style={{
                    ...item.style,
                    ...contentStyle,
                    ...item.contentStyle,
                  }}
                >
                  {item.children}
                </td>
              ))}
            </tr>
          </React.Fragment>
        );
      }

      if (bordered) {
        return (
          <tr key={`row-${rowIndex}`} className={prefixCls('descriptions-row')}>
            {row.map(({ key, item, colSpan }) => {
              const hasLabel = item.label !== undefined && item.label !== null;
              return (
                <React.Fragment key={key}>
                  {hasLabel && (
                    <th
                      scope="row"
                      className={classNames(
                        prefixCls('descriptions-item-label'),
                        showColon && prefixCls('descriptions-item-label-colon'),
                        item.className,
                      )}
                      style={{ ...labelStyle, ...item.labelStyle }}
                    >
                      {item.label}
                    </th>
                  )}
                  <td
                    colSpan={hasLabel ? colSpan * 2 - 1 : colSpan * 2}
                    className={classNames(
                      prefixCls('descriptions-item-content'),
                      item.className,
                    )}
                    style={{
                      ...item.style,
                      ...contentStyle,
                      ...item.contentStyle,
                    }}
                  >
                    {item.children}
                  </td>
                </React.Fragment>
              );
            })}
          </tr>
        );
      }

      return (
        <tr key={`row-${rowIndex}`} className={prefixCls('descriptions-row')}>
          {row.map(({ key, item, colSpan }) => {
            const hasLabel = item.label !== undefined && item.label !== null;
            return (
              <td
                key={key}
                colSpan={colSpan}
                className={classNames(
                  prefixCls('descriptions-item'),
                  item.className,
                )}
                style={item.style}
              >
                <div className={prefixCls('descriptions-item-container')}>
                  {hasLabel && (
                    <span
                      className={classNames(
                        prefixCls('descriptions-item-label'),
                        showColon && prefixCls('descriptions-item-label-colon'),
                      )}
                      style={{ ...labelStyle, ...item.labelStyle }}
                    >
                      {item.label}
                    </span>
                  )}
                  <span
                    className={prefixCls('descriptions-item-content')}
                    style={{ ...contentStyle, ...item.contentStyle }}
                  >
                    {item.children}
                  </span>
                </div>
              </td>
            );
          })}
        </tr>
      );
    };

    const hasHeader =
      (title !== undefined && title !== null) ||
      (extra !== undefined && extra !== null);

    return (
      <div ref={ref} className={rootCls} style={style} {...rest}>
        {hasHeader && (
          <div className={prefixCls('descriptions-header')}>
            {title !== undefined && title !== null && (
              <div className={prefixCls('descriptions-title')}>{title}</div>
            )}
            {extra !== undefined && extra !== null && (
              <div className={prefixCls('descriptions-extra')}>{extra}</div>
            )}
          </div>
        )}
        <div className={prefixCls('descriptions-view')}>
          <table className={prefixCls('descriptions-table')}>
            <tbody>{rows.map((row, idx) => renderRow(row, idx))}</tbody>
          </table>
        </div>
      </div>
    );
  },
);

DescriptionsBase.displayName = 'Descriptions';

type DescriptionsCompoundComponent = React.ForwardRefExoticComponent<
  DescriptionsProps & React.RefAttributes<HTMLDivElement>
> & {
  Item: typeof DescriptionsItem;
};

export const Descriptions = DescriptionsBase as DescriptionsCompoundComponent;
Descriptions.Item = DescriptionsItem;
