import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import { Empty } from '../empty';
import { useLocale } from '../locale';
import { Pagination, type PaginationProps } from '../pagination';
import { Spin, type SpinProps } from '../spin';
import './index.less';

/** 列表尺寸 */
export type ListSize = 'sm' | 'md' | 'lg';

/** 列表项排版方向 */
export type ListItemLayout = 'horizontal' | 'vertical';

/** 列表栅格模式配置 */
export interface ListGridType {
  /** 栅格间距（单值或 [水平间距, 垂直间距]） */
  gutter?: number | [number, number];
  /**
   * 每行列数
   * @default 3
   */
  column?: number;
}

/** 列表分页配置（集成 Pagination 组件） */
export interface ListPaginationConfig extends Omit<PaginationProps, 'total'> {
  /** 数据总条数（缺省取 dataSource 长度） */
  total?: number;
  /**
   * 分页器展示位置
   * @default 'bottom'
   */
  position?: 'top' | 'bottom' | 'both';
  /**
   * 分页器水平对齐方式
   * @default 'end'
   */
  align?: 'start' | 'center' | 'end';
}

/** 列表虚拟滚动配置 */
export interface ListVirtualConfig {
  /** 滚动视口高度（px） */
  height: number;
  /** 单行固定高度（px） */
  itemHeight: number;
  /**
   * 上下额外预渲染条数
   * @default 5
   */
  overscan?: number;
}

/** List 列表组件属性 */
export interface ListProps<T = unknown> extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /** 列表数据源 */
  dataSource?: T[];
  /** 数据项渲染函数 */
  renderItem?: (item: T, index: number) => React.ReactNode;
  /** 列表头部内容 */
  header?: React.ReactNode;
  /** 列表底部内容 */
  footer?: React.ReactNode;
  /**
   * 是否展示外边框
   * @default false
   */
  bordered?: boolean;
  /**
   * 是否展示列表项之间的分割线
   * @default true
   */
  split?: boolean;
  /**
   * 列表尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: ListSize;
  /**
   * 列表项内部布局方式
   * @default 'horizontal'
   */
  itemLayout?: ListItemLayout;
  /**
   * 是否处于加载中，或透传 Spin 配置对象
   * @default false
   */
  loading?: boolean | SpinProps;
  /** 栅格布局配置（开启后按网格展示） */
  grid?: ListGridType;
  /**
   * 分页配置，设为 false 时关闭分页
   * @default false
   */
  pagination?: false | ListPaginationConfig;
  /** 底部加载更多区域内容 */
  loadMore?: React.ReactNode;
  /** 局部文案覆写（缺省读取 ConfigProvider 语言包） */
  locale?: {
    /** 空态展示内容 */
    emptyText?: React.ReactNode;
  };
  /** 虚拟滚动配置（仅非栅格列表生效） */
  virtual?: ListVirtualConfig;
  /** 列表项唯一键提取字段或函数 */
  rowKey?: keyof T | ((item: T, index: number) => React.Key);
  /** 声明式子节点（无 dataSource 时直接渲染） */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** List.Item 列表项属性 */
export interface ListItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  /** 列表操作组（水平排布于右侧，竖直排布于底部） */
  actions?: React.ReactNode[];
  /** 额外展示内容（如封面图，位于右侧） */
  extra?: React.ReactNode;
  /** 列表项主体内容 */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** List.Item.Meta 列表元信息属性 */
