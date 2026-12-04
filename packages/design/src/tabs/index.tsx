import React, {
  forwardRef,
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close, Plus } from '@aura-react-comp/icons';
import { useComponentSize } from '../config-provider';
import { useLocale } from '../locale';
import './index.less';

/** 选项卡页签位置 */
export type TabsPosition = 'top' | 'right' | 'bottom' | 'left';

/** 选项卡类型 */
export type TabsType = 'line' | 'card' | 'editable-card';

/** 选项卡栏扩展内容 */
export type TabBarExtraContent =
  | React.ReactNode
  | {
      left?: React.ReactNode;
      right?: React.ReactNode;
    };

/** 数据驱动模式的单项配置 */
export interface TabsItem {
  /** 唯一标识 */
  key: string;
  /** 选项卡标题 */
  label: React.ReactNode;
  /** 选项卡内容 */
  children?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 可编辑卡片模式下是否允许关闭（默认 true） */
  closable?: boolean;
  /** 标题前置图标 */
  icon?: React.ReactNode;
}

/* ===== Context ===== */
interface TabsContextValue {
  activeKey: string;
  onChange: (key: string) => void;
  variant: 'default' | 'card' | 'pill';
  size: 'sm' | 'md' | 'lg';
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('TabItem 必须在 Tabs 内部使用');
  return ctx;
}

/* ===== TabItem ===== */
export interface TabItemProps {
  /** 唯一标识，用于匹配激活状态 */
  tabKey: string;
  /** 选项卡标题 */
  title: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 可编辑卡片模式下是否允许关闭（默认 true） */
  closable?: boolean;
  /** 选项卡内容 */
  children?: React.ReactNode;
}

/** 内部组件：单个选项卡面板 */
const TabItem: React.FC<TabItemProps> = ({ children }) => {
  const { activeKey } = useTabsContext();
  // 只渲染占位，不显示内容 —— Tabs 组件自己控制渲染
  void activeKey;
  return <>{children}</>;
};

TabItem.displayName = 'TabItem';

/* ===== Tabs ===== */
export interface TabsProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange'
> {
  /** 默认激活的 tabKey */
  defaultActiveKey?: string;
  /** 受控激活的 tabKey */
  activeKey?: string;
  /** 数据驱动模式的选项卡列表（传入后优先于 children） */
  items?: TabsItem[];
  /** 页签基本样式类型（传入后覆盖 variant 对应的样式） */
  type?: TabsType;
  /** 变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'card' | 'pill';
  /** 页签位置
   *  @default 'top'
   */
  tabPosition?: TabsPosition;
  /** 标签是否居中展示
   *  @default false
   */
  centered?: boolean;
  /** tab bar 上额外的元素 */
  tabBarExtraContent?: TabBarExtraContent;
  /** 新增和删除页签的回调（在 type="editable-card" 时有效） */
  onEdit?: (
    targetKey: string | React.MouseEvent | React.KeyboardEvent,
    action: 'add' | 'remove',
  ) => void;
  /** 是否隐藏加号图标（在 type="editable-card" 时有效）
   *  @default false
   */
  hideAdd?: boolean;
  /** 尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 切换回调 */
  onChange?: (key: string) => void;
  /** 切换后是否销毁非激活面板；默认保留已访问面板的挂载状态（保留表单等内部状态） */
  destroyInactiveTabPane?: boolean;
}

