import React, { forwardRef, HTMLAttributes, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import './index.less';

/** Card 标签页配置项 */
export interface CardTabListType {
  /** 标签唯一标识 */
  key: string;
  /** 标签标题 */
  label?: React.ReactNode;
  /** 标签标题（兼容别名） */
  tab?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
}

/* ===== CardProps ===== */

export interface CardProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title'
> {
  /** 卡片变体
   *  @default 'default'
   */
  variant?: 'default' | 'elevated' | 'outlined' | 'glass';
  /** 卡片尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 是否可悬浮上浮 */
  hoverable?: boolean;
  /** 是否显示骨架屏加载状态 */
  loading?: boolean;
  /** 卡片标题（快捷属性） */
  title?: React.ReactNode;
  /** 卡片右上角操作区（快捷属性） */
  extra?: React.ReactNode;
  /** 卡片封面（快捷属性） */
  cover?: React.ReactNode;
  /** 卡片底部操作组（快捷属性） */
  actions?: React.ReactNode[];
  /** 页签标题列表（快捷属性） */
  tabList?: CardTabListType[];
  /** 当前激活页签的 key（受控） */
  activeTabKey?: string;
  /** 初始化选中页签的 key（非受控） */
  defaultActiveTabKey?: string;
  /** 页签切换回调 */
  onTabChange?: (key: string) => void;
}

/* ===== Card.Header ===== */

export type CardHeaderProps = HTMLAttributes<HTMLDivElement>;

const Header = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-header'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Header.displayName = 'Card.Header';

/* ===== Card.Title ===== */

export type CardTitleProps = HTMLAttributes<HTMLDivElement>;

const Title = forwardRef<HTMLDivElement, CardTitleProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-title'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Title.displayName = 'Card.Title';

/* ===== Card.Body ===== */

export type CardBodyProps = HTMLAttributes<HTMLDivElement>;

const Body = forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-body'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Body.displayName = 'Card.Body';

/* ===== Card.Actions ===== */

export type CardActionsProps = HTMLAttributes<HTMLDivElement>;

const Actions = forwardRef<HTMLDivElement, CardActionsProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-actions'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Actions.displayName = 'Card.Actions';

/* ===== Card.Footer ===== */

export type CardFooterProps = HTMLAttributes<HTMLDivElement>;

const Footer = forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-footer'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Footer.displayName = 'Card.Footer';

/* ===== Card.Cover ===== */

export type CardCoverProps = HTMLAttributes<HTMLDivElement>;

const Cover = forwardRef<HTMLDivElement, CardCoverProps>(
  ({ className, style, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-cover'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Cover.displayName = 'Card.Cover';

/* ===== Card.Meta ===== */

export interface CardMetaProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title'
> {
  /** 头像或图标 */
  avatar?: React.ReactNode;
  /** 标题内容 */
  title?: React.ReactNode;
  /** 描述内容 */
  description?: React.ReactNode;
}

const Meta = forwardRef<HTMLDivElement, CardMetaProps>(
  ({ avatar, title, description, className, style, ...rest }, ref) => {
    const cls = classNames(prefixCls('card-meta'), className);
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {avatar && (
          <div className={prefixCls('card-meta-avatar')}>{avatar}</div>
        )}
        {(title !== undefined || description !== undefined) && (
          <div className={prefixCls('card-meta-detail')}>
            {title !== undefined && (
              <div className={prefixCls('card-meta-title')}>{title}</div>
            )}
            {description !== undefined && (
              <div className={prefixCls('card-meta-description')}>
                {description}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);

Meta.displayName = 'Card.Meta';

/* ===== Card.Grid ===== */

export interface CardGridProps extends HTMLAttributes<HTMLDivElement> {
  /** 鼠标移过时是否可浮起
   *  @default true
   */
  hoverable?: boolean;
}

const Grid = forwardRef<HTMLDivElement, CardGridProps>(
  ({ hoverable = true, className, style, children, ...rest }, ref) => {
    const cls = classNames(
      prefixCls('card-grid'),
      hoverable && prefixCls('card-grid-hoverable'),
      className,
    );
    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {children}
      </div>
    );
  },
);

Grid.displayName = 'Card.Grid';

/* ===== Card（主组件） ===== */

const CardBase = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = 'default',
      size,
      hoverable = false,
      loading = false,
      title,
      extra,
      cover,
      actions,
      tabList,
      activeTabKey,
      defaultActiveTabKey,
      onTabChange,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const [internalTabKey, setInternalTabKey] = useState<string>(
      () => defaultActiveTabKey ?? tabList?.[0]?.key ?? '',
    );

    const resolvedTabKey =
      activeTabKey !== undefined ? activeTabKey : internalTabKey;

    const handleTabClick = (key: string, disabled?: boolean) => {
      if (disabled) return;
      if (activeTabKey === undefined) {
        setInternalTabKey(key);
      }
      onTabChange?.(key);
    };

    const hasHeader =
      title !== undefined ||
      extra !== undefined ||
      Boolean(tabList && tabList.length > 0);
    const hasShortcutProps =
      hasHeader ||
      cover !== undefined ||
      Boolean(actions && actions.length > 0);

    const hasGridChild = React.Children.toArray(children).some(
      (child) => React.isValidElement(child) && child.type === Grid,
    );

    const cls = classNames(
      prefixCls('card'),
      variant !== 'default' && prefixCls(`card-${variant}`),
      prefixCls(`card-${resolvedSize}`),
      hoverable && prefixCls('card-hoverable'),
      hasGridChild && prefixCls('card-contain-grid'),
      className,
    );

    const skeletonNode = (
      <div className={prefixCls('card-skeleton')}>
        <div className={prefixCls('card-skeleton-header')}>
          <div className={prefixCls('card-skeleton-avatar')} />
          <div className={prefixCls('card-skeleton-title')} />
        </div>
        <div className={prefixCls('card-skeleton-row')} />
        <div className={prefixCls('card-skeleton-row')} />
        <div
          className={classNames(
            prefixCls('card-skeleton-row'),
            prefixCls('card-skeleton-row-short'),
          )}
        />
      </div>
    );

    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {hasHeader && (
          <div
            className={classNames(
              prefixCls('card-header'),
              tabList && tabList.length > 0 && prefixCls('card-header-tabs'),
            )}
          >
            {(title !== undefined || extra !== undefined) && (
              <div className={prefixCls('card-header-wrapper')}>
                {title !== undefined && (
                  <div className={prefixCls('card-title')}>{title}</div>
                )}
                {extra !== undefined && (
                  <div className={prefixCls('card-extra')}>{extra}</div>
                )}
              </div>
            )}
            {tabList && tabList.length > 0 && (
              <div className={prefixCls('card-tabs')} role="tablist">
                {tabList.map((item) => {
                  const isActive = item.key === resolvedTabKey;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      disabled={item.disabled}
                      className={classNames(
                        prefixCls('card-tab'),
                        isActive && prefixCls('card-tab-active'),
                        item.disabled && prefixCls('card-tab-disabled'),
                      )}
                      onClick={() => handleTabClick(item.key, item.disabled)}
                    >
                      {item.label ?? item.tab}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {cover !== undefined && (
          <div className={prefixCls('card-cover')}>{cover}</div>
        )}
        {loading
          ? skeletonNode
          : hasShortcutProps
            ? children !== undefined &&
              children !== null && (
                <div className={prefixCls('card-body')}>{children}</div>
              )
            : children}
        {actions && actions.length > 0 && (
          <ul className={prefixCls('card-actions-list')}>
            {actions.map((action, idx) => (
              <li key={idx} className={prefixCls('card-actions-item')}>
                {action}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  },
);

CardBase.displayName = 'Card';

/* ===== 复合组件导出 ===== */

interface CardComponent extends React.ForwardRefExoticComponent<
  CardProps & React.RefAttributes<HTMLDivElement>
> {
  Header: typeof Header;
  Title: typeof Title;
  Body: typeof Body;
  Actions: typeof Actions;
  Footer: typeof Footer;
  Cover: typeof Cover;
  Meta: typeof Meta;
  Grid: typeof Grid;
}

const Card = CardBase as unknown as CardComponent;
Card.Header = Header;
Card.Title = Title;
Card.Body = Body;
Card.Actions = Actions;
Card.Footer = Footer;
Card.Cover = Cover;
Card.Meta = Meta;
Card.Grid = Grid;

export { Card };
