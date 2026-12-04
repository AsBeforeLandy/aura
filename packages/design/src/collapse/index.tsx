import React, {
  forwardRef,
  createContext,
  useContext,
  useState,
  useCallback,
  useId,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronDown } from '@aura-react-comp/icons';
import './index.less';

/** 可折叠触发区域类型 */
export type CollapseCollapsibleType = 'header' | 'icon' | 'disabled';

/* ===== Collapse Context ===== */

interface CollapseContextValue {
  /** 当前展开的 key 列表 */
  activeKeys: string[];
  /** 切换面板 */
  toggle: (key: string) => void;
  /** 展开图标位置 */
  expandIconPosition: 'start' | 'end';
  /** 默认触发区域 */
  collapsible?: CollapseCollapsibleType;
  /** 折叠后是否销毁内容 */
  destroyInactivePanel: boolean;
  /** 无障碍 ID 前缀 */
  idPrefix: string;
}

const CollapseContext = createContext<CollapseContextValue | null>(null);

/* ===== CollapseItem ===== */

export interface CollapseItemProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title'
> {
  /** 面板唯一标识（避免与 React key 冲突，使用 itemKey） */
  itemKey: string;
  /** 面板标题 */
  title: React.ReactNode;
  /** 标题栏右侧扩展内容 */
  extra?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 可触发折叠的区域类型 */
  collapsible?: CollapseCollapsibleType;
}