interface NormalizedTabItem {
  tabKey: string;
  title: React.ReactNode;
  disabled: boolean;
  closable: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

/** 判断是否为 { left, right } 扩展槽对象 */
function isExtraSlotObject(
  extra: TabBarExtraContent,
): extra is { left?: React.ReactNode; right?: React.ReactNode } {
  return (
    typeof extra === 'object' &&
    extra !== null &&
    !React.isValidElement(extra) &&
    !Array.isArray(extra) &&
    ('left' in extra || 'right' in extra)
  );
}

/** 解析 tabBarExtraContent 的左右扩展槽 */
function parseExtraContent(extra?: TabBarExtraContent): {
  left?: React.ReactNode;
  right?: React.ReactNode;
} {
  if (extra === undefined || extra === null) return {};
  if (isExtraSlotObject(extra)) {
    return extra;
  }
  return { right: extra };
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      defaultActiveKey,
      activeKey: controlledActiveKey,
      items,
      type,
      variant = 'default',
      tabPosition = 'top',
      centered = false,
      tabBarExtraContent,
      onEdit,
      hideAdd = false,
      size,
      onChange,
      destroyInactiveTabPane = false,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const idPrefix = useId();
    const locale = useLocale();
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';

    const resolvedVariant: 'default' | 'card' | 'pill' =
      type === 'card' || type === 'editable-card'
        ? 'card'
        : type === 'line'
          ? 'default'
          : variant;
    const isEditableCard = type === 'editable-card';
    const isVertical = tabPosition === 'left' || tabPosition === 'right';

    /* --- 受控/非受控 --- */
    const [internalKey, setInternalKey] = useState<string | undefined>(
      defaultActiveKey,
    );
    const isControlled = controlledActiveKey !== undefined;
    const activeKey = isControlled ? controlledActiveKey : internalKey;

    /* --- 提取 tab 信息（items 优先，其次 children） --- */
    const tabItems = useMemo<NormalizedTabItem[]>(() => {
      if (Array.isArray(items)) {
        return items.map((item) => ({
          tabKey: item.key,
          title: item.label,
          disabled: Boolean(item.disabled),
          closable: item.closable !== false,
          icon: item.icon,
          children: item.children,
        }));
      }
      const list: NormalizedTabItem[] = [];
      React.Children.forEach(children, (child) => {
        if (
          React.isValidElement<TabItemProps>(child) &&
          child.type === TabItem
        ) {
          const {
            tabKey,
            title,
            disabled,
            closable,
            children: content,
          } = child.props;
          list.push({
            tabKey,
            title,
            disabled: Boolean(disabled),
            closable: closable !== false,
            children: content,
          });
        }
      });
      return list;
    }, [items, children]);

    // 如果没有 activeKey，取第一个
    const resolvedActiveKey = activeKey ?? tabItems[0]?.tabKey ?? '';

    // 已访问过的面板：非 destroy 模式下保持挂载（hidden 隐藏），保留内部状态
    const [visitedKeys, setVisitedKeys] = useState<Set<string>>(
      () => new Set(resolvedActiveKey ? [resolvedActiveKey] : []),
    );
    useEffect(() => {
      if (!resolvedActiveKey) return;
      setVisitedKeys((prev) =>
        prev.has(resolvedActiveKey)
          ? prev
          : new Set(prev).add(resolvedActiveKey),
      );
    }, [resolvedActiveKey]);

    const handleChange = useCallback(
      (key: string) => {
        if (!isControlled) setInternalKey(key);
        onChange?.(key);
      },
      [isControlled, onChange],
    );

    /* --- 指示器定位（使用 Map 引用，规避 querySelector 拼接特殊字符崩溃） --- */
    const navListRef = useRef<HTMLDivElement | null>(null);
    const tabRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());
    const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>(
      {},
    );

    const updateIndicator = useCallback(() => {
      if (resolvedVariant !== 'default' || !navListRef.current) return;
      const activeTab = tabRefsMap.current.get(resolvedActiveKey);
      if (!activeTab) return;
      const navRect = navListRef.current.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      if (isVertical) {
        setIndicatorStyle({
          height: tabRect.height,
          transform: `translateY(${tabRect.top - navRect.top}px)`,
        });
      } else {
        setIndicatorStyle({
          width: tabRect.width,
          transform: `translateX(${tabRect.left - navRect.left}px)`,
        });
      }
    }, [resolvedVariant, resolvedActiveKey, isVertical]);

    const useIsomorphicLayoutEffect =
      typeof window !== 'undefined' ? useLayoutEffect : useEffect;

    useIsomorphicLayoutEffect(() => {
      updateIndicator();
    }, [updateIndicator, tabItems]);