export interface ListItemMetaProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title'
> {
  /** 图标或头像节点 */
  avatar?: React.ReactNode;
  /** 标题内容 */
  title?: React.ReactNode;
  /** 描述内容 */
  description?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

interface ListContextValue {
  itemLayout: ListItemLayout;
  hasGrid: boolean;
}

const ListContext = createContext<ListContextValue>({
  itemLayout: 'horizontal',
  hasGrid: false,
});

/** 列表项元信息子组件（头像 + 标题 + 描述） */
export const ListItemMeta = forwardRef<HTMLDivElement, ListItemMetaProps>(
  ({ avatar, title, description, className, style, ...rest }, ref) => {
    const cls = classNames(prefixCls('list-item-meta'), className);
    const hasContent =
      (title !== undefined && title !== null) ||
      (description !== undefined && description !== null);

    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {avatar !== undefined && avatar !== null && (
          <div className={prefixCls('list-item-meta-avatar')}>{avatar}</div>
        )}
        {hasContent && (
          <div className={prefixCls('list-item-meta-content')}>
            {title !== undefined && title !== null && (
              <div className={prefixCls('list-item-meta-title')}>{title}</div>
            )}
            {description !== undefined && description !== null && (
              <div className={prefixCls('list-item-meta-description')}>
                {description}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);

ListItemMeta.displayName = 'ListItemMeta';

const ListItemBase = forwardRef<HTMLLIElement, ListItemProps>(
  ({ actions, extra, children, className, style, ...rest }, ref) => {
    const { itemLayout, hasGrid } = useContext(ListContext);
    const isVertical = itemLayout === 'vertical';
    const hasActions = Array.isArray(actions) && actions.length > 0;
    const hasExtra = extra !== undefined && extra !== null;

    const actionsNode = hasActions ? (
      <ul className={prefixCls('list-item-action')}>
        {actions.map((action, index) => (
          <li key={index} className={prefixCls('list-item-action-item')}>
            {action}
          </li>
        ))}
      </ul>
    ) : null;

    const cls = classNames(
      prefixCls('list-item'),
      isVertical && prefixCls('list-item-vertical'),
      hasGrid && prefixCls('list-item-grid'),
      className,
    );

    if (isVertical) {
      return (
        <li ref={ref} className={cls} style={style} {...rest}>
          <div className={prefixCls('list-item-main')}>
            {children}
            {actionsNode}
          </div>
          {hasExtra && (
            <div className={prefixCls('list-item-extra')}>{extra}</div>
          )}
        </li>
      );
    }

    return (
      <li ref={ref} className={cls} style={style} {...rest}>
        <div className={prefixCls('list-item-content')}>{children}</div>
        {actionsNode}
        {hasExtra && (
          <div className={prefixCls('list-item-extra')}>{extra}</div>
        )}
      </li>
    );
  },
);

ListItemBase.displayName = 'ListItem';

type ListItemCompoundComponent = React.ForwardRefExoticComponent<
  ListItemProps & React.RefAttributes<HTMLLIElement>
> & {
  Meta: typeof ListItemMeta;
};

export const ListItem = ListItemBase as ListItemCompoundComponent;
ListItem.Meta = ListItemMeta;

/** 解析列表项唯一 key */
function resolveRowKey<T>(
  item: T,
  index: number,
  rowKey?: keyof T | ((item: T, index: number) => React.Key),
): React.Key {
  if (typeof rowKey === 'function') {
    return rowKey(item, index);
  }
  if (
    rowKey !== undefined &&
    item !== null &&
    typeof item === 'object' &&
    rowKey in item
  ) {
    const candidate = item[rowKey];
    if (typeof candidate === 'string' || typeof candidate === 'number') {
      return candidate;
    }
  }
  if (item !== null && typeof item === 'object' && 'key' in item) {
    const candidate = (item as { key?: unknown }).key;
    if (typeof candidate === 'string' || typeof candidate === 'number') {
      return candidate;
    }
  }
  return index;
}

/** 计算栅格容器内联样式 */
function buildGridStyle(grid?: ListGridType): React.CSSProperties | undefined {
  if (!grid) return undefined;
  const rawColumn = grid.column ?? 3;
  const column =
    Number.isFinite(rawColumn) && rawColumn >= 1 ? Math.floor(rawColumn) : 1;

  let columnGap: number | undefined;
  let rowGap: number | undefined;
  if (Array.isArray(grid.gutter)) {
    [columnGap, rowGap] = grid.gutter;
  } else if (typeof grid.gutter === 'number' && Number.isFinite(grid.gutter)) {
    columnGap = grid.gutter;
    rowGap = grid.gutter;
  }

  return {
    gridTemplateColumns: `repeat(${column}, minmax(0, 1fr))`,
    columnGap: columnGap !== undefined ? `${columnGap}px` : undefined,
    rowGap: rowGap !== undefined ? `${rowGap}px` : undefined,
  };
}

function ListInner<T = unknown>(
  {
    dataSource,
    renderItem,
    header,
    footer,
    bordered = false,
    split = true,
    size,
    itemLayout = 'horizontal',
    loading = false,
    grid,
    pagination = false,
    loadMore,
    locale,
    virtual,
    rowKey,
    children,
    className,
    style,
    ...rest
  }: ListProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const auraLocale = useLocale();
  const configSize = useComponentSize();
  const resolvedSize: ListSize = size ?? configSize ?? 'md';

  const paginationConfig =
    pagination && typeof pagination === 'object' ? pagination : null;

  const [internalPage, setInternalPage] = useState(
    paginationConfig?.defaultCurrent ?? 1,
  );
  const [internalPageSize, setInternalPageSize] = useState(
    paginationConfig?.defaultPageSize ?? 10,
  );

  const rawData = useMemo<T[]>(
    () => (Array.isArray(dataSource) ? dataSource : []),
    [dataSource],
  );

  const activePageSize = paginationConfig
    ? (paginationConfig.pageSize ?? internalPageSize)
    : rawData.length;
  const totalCount = paginationConfig
    ? (paginationConfig.total ?? rawData.length)
    : rawData.length;
  const totalPages = paginationConfig
    ? Math.max(1, Math.ceil(totalCount / Math.max(1, activePageSize)))
    : 1;
  const rawCurrent = paginationConfig
    ? (paginationConfig.current ?? internalPage)
    : 1;
  const currentPage = Math.max(1, Math.min(rawCurrent, totalPages));

  const handlePaginationChange = useCallback(
    (page: number, pageSize: number) => {
      if (paginationConfig?.current === undefined) {
        setInternalPage(page);
      }
      if (paginationConfig?.pageSize === undefined) {
        setInternalPageSize(pageSize);
      }
      paginationConfig?.onChange?.(page, pageSize);
    },
    [paginationConfig],
  );

  // 客户端分页切片（若服务端传入 total > rawData.length 则不二次切片）
  const displayData = useMemo<T[]>(() => {
    if (!paginationConfig) {
      return rawData;
    }
    const isClientPaginated =
      paginationConfig.total === undefined ||
      paginationConfig.total <= rawData.length;
    if (!isClientPaginated) {
      return rawData;
    }
    const start = (currentPage - 1) * activePageSize;
    return rawData.slice(start, start + activePageSize);
  }, [paginationConfig, rawData, currentPage, activePageSize]);

  // 虚拟滚动状态与 rAF 合帧
  const isVirtual = Boolean(virtual) && !grid;
  const virtualHeight = Math.max(1, virtual?.height ?? 300);
  const virtualItemHeight = Math.max(1, virtual?.itemHeight ?? 48);
  const virtualOverscan = Math.max(0, virtual?.overscan ?? 5);

  const [scrollTop, setScrollTop] = useState(0);
  const rafRef = useRef<number | null>(null);
  const pendingScrollTopRef = useRef(0);

  useEffect(
    () => () => {
      if (
        rafRef.current !== null &&
        typeof cancelAnimationFrame === 'function'
      ) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    },
    [],
  );

  const handleVirtualScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      pendingScrollTopRef.current = e.currentTarget.scrollTop;
      if (rafRef.current !== null) return;
      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          setScrollTop(pendingScrollTopRef.current);
        });
      } else {
        setScrollTop(pendingScrollTopRef.current);
      }
    },
    [],
  );

  const virtualRange = useMemo(() => {
    if (!isVirtual) {
      return { start: 0, end: displayData.length, offsetY: 0, totalHeight: 0 };
    }
    const totalHeight = displayData.length * virtualItemHeight;
    const start = Math.max(
      0,
      Math.floor(scrollTop / virtualItemHeight) - virtualOverscan,
    );
    const visibleCount = Math.ceil(virtualHeight / virtualItemHeight);
    const end = Math.min(
      displayData.length,
      start + visibleCount + virtualOverscan * 2,
    );
    return {
      start,
      end,
      offsetY: start * virtualItemHeight,
      totalHeight,
    };
  }, [
    isVirtual,
    displayData.length,
    virtualItemHeight,
    scrollTop,
    virtualOverscan,
    virtualHeight,
  ]);

  const contextValue = useMemo<ListContextValue>(
    () => ({
      itemLayout,
      hasGrid: Boolean(grid),
    }),
    [itemLayout, grid],
  );

  const spinProps: SpinProps =
    typeof loading === 'object' ? loading : { spinning: Boolean(loading) };
  const isLoading = Boolean(spinProps.spinning);

  const paginationPosition = paginationConfig?.position ?? 'bottom';
  const paginationAlign = paginationConfig?.align ?? 'end';

  const renderPagination = (pos: 'top' | 'bottom') => {
    if (!paginationConfig) return null;
    if (paginationPosition !== pos && paginationPosition !== 'both') {
      return null;
    }
    const {
      position: _position,
      align: _align,
      total: _total,
      current: _current,
      pageSize: _pageSize,
      onChange: _onChange,
      ...restPaginationProps
    } = paginationConfig;

    return (
      <div
        className={classNames(
          prefixCls('list-pagination'),
          prefixCls(`list-pagination-${pos}`),
          prefixCls(`list-pagination-align-${paginationAlign}`),
        )}
      >
        <Pagination
          {...restPaginationProps}
          total={totalCount}
          current={currentPage}
          pageSize={activePageSize}
          onChange={handlePaginationChange}
        />
      </div>
    );
  };

  const renderEmptyNode = () => {
    const customEmpty = locale?.emptyText;
    if (customEmpty !== undefined) {
      if (typeof customEmpty === 'string') {
        return (
          <div className={prefixCls('list-empty')}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={customEmpty}
            />
          </div>
        );
      }
      return <div className={prefixCls('list-empty')}>{customEmpty}</div>;
    }
    return (
      <div className={prefixCls('list-empty')}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={auraLocale.list.emptyText}
        />
      </div>
    );
  };

  const renderListItems = () => {
    if (displayData.length > 0 && renderItem) {
      if (isVirtual) {
        const visibleSlice = displayData.slice(
          virtualRange.start,
          virtualRange.end,
        );
        return (
          <div
            className={prefixCls('list-virtual-container')}
            style={{ height: virtualHeight }}
            onScroll={handleVirtualScroll}
          >
            <div
              className={prefixCls('list-virtual-holder')}
              style={{ height: virtualRange.totalHeight }}
            >
              <ul
                className={prefixCls('list-items')}
                style={{ transform: `translateY(${virtualRange.offsetY}px)` }}
              >
                {visibleSlice.map((item, idx) => {
                  const actualIndex = virtualRange.start + idx;
                  const key = resolveRowKey(item, actualIndex, rowKey);
                  return (
                    <React.Fragment key={key}>
                      {renderItem(item, actualIndex)}
                    </React.Fragment>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      }

      const gridStyle = buildGridStyle(grid);
      return (
        <ul
          className={classNames(
            prefixCls('list-items'),
            Boolean(grid) && prefixCls('list-grid-items'),
          )}
          style={gridStyle}
        >
          {displayData.map((item, idx) => {
            const key = resolveRowKey(item, idx, rowKey);
            return (
              <React.Fragment key={key}>{renderItem(item, idx)}</React.Fragment>
            );
          })}
        </ul>
      );
    }

    if (children !== undefined && children !== null && children !== false) {
      const gridStyle = buildGridStyle(grid);
      return (
        <ul
          className={classNames(
            prefixCls('list-items'),
            Boolean(grid) && prefixCls('list-grid-items'),
          )}
          style={gridStyle}
        >
          {children}
        </ul>
      );
    }

    return renderEmptyNode();
  };

  const rootCls = classNames(
    prefixCls('list'),
    prefixCls(`list-${resolvedSize}`),
    bordered && prefixCls('list-bordered'),
    split && !grid && prefixCls('list-split'),
    itemLayout === 'vertical' && prefixCls('list-vertical'),
    Boolean(grid) && prefixCls('list-grid'),
    isLoading && prefixCls('list-loading'),
    className,
  );

  const bodyNode = renderListItems();

  return (
    <ListContext.Provider value={contextValue}>
      <div ref={ref} className={rootCls} style={style} {...rest}>
        {renderPagination('top')}
        {header !== undefined && header !== null && (
          <div className={prefixCls('list-header')}>{header}</div>
        )}
        <div className={prefixCls('list-body')}>
          {loading ? <Spin {...spinProps}>{bodyNode}</Spin> : bodyNode}
        </div>
        {footer !== undefined && footer !== null && (
          <div className={prefixCls('list-footer')}>{footer}</div>
        )}
        {loadMore !== undefined && loadMore !== null && (
          <div className={prefixCls('list-load-more')}>{loadMore}</div>
        )}
        {renderPagination('bottom')}
      </div>
    </ListContext.Provider>
  );
}

const ListBase = forwardRef(ListInner) as <T = unknown>(
  props: ListProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement | null;

type ListCompoundComponent = typeof ListBase & {
  Item: typeof ListItem;
  displayName?: string;
};

export const List = ListBase as ListCompoundComponent;
List.Item = ListItem;
List.displayName = 'List';

export default List;
