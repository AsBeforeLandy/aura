import React, { forwardRef, createContext } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useLocale } from '../locale';
import './index.less';

/* ===== 数据驱动项配置 ===== */
export interface BreadcrumbItemConfig {
  /** 唯一标识 */
  key?: React.Key;
  /** 显示内容 */
  title: React.ReactNode;
  /** 链接地址 */
  href?: string;
  /** 点击回调 */
  onClick?: () => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/* ===== Context ===== */
interface BreadcrumbContextValue {
  /** 是否为最后一个项 */
  isLast: (index: number) => boolean;
  /** 总子项数量 */
  total: number;
  separator: React.ReactNode;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

/* ===== Breadcrumb.Item ===== */
export interface BreadcrumbItemProps {
  /** 链接地址 */
  href?: string;
  /** 点击回调 */
  onClick?: () => void;
  /** 是否为当前页（最后一项由 Breadcrumb 自动注入） */
  'aria-current'?: React.AriaAttributes['aria-current'];
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const BreadcrumbItem = forwardRef<HTMLSpanElement, BreadcrumbItemProps>(
  (
    { href, onClick, 'aria-current': ariaCurrent, className, style, children },
    ref,
  ) => {
    const itemCls = classNames(prefixCls('breadcrumb-item'), className);

    return (
      <li
        ref={ref as React.Ref<HTMLLIElement>}
        className={prefixCls('breadcrumb-item-wrapper')}
      >
        {href ? (
          <a
            href={href}
            className={itemCls}
            style={style}
            onClick={onClick}
            role="link"
            aria-current={ariaCurrent}
          >
            {children}
          </a>
        ) : onClick ? (
          <span
            className={itemCls}
            style={style}
            onClick={onClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }}
            role="button"
            tabIndex={0}
            aria-current={ariaCurrent}
          >
            {children}
          </span>
        ) : (
          <span className={itemCls} style={style} aria-current={ariaCurrent}>
            {children}
          </span>
        )}
      </li>
    );
  },
);

BreadcrumbItem.displayName = 'Breadcrumb.Item';

/* ===== Breadcrumb（主组件） ===== */
export interface BreadcrumbProps {
  /** 数据驱动路由项列表 */
  items?: BreadcrumbItemConfig[];
  /** 自定义数据项渲染函数 */
  itemRender?: (
    item: BreadcrumbItemConfig,
    index: number,
    items: BreadcrumbItemConfig[],
    isLast: boolean,
  ) => React.ReactNode;
  /** 分隔符
   *  @default '/'
   */
  separator?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const BreadcrumbBase = forwardRef<HTMLElement, BreadcrumbProps>(
  ({ items, itemRender, separator = '/', className, style, children }, ref) => {
    const locale = useLocale();
    const childArray = React.Children.toArray(children);
    const total = items ? items.length : childArray.length;

    const ctxValue: BreadcrumbContextValue = {
      isLast: (index: number) => index === total - 1,
      total,
      separator,
    };

    const wrapperCls = classNames(prefixCls('breadcrumb'), className);

    const renderListContent = () => {
      if (items) {
        return items.map((item, index) => {
          const isLast = index === items.length - 1;
          const itemKey = item.key ?? index;
          const renderedContent = itemRender
            ? itemRender(item, index, items, isLast)
            : item.title;

          return (
            <React.Fragment key={itemKey}>
              {itemRender ? (
                <li className={prefixCls('breadcrumb-item-wrapper')}>
                  <span
                    className={classNames(
                      prefixCls('breadcrumb-item'),
                      item.className,
                      isLast && prefixCls('breadcrumb-item-last'),
                    )}
                    style={item.style}
                    aria-current={isLast ? 'page' : undefined}
                  >
                    {renderedContent}
                  </span>
                </li>
              ) : (
                <BreadcrumbItem
                  href={isLast ? undefined : item.href}
                  onClick={item.onClick}
                  className={classNames(
                    item.className,
                    isLast && prefixCls('breadcrumb-item-last'),
                  )}
                  style={item.style}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {renderedContent}
                </BreadcrumbItem>
              )}
              {!isLast && (
                <li
                  className={prefixCls('breadcrumb-separator')}
                  aria-hidden="true"
                >
                  {separator}
                </li>
              )}
            </React.Fragment>
          );
        });
      }

      return childArray.map((child, index) => {
        const isLast = index === total - 1;
        return (
          <React.Fragment key={index}>
            {React.isValidElement<BreadcrumbItemProps>(child)
              ? React.cloneElement(child, {
                  ...child.props,
                  className: classNames(
                    child.props.className,
                    isLast && prefixCls('breadcrumb-item-last'),
                  ),
                  'aria-current': isLast
                    ? (child.props['aria-current'] ?? 'page')
                    : child.props['aria-current'],
                })
              : child}
            {!isLast && (
              <li
                className={prefixCls('breadcrumb-separator')}
                aria-hidden="true"
              >
                {separator}
              </li>
            )}
          </React.Fragment>
        );
      });
    };

    return (
      <BreadcrumbContext.Provider value={ctxValue}>
        <nav
          ref={ref}
          className={wrapperCls}
          style={style}
          aria-label={locale.breadcrumb.navAriaLabel}
          role="navigation"
        >
          <ol className={prefixCls('breadcrumb-list')}>
            {renderListContent()}
          </ol>
        </nav>
      </BreadcrumbContext.Provider>
    );
  },
);

BreadcrumbBase.displayName = 'Breadcrumb';

/* ===== 复合组件导出 ===== */
interface BreadcrumbComponent extends React.ForwardRefExoticComponent<
  BreadcrumbProps & React.RefAttributes<HTMLElement>
> {
  Item: typeof BreadcrumbItem;
}

const Breadcrumb = BreadcrumbBase as unknown as BreadcrumbComponent;
Breadcrumb.Item = BreadcrumbItem;

export { Breadcrumb };
