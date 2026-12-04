import React, {
  forwardRef,
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronDown, DoubleLeft, DoubleRight } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import './index.less';

/* ===== 数据驱动配置类型 ===== */
export interface MenuItemConfig {
  /** 唯一标识 */
  key: string;
  /** 菜单项类型 */
  type?: 'item' | 'submenu' | 'group' | 'divider';
  /** 显示标题或文案 */
  label?: React.ReactNode;
  /** 图标 */
  icon?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否危险操作 */
  danger?: boolean;
  /** 子菜单项列表 */
  children?: MenuItemConfig[];
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/* ===== 递归检测子树是否包含选中项 ===== */
function hasSelectedDescendant(
  children: React.ReactNode,
  selectedKey: string | undefined,
): boolean {
  if (!selectedKey) return false;
  let found = false;
  React.Children.forEach(children, (child) => {
    if (found || !React.isValidElement(child)) return;
    const props = child.props as {
      itemKey?: string;
      children?: React.ReactNode;
    };
    if (props.itemKey === selectedKey) {
      found = true;
      return;
    }
    if (props.children && hasSelectedDescendant(props.children, selectedKey)) {
      found = true;
    }
  });
  return found;
}

/* ===== Context ===== */
interface MenuContextValue {
  selectedKey: string | undefined;
  onSelect: (key: string) => void;
  /** 菜单项点击回调（含完整路径） */
  onClick?: (info: {
    key: string;
    keyPath: string[];
    domEvent: React.MouseEvent<HTMLDivElement>;
  }) => void;
  mode: 'vertical' | 'horizontal' | 'inline';
  /** 当前展开的子菜单 key 列表 */
  openKeys: string[];
  /** 切换子菜单展开状态 */
  toggleOpen: (subKey: string, nextOpen: boolean) => void;
  /** 从根到当前层级的 SubMenu key 路径（不含自身，用于构造 keyPath） */
  parentKeys: string[];
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenuContext() {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error('Menu 子组件必须在 Menu 内部使用');
  return ctx;
}

/* ===== Menu.Item ===== */
export interface MenuItemProps {
  /** 唯一标识（避免与 React key 冲突，使用 itemKey） */
  itemKey: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否危险操作（红色强调） */
  danger?: boolean;
  /** 图标 */
  icon?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(
  (
    {
      itemKey,
      disabled = false,
      danger = false,
      icon,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const { selectedKey, onSelect, onClick, parentKeys } = useMenuContext();
    const isSelected = selectedKey === itemKey;

    const itemCls = classNames(
      prefixCls('menu-item'),
      isSelected && prefixCls('menu-item-selected'),
      disabled && prefixCls('menu-item-disabled'),
      danger && prefixCls('menu-item-danger'),
      className,
    );

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return;
      onSelect(itemKey);
      onClick?.({
        key: itemKey,
        keyPath: [itemKey, ...parentKeys],
        domEvent: e,
      });
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick(e as unknown as React.MouseEvent<HTMLDivElement>);
      }
    };

    return (
      <div
        ref={ref}
        className={itemCls}
        style={style}
        role="menuitem"
        aria-current={isSelected ? 'true' : undefined}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {icon && <span className={prefixCls('menu-item-icon')}>{icon}</span>}
        <span className={prefixCls('menu-item-text')}>{children}</span>
      </div>
    );
  },
);

MenuItem.displayName = 'Menu.Item';

/* ===== Menu.SubMenu ===== */
export interface SubMenuProps {
  /** 唯一标识 */
  subKey: string;
  /** 标题 */
  title?: React.ReactNode;
  /** 图标 */
  icon?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const SubMenu = forwardRef<HTMLDivElement, SubMenuProps>(
  ({ subKey, title, icon, className, style, children }, ref) => {
    const ctx = useMenuContext();
    const { selectedKey, openKeys, toggleOpen, parentKeys, mode } = ctx;
    const open = openKeys.includes(subKey);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const panelId = subKey
      ? prefixCls(`menu-submenu-panel-${subKey}`)
      : undefined;

    // 递归检测任意深度后代是否包含当前选中项，支持多层嵌套高亮冒泡
    const hasSelectedChild = hasSelectedDescendant(children, selectedKey);

    // 仅 horizontal（popup 弹出模式）才监听外部点击收起；inline / vertical 保持展开状态
    useEffect(() => {
      if (!open || mode !== 'horizontal') return undefined;
      const handleClickOutside = (e: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(e.target as Node)
        ) {
          toggleOpen(subKey, false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }, [open, mode, subKey, toggleOpen]);

    const subCls = classNames(
      prefixCls('menu-submenu'),
      open && prefixCls('menu-submenu-open'),
      className,
    );

    const titleCls = classNames(
      prefixCls('menu-submenu-title'),
      hasSelectedChild && prefixCls('menu-submenu-title-selected'),
    );

    const handleToggle = () => {
      toggleOpen(subKey, !open);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggle();
      }
    };

    return (
      <div
        ref={(node) => {
          containerRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        className={subCls}
        style={style}
        role="menu"
        data-sub-key={subKey}
      >
        <div
          className={titleCls}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          role="menuitem"
          tabIndex={0}
          aria-expanded={open}
          aria-controls={open && panelId ? panelId : undefined}
        >
          {icon && <span className={prefixCls('menu-item-icon')}>{icon}</span>}
          <span className={prefixCls('menu-item-text')}>{title}</span>
          <span
            className={classNames(
              prefixCls('menu-submenu-arrow'),
              open && prefixCls('menu-submenu-arrow-open'),
            )}
          >
            <ChevronDown size={12} />
          </span>
        </div>
        <div
          id={panelId}
          className={classNames(
            prefixCls('menu-submenu-content'),
            open && prefixCls('menu-submenu-content-open'),
          )}
        >
          <MenuContext.Provider
            value={{ ...ctx, parentKeys: [...parentKeys, subKey] }}
          >
            <div className={prefixCls('menu-submenu-inner')}>{children}</div>
          </MenuContext.Provider>
        </div>
      </div>
    );
  },
);

SubMenu.displayName = 'Menu.SubMenu';

/* ===== Menu.Group ===== */
export interface MenuGroupProps {
  /** 分组标题 */
  title?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const MenuGroup: React.FC<MenuGroupProps> = ({
  title,
  className,
  style,
  children,
}) => {
  const groupCls = classNames(prefixCls('menu-group'), className);

  return (
    <div className={groupCls} style={style} role="group">
      {title && (
        <div className={prefixCls('menu-group-title')} role="presentation">
          {title}
        </div>
      )}
      {children}
    </div>
  );
};

MenuGroup.displayName = 'Menu.Group';

/* ===== Menu.Divider ===== */
export interface MenuDividerProps {
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const MenuDivider = forwardRef<HTMLDivElement, MenuDividerProps>(
  ({ className, style }, ref) => (
    <div
      ref={ref}
      className={classNames(prefixCls('menu-divider'), className)}
      style={style}
      role="separator"
    />
  ),
);

MenuDivider.displayName = 'Menu.Divider';

/* ===== 数据驱动 items 渲染 ===== */
function renderMenuConfigItems(items: MenuItemConfig[]): React.ReactNode {
  return items.map((item) => {
    if (item.type === 'divider') {
      return (
        <MenuDivider
          key={item.key}
          className={item.className}
          style={item.style}
        />
      );
    }
    if (item.type === 'group') {
      return (
        <MenuGroup
          key={item.key}
          title={item.label}
          className={item.className}
          style={item.style}
        >
          {item.children ? renderMenuConfigItems(item.children) : null}
        </MenuGroup>
      );
    }
    if (
      item.type === 'submenu' ||
      (item.children && item.children.length > 0)
    ) {
      return (
        <SubMenu
          key={item.key}
          subKey={item.key}
          title={item.label}
          icon={item.icon}
          className={item.className}
          style={item.style}
        >
          {item.children ? renderMenuConfigItems(item.children) : null}
        </SubMenu>
      );
    }
    return (
      <MenuItem
        key={item.key}
        itemKey={item.key}
        icon={item.icon}
        disabled={item.disabled}
        danger={item.danger}
        className={item.className}
        style={item.style}
      >
        {item.label}
      </MenuItem>
    );
  });
}

/* ===== Menu（主组件） ===== */
export interface MenuProps {
  /** 模式
   *  @default 'vertical'
   */
  mode?: 'vertical' | 'horizontal' | 'inline';
  /** 数据驱动菜单项配置 */
  items?: MenuItemConfig[];
  /** 受控选中项 */
  selectedKey?: string;
  /** 默认选中项 */
  defaultSelectedKey?: string;
  /** 受控展开的子菜单 key 列表 */
  openKeys?: string[];
  /** 默认展开的子菜单 key 列表 */
  defaultOpenKeys?: string[];
  /** 子菜单展开变化回调（参数为展开后的完整 key 列表） */
  onOpenChange?: (openKeys: string[]) => void;
  /** 选中回调 */
  onSelect?: (key: string) => void;
  /** 菜单项点击回调（含完整路径 keyPath，叶子在前） */
  onClick?: (info: {
    key: string;
    keyPath: string[];
    domEvent: React.MouseEvent<HTMLDivElement>;
  }) => void;
  /** 是否显示内置折叠开关（非 horizontal 模式下） */
  collapsible?: boolean;
  /** 受控折叠状态（inline / vertical 模式下生效） */
  inlineCollapsed?: boolean;
  /** 折叠状态变化回调 */
  onCollapse?: (collapsed: boolean) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const MenuBase = forwardRef<HTMLDivElement, MenuProps>(
  (
    {
      mode = 'vertical',
      items,
      selectedKey: controlledKey,
      defaultSelectedKey,
      openKeys: controlledOpenKeys,
      defaultOpenKeys = [],
      onOpenChange,
      onSelect,
      onClick,
      collapsible = false,
      inlineCollapsed,
      onCollapse,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [internalKey, setInternalKey] = useState<string | undefined>(
      defaultSelectedKey,
    );
    const [internalOpenKeys, setInternalOpenKeys] =
      useState<string[]>(defaultOpenKeys);
    const [internalCollapsed, setInternalCollapsed] = useState(false);

    const isControlled = controlledKey !== undefined;
    const activeKey = isControlled ? controlledKey : internalKey;

    const isCollapseControlled = inlineCollapsed !== undefined;
    const collapsed = isCollapseControlled
      ? inlineCollapsed
      : internalCollapsed;

    const handleSelect = useCallback(
      (key: string) => {
        if (!isControlled) setInternalKey(key);
        onSelect?.(key);
      },
      [isControlled, onSelect],
    );

    const openKeys = controlledOpenKeys ?? internalOpenKeys;
    const handleToggleOpen = useCallback(
      (subKey: string, nextOpen: boolean) => {
        const next = nextOpen
          ? [...new Set([...openKeys, subKey])]
          : openKeys.filter((k) => k !== subKey);
        if (controlledOpenKeys === undefined) setInternalOpenKeys(next);
        onOpenChange?.(next);
      },
      [controlledOpenKeys, openKeys, onOpenChange],
    );

    const handleToggleCollapse = useCallback(() => {
      const next = !collapsed;
      if (!isCollapseControlled) {
        setInternalCollapsed(next);
      }
      onCollapse?.(next);
    }, [collapsed, isCollapseControlled, onCollapse]);

    // 键盘方向键导航（vertical/inline 使用上下键，horizontal 使用左右键）
    const handleMenuKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        const nextKey = mode === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
        const prevKey = mode === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
        if (
          e.key !== nextKey &&
          e.key !== prevKey &&
          e.key !== 'Home' &&
          e.key !== 'End'
        ) {
          return;
        }
        const root = rootRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            '[role="menuitem"]:not([aria-disabled="true"])',
          ),
        );
        if (focusables.length === 0) return;

        const currentIndex = focusables.indexOf(
          document.activeElement as HTMLElement,
        );
        let nextIndex = 0;
        if (e.key === 'Home') {
          nextIndex = 0;
        } else if (e.key === 'End') {
          nextIndex = focusables.length - 1;
        } else if (e.key === nextKey) {
          nextIndex =
            currentIndex === -1 || currentIndex === focusables.length - 1
              ? 0
              : currentIndex + 1;
        } else if (e.key === prevKey) {
          nextIndex =
            currentIndex <= 0 ? focusables.length - 1 : currentIndex - 1;
        }
        e.preventDefault();
        focusables[nextIndex]?.focus();
      },
      [mode],
    );

    const ctxValue: MenuContextValue = {
      selectedKey: activeKey,
      onSelect: handleSelect,
      onClick,
      mode,
      openKeys,
      toggleOpen: handleToggleOpen,
      parentKeys: [],
    };

    const canCollapse = collapsible && mode !== 'horizontal';
    const isCollapsedStyle =
      mode !== 'horizontal' &&
      (canCollapse || isCollapseControlled) &&
      collapsed;

    const menuCls = classNames(
      prefixCls('menu'),
      prefixCls(`menu-${mode}`),
      isCollapsedStyle && prefixCls('menu-collapsed'),
      className,
    );

    return (
      <MenuContext.Provider value={ctxValue}>
        <div
          ref={(node) => {
            rootRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          className={menuCls}
          style={style}
          role="menu"
          aria-orientation={mode === 'horizontal' ? 'horizontal' : 'vertical'}
          onKeyDown={handleMenuKeyDown}
        >
          {canCollapse && (
            <button
              type="button"
              className={prefixCls('menu-collapse-trigger')}
              aria-label={
                collapsed
                  ? locale.menu.expandAriaLabel
                  : locale.menu.collapseAriaLabel
              }
              aria-expanded={!collapsed}
              onClick={handleToggleCollapse}
            >
              {collapsed ? <DoubleRight size={14} /> : <DoubleLeft size={14} />}
            </button>
          )}
          {items ? renderMenuConfigItems(items) : children}
        </div>
      </MenuContext.Provider>
    );
  },
);

MenuBase.displayName = 'Menu';

/* ===== 复合组件导出 ===== */
interface MenuComponent extends React.ForwardRefExoticComponent<
  MenuProps & React.RefAttributes<HTMLDivElement>
> {
  Item: typeof MenuItem;
  SubMenu: typeof SubMenu;
  Group: typeof MenuGroup;
  Divider: typeof MenuDivider;
}

const Menu = MenuBase as unknown as MenuComponent;
Menu.Item = MenuItem;
Menu.SubMenu = SubMenu;
Menu.Group = MenuGroup;
Menu.Divider = MenuDivider;

export { Menu };