/** 数据驱动模式单项配置 */
export interface CollapseItemType {
  /** 面板唯一标识 */
  key: string;
  /** 面板标题 */
  label: React.ReactNode;
  /** 面板内容 */
  children?: React.ReactNode;
  /** 标题栏右侧扩展内容 */
  extra?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 可触发折叠的区域类型 */
  collapsible?: CollapseCollapsibleType;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const CollapseItem = forwardRef<HTMLDivElement, CollapseItemProps>(
  (
    {
      itemKey,
      title,
      extra,
      disabled = false,
      collapsible: itemCollapsible,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const ctx = useContext(CollapseContext);
    if (!ctx) {
      throw new Error('Collapse.Item must be used within a Collapse component');
    }

    const {
      activeKeys,
      toggle,
      expandIconPosition,
      collapsible: groupCollapsible,
      destroyInactivePanel,
      idPrefix,
    } = ctx;

    const resolvedCollapsible = itemCollapsible ?? groupCollapsible ?? 'header';
    const isDisabled = disabled || resolvedCollapsible === 'disabled';
    const isIconOnlyTrigger = !isDisabled && resolvedCollapsible === 'icon';
    const isActive = activeKeys.includes(itemKey);

    const safeKey = itemKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    const headerId = `${idPrefix}-header-${safeKey}`;
    const panelId = `${idPrefix}-panel-${safeKey}`;

    const itemCls = classNames(
      prefixCls('collapse-item'),
      isActive && prefixCls('collapse-item-active'),
      isDisabled && prefixCls('collapse-item-disabled'),
      isIconOnlyTrigger && prefixCls('collapse-item-collapsible-icon'),
      className,
    );

    const triggerToggle = () => {
      if (isDisabled) return;
      toggle(itemKey);
    };

    const handleHeaderClick = () => {
      if (isIconOnlyTrigger) return;
      triggerToggle();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerToggle();
      }
    };

    const renderArrow = () => {
      const arrowCls = classNames(
        prefixCls('collapse-arrow'),
        isActive && prefixCls('collapse-arrow-active'),
      );
      if (isIconOnlyTrigger) {
        return (
          <button
            type="button"
            className={arrowCls}
            aria-expanded={isActive}
            aria-controls={panelId}
            onClick={(e) => {
              e.stopPropagation();
              triggerToggle();
            }}
          >
            <ChevronDown size={14} />
          </button>
        );
      }
      return (
        <span className={arrowCls} aria-hidden="true">
          <ChevronDown size={14} />
        </span>
      );
    };

    return (
      <div ref={ref} className={itemCls} style={style} {...rest}>
        <div
          id={headerId}
          className={prefixCls('collapse-header')}
          onClick={handleHeaderClick}
          onKeyDown={isIconOnlyTrigger ? undefined : handleKeyDown}
          role={isIconOnlyTrigger ? undefined : 'button'}
          tabIndex={isDisabled || isIconOnlyTrigger ? -1 : 0}
          aria-expanded={isIconOnlyTrigger ? undefined : isActive}
          aria-controls={isIconOnlyTrigger ? undefined : panelId}
          aria-disabled={isDisabled}
        >
          {expandIconPosition === 'start' && renderArrow()}
          <span className={prefixCls('collapse-header-text')}>{title}</span>
          {extra !== undefined && (
            <span
              className={prefixCls('collapse-extra')}
              onClick={(e) => e.stopPropagation()}
            >
              {extra}
            </span>
          )}
          {expandIconPosition === 'end' && renderArrow()}
        </div>
        <div
          id={panelId}
          role="region"
          aria-labelledby={headerId}
          aria-hidden={!isActive}
          className={classNames(
            prefixCls('collapse-content'),
            isActive && prefixCls('collapse-content-active'),
          )}
        >
          <div className={prefixCls('collapse-content-box')}>
            {(!destroyInactivePanel || isActive) && (
              <div className={prefixCls('collapse-content-inner')}>
                {children}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  },
);

CollapseItem.displayName = 'Collapse.Item';

/* ===== Collapse（主组件） ===== */

export interface CollapseProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange'
> {
  /** 是否为手风琴模式（同时只展开一个） */
  accordion?: boolean;
  /** 默认展开的面板 key（非受控） */
  defaultActiveKey?: string | string[];
  /** 当前展开的面板 key（受控） */
  activeKey?: string | string[];
  /** 展开变化回调 */
  onChange?: (keys: string[]) => void;
  /** 展开图标位置
   *  @default 'end'
   */
  expandIconPosition?: 'start' | 'end';
  /** 是否为极简样式（去边框与背景，适合嵌在卡片 / 弹窗内）
   *  @default false
   */
  ghost?: boolean;
  /** 数据驱动模式的折叠项列表 */
  items?: CollapseItemType[];
  /** 所有面板默认的触发折叠区域
   *  @default 'header'
   */
  collapsible?: CollapseCollapsibleType;
  /** 销毁折叠隐藏的面板内容
   *  @default false
   */
  destroyInactivePanel?: boolean;
}

const CollapseBase = forwardRef<HTMLDivElement, CollapseProps>(
  (
    {
      accordion = false,
      defaultActiveKey = [],
      activeKey: controlledActiveKey,
      onChange,
      expandIconPosition = 'end',
      ghost = false,
      items,
      collapsible,
      destroyInactivePanel = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const idPrefix = useId();
    const normalizeKeys = (keys: string | string[]): string[] => {
      return Array.isArray(keys) ? keys : [keys];
    };

    const [internalActiveKeys, setInternalActiveKeys] = useState<string[]>(
      normalizeKeys(defaultActiveKey),
    );

    const activeKeys =
      controlledActiveKey !== undefined
        ? normalizeKeys(controlledActiveKey)
        : internalActiveKeys;

    const toggle = useCallback(
      (key: string) => {
        let nextKeys: string[];

        if (activeKeys.includes(key)) {
          // 收起
          nextKeys = activeKeys.filter((k) => k !== key);
        } else {
          // 展开
          if (accordion) {
            nextKeys = [key];
          } else {
            nextKeys = [...activeKeys, key];
          }
        }

        if (controlledActiveKey === undefined) {
          setInternalActiveKeys(nextKeys);
        }
        onChange?.(nextKeys);
      },
      [activeKeys, accordion, controlledActiveKey, onChange],
    );

    const ctx: CollapseContextValue = {
      activeKeys,
      toggle,
      expandIconPosition,
      collapsible,
      destroyInactivePanel,
      idPrefix,
    };

    const cls = classNames(
      prefixCls('collapse'),
      ghost && prefixCls('collapse-ghost'),
      className,
    );

    return (
      <CollapseContext.Provider value={ctx}>
        <div ref={ref} className={cls} style={style} {...rest}>
          {items
            ? items.map((item) => (
                <CollapseItem
                  key={item.key}
                  itemKey={item.key}
                  title={item.label}
                  extra={item.extra}
                  disabled={item.disabled}
                  collapsible={item.collapsible}
                  className={item.className}
                  style={item.style}
                >
                  {item.children}
                </CollapseItem>
              ))
            : children}
        </div>
      </CollapseContext.Provider>
    );
  },
);

CollapseBase.displayName = 'Collapse';

/* ===== 复合组件导出 ===== */

interface CollapseComponent extends React.ForwardRefExoticComponent<
  CollapseProps & React.RefAttributes<HTMLDivElement>
> {
  Item: typeof CollapseItem;
}

const Collapse = CollapseBase as unknown as CollapseComponent;
Collapse.Item = CollapseItem;

export { Collapse };
