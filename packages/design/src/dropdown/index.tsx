import React, {
  forwardRef,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import { usePopupContainer } from '../config-provider';
import { useLocale } from '../locale';
import './index.less';

/** 下拉菜单项配置 */
export interface DropdownMenuItem {
  /** 菜单项唯一标识 */
  key: string;
  /** 菜单项类型（divider 表示分隔线） */
  type?: 'item' | 'divider';
  /** 菜单项显示内容 */
  label?: React.ReactNode;
  /** 菜单项前缀图标 */
  icon?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否为危险操作样式 */
  danger?: boolean;
  /** 多级子菜单 */
  children?: DropdownMenuItem[];
}

/** 弹层挂载容器配置 */
export type DropdownPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

export interface DropdownProps {
  /** 菜单项列表 */
  menu: DropdownMenuItem[];
  /** 触发方式
   *  @default 'hover'
   */
  trigger?: 'hover' | 'click' | 'contextMenu';
  /** 弹出方位（12 方位，自动防裁切翻转）
   *  @default 'bottom'
   */
  placement?: AnchoredPlacement;
  /** 受控展开状态 */
  open?: boolean;
  /** 非受控初始展开状态
   *  @default false
   */
  defaultOpen?: boolean;
  /** 展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 是否显示箭头
   *  @default false
   */
  arrow?: boolean;
  /** 是否禁用下拉菜单
   *  @default false
   */
  disabled?: boolean;
  /** 浮层挂载容器，传 false 时原地渲染 */
  getPopupContainer?: DropdownPopupContainer;
  /** 菜单项点击回调 */
  onMenuClick?: (key: string) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 触发元素（仅接受单个 ReactElement） */
  children: React.ReactElement;
}

const HOVER_CLOSE_DELAY = 120;
const LEAVE_ANIMATION_DURATION = 150;

export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(
  (
    {
      menu,
      trigger = 'hover',
      placement = 'bottom',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      arrow = false,
      disabled = false,
      getPopupContainer,
      onMenuClick,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const contextPopupContainer = usePopupContainer();

    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const currentOpen = isControlled ? controlledOpen : internalOpen;

    const [mounted, setMounted] = useState(currentOpen);
    const [animating, setAnimating] = useState(currentOpen);
    const [activeIndex, setActiveIndex] = useState<number>(-1);
    const [openSubKeys, setOpenSubKeys] = useState<Set<string>>(
      () => new Set(),
    );
    const [contextPos, setContextPos] = useState<{
      top: number;
      left: number;
    } | null>(null);

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    const clearAllTimers = useCallback(() => {
      if (hoverTimerRef.current !== null) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (unmountTimerRef.current !== null) {
        clearTimeout(unmountTimerRef.current);
        unmountTimerRef.current = null;
      }
    }, []);

    // 卸载时清理所有定时器，避免泄漏
    useEffect(() => clearAllTimers, [clearAllTimers]);

    // 响应 currentOpen 变化驱动挂载与退场动画
    useEffect(() => {
      if (currentOpen) {
        if (unmountTimerRef.current !== null) {
          clearTimeout(unmountTimerRef.current);
          unmountTimerRef.current = null;
        }
        setMounted(true);
        setAnimating(true);
      } else {
        setAnimating(false);
        setActiveIndex(-1);
        setOpenSubKeys(new Set());
        unmountTimerRef.current = setTimeout(() => {
          unmountTimerRef.current = null;
          setMounted(false);
        }, LEAVE_ANIMATION_DURATION);
      }
    }, [currentOpen]);

    const setOpenState = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && disabled) return;
        if (!isControlled) {
          setInternalOpen(nextOpen);
        }
        onOpenChangeRef.current?.(nextOpen);
      },
      [disabled, isControlled],
    );

    const show = useCallback(() => {
      if (disabled) return;
      clearAllTimers();
      setOpenState(true);
    }, [disabled, clearAllTimers, setOpenState]);

    const hide = useCallback(
      (immediate = false) => {
        if (hoverTimerRef.current !== null) {
          clearTimeout(hoverTimerRef.current);
          hoverTimerRef.current = null;
        }
        if (immediate || trigger !== 'hover') {
          setOpenState(false);
          return;
        }
        hoverTimerRef.current = setTimeout(() => {
          hoverTimerRef.current = null;
          setOpenState(false);
        }, HOVER_CLOSE_DELAY);
      },
      [setOpenState, trigger],
    );

    const toggle = useCallback(() => {
      if (disabled) return;
      if (currentOpen) {
        hide(true);
      } else {
        show();
      }
    }, [disabled, currentOpen, show, hide]);

    // ESC 栈关闭
    useOverlayEffects(currentOpen, true, false, () => {
      hide(true);
    });

    // 点击外部关闭（同时校验 triggerRef 与 popupRef）
    useEffect(() => {
      if (!currentOpen) return undefined;
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          hide(true);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [currentOpen, hide]);

    // 锚点自动定位与翻转
    const { style: anchoredStyle, actualPlacement } = useAnchoredOverlay({
      open: mounted && menu.length > 0 && trigger !== 'contextMenu',
      triggerRef,
      popupRef,
      placement,
      gap: arrow ? 10 : 6,
    });

    // 顶层可交互菜单项索引（用于键盘上下导航）
    const navigableIndices = useMemo(() => {
      const list: number[] = [];
      menu.forEach((item, idx) => {
        if (item.type !== 'divider' && !item.disabled) {
          list.push(idx);
        }
      });
      return list;
    }, [menu]);

    const handleMenuClick = useCallback(
      (item: DropdownMenuItem) => {
        if (item.disabled || item.type === 'divider') return;
        if (item.children && item.children.length > 0) {
          setOpenSubKeys((prev) => {
            const next = new Set(prev);
            if (next.has(item.key)) {
              next.delete(item.key);
            } else {
              next.add(item.key);
            }
            return next;
          });
          return;
        }
        onMenuClick?.(item.key);
        hide(true);
      },
      [onMenuClick, hide],
    );

    // 键盘方向键 / Enter / Escape 导航
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (disabled) return;
        if (!currentOpen) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            show();
            if (navigableIndices.length > 0) {
              setActiveIndex(
                e.key === 'ArrowDown'
                  ? navigableIndices[0]
                  : navigableIndices[navigableIndices.length - 1],
              );
            }
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          hide(true);
          return;
        }
        if (navigableIndices.length === 0) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const curPos = navigableIndices.indexOf(activeIndex);
          const nextPos =
            curPos === -1 || curPos === navigableIndices.length - 1
              ? 0
              : curPos + 1;
          setActiveIndex(navigableIndices[nextPos]);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const curPos = navigableIndices.indexOf(activeIndex);
          const nextPos =
            curPos <= 0 ? navigableIndices.length - 1 : curPos - 1;
          setActiveIndex(navigableIndices[nextPos]);
        } else if (e.key === 'Enter' || e.key === ' ') {
          if (activeIndex >= 0 && menu[activeIndex]) {
            e.preventDefault();
            handleMenuClick(menu[activeIndex]);
          }
        }
      },
      [
        disabled,
        currentOpen,
        navigableIndices,
        activeIndex,
        menu,
        show,
        hide,
        handleMenuClick,
      ],
    );

    // 合并外部 ref 与内部 triggerRef
    const setMergedRef = useCallback(
      (node: HTMLDivElement | null) => {
        triggerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref],
    );

    // 构建子元素的 props
    const childProps: Record<string, unknown> = {
      'aria-haspopup': 'menu',
      'aria-expanded': currentOpen,
      onKeyDown: (e: React.KeyboardEvent) => {
        handleKeyDown(e);
        (
          (children.props as Record<string, unknown>).onKeyDown as
            ((ev: React.KeyboardEvent) => void) | undefined
        )?.(e);
      },
    };
    const childOwnProps = children.props as Record<string, unknown>;

    if (trigger === 'hover') {
      childProps.onMouseEnter = (e: React.MouseEvent) => {
        show();
        (
          childOwnProps.onMouseEnter as
            ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
      childProps.onMouseLeave = (e: React.MouseEvent) => {
        hide();
        (
          childOwnProps.onMouseLeave as
            ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    } else if (trigger === 'click') {
      childProps.onClick = (e: React.MouseEvent) => {
        toggle();
        (
          childOwnProps.onClick as ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    } else if (trigger === 'contextMenu') {
      childProps.onContextMenu = (e: React.MouseEvent) => {
        if (!disabled) {
          e.preventDefault();
          setContextPos({ top: e.clientY, left: e.clientX });
          show();
        }
        (
          childOwnProps.onContextMenu as
            ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    }

    const resolvePopupContainer = (): OverlayContainer | undefined => {
      if (getPopupContainer === false) return false;
      if (typeof getPopupContainer === 'function') {
        return () => getPopupContainer(triggerRef.current ?? undefined);
      }
      if (getPopupContainer !== undefined) {
        return getPopupContainer;
      }
      if (contextPopupContainer) {
        return () => contextPopupContainer(triggerRef.current ?? undefined);
      }
      return undefined;
    };

    const renderMenuItems = (
      items: DropdownMenuItem[],
      isRoot: boolean,
    ): React.ReactNode =>
      items.map((item, idx) => {
        if (item.type === 'divider') {
          return (
            <div
              key={item.key}
              className={prefixCls('dropdown-menu-divider')}
              role="separator"
            />
          );
        }

        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isSubOpen = hasChildren && openSubKeys.has(item.key);
        const isActive = isRoot && activeIndex === idx;

        const itemCls = classNames(
          prefixCls('dropdown-menu-item'),
          item.disabled && prefixCls('dropdown-menu-item-disabled'),
          item.danger && prefixCls('dropdown-menu-item-danger'),
          isActive && prefixCls('dropdown-menu-item-active'),
          hasChildren && prefixCls('dropdown-menu-submenu'),
        );

        return (
          <div
            key={item.key}
            className={itemCls}
            role="menuitem"
            aria-disabled={item.disabled}
            aria-haspopup={hasChildren ? 'menu' : undefined}
            aria-expanded={hasChildren ? isSubOpen : undefined}
            tabIndex={item.disabled ? -1 : 0}
            onMouseEnter={() => {
              if (isRoot && !item.disabled) {
                setActiveIndex(idx);
              }
              if (hasChildren && !item.disabled) {
                setOpenSubKeys((prev) => {
                  const next = new Set(prev);
                  next.add(item.key);
                  return next;
                });
              }
            }}
            onMouseLeave={() => {
              if (hasChildren) {
                setOpenSubKeys((prev) => {
                  const next = new Set(prev);
                  next.delete(item.key);
                  return next;
                });
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleMenuClick(item);
            }}
          >
            {item.icon && (
              <span className={prefixCls('dropdown-menu-item-icon')}>
                {item.icon}
              </span>
            )}
            <span className={prefixCls('dropdown-menu-item-label')}>
              {item.label}
            </span>
            {hasChildren && (
              <span
                className={prefixCls('dropdown-menu-submenu-arrow')}
                aria-hidden="true"
              >
                ›
              </span>
            )}
            {hasChildren && isSubOpen && item.children && (
              <div className={prefixCls('dropdown-submenu-popup')} role="menu">
                {renderMenuItems(item.children, false)}
              </div>
            )}
          </div>
        );
      });

    const wrapperCls = classNames(prefixCls('dropdown'), className);
    const popupPlacement =
      trigger === 'contextMenu' ? 'bottomLeft' : actualPlacement;
    const menuCls = classNames(
      prefixCls('dropdown-menu'),
      prefixCls(`dropdown-menu-${popupPlacement}`),
      animating && prefixCls('dropdown-menu-visible'),
    );

    const popupStyle: React.CSSProperties =
      trigger === 'contextMenu' && contextPos
        ? { position: 'fixed', top: contextPos.top, left: contextPos.left }
        : anchoredStyle;

    const popupNode =
      mounted && menu.length > 0 ? (
        <div
          ref={popupRef}
          className={menuCls}
          style={popupStyle}
          role="menu"
          aria-label={locale.dropdown.menuAriaLabel}
          data-placement={popupPlacement}
          onKeyDown={handleKeyDown}
          onMouseEnter={trigger === 'hover' ? show : undefined}
          onMouseLeave={trigger === 'hover' ? () => hide() : undefined}
        >
          {arrow && trigger !== 'contextMenu' && (
            <div className={prefixCls('dropdown-arrow')} aria-hidden="true" />
          )}
          {renderMenuItems(menu, true)}
        </div>
      ) : null;

    return (
      <div ref={setMergedRef} className={wrapperCls} style={style}>
        {React.cloneElement(children, childProps)}
        {popupNode && renderOverlayPortal(popupNode, resolvePopupContainer())}
      </div>
    );
  },
);

Dropdown.displayName = 'Dropdown';