    // 监听导航容器和激活按钮尺寸变化，保持指示器同步
    useEffect(() => {
      if (
        resolvedVariant !== 'default' ||
        typeof ResizeObserver === 'undefined'
      ) {
        return;
      }
      const ro = new ResizeObserver(() => {
        updateIndicator();
      });
      if (navListRef.current) {
        ro.observe(navListRef.current);
      }
      const activeTab = tabRefsMap.current.get(resolvedActiveKey);
      if (activeTab) {
        ro.observe(activeTab);
      }
      return () => ro.disconnect();
    }, [resolvedVariant, resolvedActiveKey, updateIndicator, tabItems]);

    /* --- Roving tabIndex & 键盘导航 --- */
    const focusableKey = useMemo(() => {
      const active = tabItems.find(
        (t) => t.tabKey === resolvedActiveKey && !t.disabled,
      );
      if (active) return active.tabKey;
      return tabItems.find((t) => !t.disabled)?.tabKey ?? '';
    }, [tabItems, resolvedActiveKey]);

    const handleTabKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
        const len = tabItems.length;
        if (len === 0) return;

        const findNextEnabled = (step: 1 | -1): number => {
          for (let i = 1; i <= len; i += 1) {
            const idx = (currentIdx + step * i + len) % len;
            if (!tabItems[idx].disabled) return idx;
          }
          return -1;
        };

        let targetIdx = -1;
        if (e.key === 'ArrowRight' || (isVertical && e.key === 'ArrowDown')) {
          targetIdx = findNextEnabled(1);
        } else if (
          e.key === 'ArrowLeft' ||
          (isVertical && e.key === 'ArrowUp')
        ) {
          targetIdx = findNextEnabled(-1);
        } else if (e.key === 'Home') {
          targetIdx = tabItems.findIndex((t) => !t.disabled);
        } else if (e.key === 'End') {
          for (let i = len - 1; i >= 0; i -= 1) {
            if (!tabItems[i].disabled) {
              targetIdx = i;
              break;
            }
          }
        } else {
          return;
        }

        e.preventDefault();
        if (targetIdx >= 0) {
          const targetItem = tabItems[targetIdx];
          tabRefsMap.current.get(targetItem.tabKey)?.focus();
          handleChange(targetItem.tabKey);
        }
      },
      [tabItems, isVertical, handleChange],
    );

    /* --- 查找当前激活的内容 --- */
    const activeContent = tabItems.find(
      (item) => item.tabKey === resolvedActiveKey,
    )?.children;

    /* --- 需要渲染的面板 --- */
    const panelsToRender = destroyInactiveTabPane
      ? tabItems.filter((item) => item.tabKey === resolvedActiveKey)
      : tabItems.filter((item) => visitedKeys.has(item.tabKey));

    const extraSlots = parseExtraContent(tabBarExtraContent);

    /* --- className --- */
    const wrapperCls = classNames(
      prefixCls('tabs'),
      prefixCls(`tabs-${resolvedVariant}`),
      prefixCls(`tabs-${resolvedSize}`),
      prefixCls(`tabs-pos-${tabPosition}`),
      centered && prefixCls('tabs-centered'),
      isEditableCard && prefixCls('tabs-editable'),
      className,
    );

    const ctxValue: TabsContextValue = {
      activeKey: resolvedActiveKey,
      onChange: handleChange,
      variant: resolvedVariant,
      size: resolvedSize,
    };

    const getTabId = (index: number) => `${idPrefix}-tab-${index}`;
    const getPanelId = (index: number) => `${idPrefix}-panel-${index}`;
    const keyIndexMap = new Map<string, number>();
    tabItems.forEach((item, idx) => keyIndexMap.set(item.tabKey, idx));

    const navNode = (
      <div className={prefixCls('tabs-nav')}>
        {extraSlots.left !== undefined && (
          <div className={prefixCls('tabs-extra-left')}>{extraSlots.left}</div>
        )}
        <div className={prefixCls('tabs-nav-wrap')}>
          <div
            ref={navListRef}
            className={prefixCls('tabs-nav-list')}
            role="tablist"
            aria-orientation={isVertical ? 'vertical' : 'horizontal'}
          >
            {tabItems.map((item, idx) => {
              const isActive = item.tabKey === resolvedActiveKey;
              const tabCls = classNames(
                prefixCls('tabs-tab'),
                isActive && prefixCls('tabs-tab-active'),
                item.disabled && prefixCls('tabs-tab-disabled'),
              );
              const tabId = getTabId(idx);
              const panelId = getPanelId(idx);

              return (
                <div key={item.tabKey} className={prefixCls('tabs-tab-item')}>
                  <button
                    ref={(node) => {
                      if (node) {
                        tabRefsMap.current.set(item.tabKey, node);
                      } else {
                        tabRefsMap.current.delete(item.tabKey);
                      }
                    }}
                    id={tabId}
                    type="button"
                    role="tab"
                    data-tab-key={item.tabKey}
                    className={tabCls}
                    tabIndex={
                      !item.disabled && item.tabKey === focusableKey ? 0 : -1
                    }
                    aria-selected={isActive}
                    aria-disabled={item.disabled}
                    aria-controls={panelId}
                    onClick={() => {
                      if (!item.disabled) handleChange(item.tabKey);
                    }}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {item.icon && (
                      <span className={prefixCls('tabs-tab-icon')}>
                        {item.icon}
                      </span>
                    )}
                    <span className={prefixCls('tabs-tab-label')}>
                      {item.title}
                    </span>
                  </button>
                  {isEditableCard && item.closable && !item.disabled && (
                    <button
                      type="button"
                      className={prefixCls('tabs-tab-remove')}
                      aria-label={locale.common.closeText}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit?.(item.tabKey, 'remove');
                      }}
                    >
                      <Close size={12} />
                    </button>
                  )}
                </div>
              );
            })}
            {isEditableCard && !hideAdd && (
              <button
                type="button"
                className={prefixCls('tabs-nav-add')}
                aria-label="Add tab"
                onClick={(e) => onEdit?.(e, 'add')}
              >
                <Plus size={14} />
              </button>
            )}
            {/* 指示器（仅 default variant） */}
            {resolvedVariant === 'default' && (
              <span
                className={prefixCls('tabs-indicator')}
                style={indicatorStyle}
              />
            )}
          </div>
        </div>
        {extraSlots.right !== undefined && (
          <div className={prefixCls('tabs-extra-right')}>
            {extraSlots.right}
          </div>
        )}
      </div>
    );

    const contentNode = (
      <div
        className={classNames(
          prefixCls('tabs-content'),
          activeContent == null && prefixCls('tabs-content-empty'),
        )}
      >
        {panelsToRender.map((item) => {
          const idx = keyIndexMap.get(item.tabKey) ?? 0;
          return (
            <div
              key={item.tabKey}
              id={getPanelId(idx)}
              className={prefixCls('tabs-panel')}
              role="tabpanel"
              aria-labelledby={getTabId(idx)}
              hidden={item.tabKey !== resolvedActiveKey}
            >
              {item.children}
            </div>
          );
        })}
      </div>
    );

    return (
      <TabsContext.Provider value={ctxValue}>
        <div ref={ref} className={wrapperCls} style={style} {...rest}>
          {tabPosition === 'bottom' || tabPosition === 'right' ? (
            <>
              {contentNode}
              {navNode}
            </>
          ) : (
            <>
              {navNode}
              {contentNode}
            </>
          )}
        </div>
      </TabsContext.Provider>
    );
  },
);

Tabs.displayName = 'Tabs';

// 子组件挂载
const TabsCompound = Tabs as unknown as TabsComponent;
TabsCompound.Tab = TabItem;

// 导出复合类型
export interface TabsComponent extends React.ForwardRefExoticComponent<
  TabsProps & React.RefAttributes<HTMLDivElement>
> {
  Tab: typeof TabItem;
}

export const TabsWithSub = Tabs as TabsComponent;

export { TabItem };
export default Tabs as TabsComponent;
