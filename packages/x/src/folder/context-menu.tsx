import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import type {
  FolderContextMenuDivider,
  FolderContextMenuEntry,
  FolderContextMenuOption,
} from './types';

const VIEWPORT_PADDING = 8;

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface FolderContextMenuThemeAttrs {
  theme?: string;
  mode?: string;
  palette?: string;
}

export interface FolderContextMenuProps {
  /** 打开坐标 X（视口坐标系 clientX） */
  x: number;
  /** 打开坐标 Y（视口坐标系 clientY） */
  y: number;
  /** 菜单条目列表 */
  items: FolderContextMenuEntry[];
  /** 菜单无障碍标签（通常为对应节点名称） */
  ariaLabel?: string;
  /** 从触发节点继承的双轴主题属性，保证 Portal 到 body 后暗色/色板一致 */
  themeAttrs?: FolderContextMenuThemeAttrs;
  /** 关闭回调；restoreFocus 为 true 时调用方应将焦点归还触发节点 */
  onClose: (restoreFocus?: boolean) => void;
}

function isDivider(
  entry: FolderContextMenuOption | FolderContextMenuDivider,
): entry is FolderContextMenuDivider {
  return entry.type === 'divider';
}

/** 读取触发节点最近的主题作用域属性，使 Portal 浮层与局部 XProvider 主题一致 */
export function readNearestThemeAttrs(
  el: HTMLElement | null,
): FolderContextMenuThemeAttrs {
  if (!el || typeof el.closest !== 'function') return {};
  const theme =
    el.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined;
  const mode =
    el.closest('[data-mode]')?.getAttribute('data-mode') ?? undefined;
  const palette =
    el.closest('[data-palette]')?.getAttribute('data-palette') ?? undefined;
  return { theme, mode, palette };
}

/**
 * Folder 自研轻量无障碍右键菜单浮层。
 *
 * - 使用 Portal + fixed 定位并做视口边界防溢出夹紧；
 * - 支持点击外部 / ESC / Tab / 窗口尺寸变化自动关闭；
 * - 支持键盘 ↑ / ↓ / Home / End 巡航（自动跳过禁用项与分隔线）及 Enter / Space 执行。
 */
export const FolderContextMenu: React.FC<FolderContextMenuProps> = ({
  x,
  y,
  items,
  ariaLabel,
  themeAttrs,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [position, setPosition] = useState<{ left: number; top: number }>({
    left: x,
    top: y,
  });

  const normalizedItems = useMemo(
    () =>
      items.filter(
        (entry): entry is FolderContextMenuOption | FolderContextMenuDivider =>
          entry !== null && entry !== undefined,
      ),
    [items],
  );

  // 记录全部可聚焦菜单项（非分隔线、非禁用）在 normalizedItems 中的下标
  const enabledIndices = useMemo(() => {
    const indices: number[] = [];
    normalizedItems.forEach((entry, index) => {
      if (!isDivider(entry) && !entry.disabled) {
        indices.push(index);
      }
    });
    return indices;
  }, [normalizedItems]);

  const [focusedIndex, setFocusedIndex] = useState<number>(
    () => enabledIndices[0] ?? -1,
  );

  // 菜单坐标或条目变更时：重置坐标、执行视口防溢出测量，并聚焦首个可用项
  useIsomorphicLayoutEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;

    const rect = menuEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let nextLeft = x;
    let nextTop = y;

    if (viewportWidth > 0 && rect.width > 0) {
      if (nextLeft + rect.width > viewportWidth - VIEWPORT_PADDING) {
        nextLeft = viewportWidth - rect.width - VIEWPORT_PADDING;
      }
      nextLeft = Math.max(VIEWPORT_PADDING, nextLeft);
    }

    if (viewportHeight > 0 && rect.height > 0) {
      if (nextTop + rect.height > viewportHeight - VIEWPORT_PADDING) {
        nextTop = viewportHeight - rect.height - VIEWPORT_PADDING;
      }
      nextTop = Math.max(VIEWPORT_PADDING, nextTop);
    }

    setPosition({ left: nextLeft, top: nextTop });

    const firstEnabled = enabledIndices[0];
    if (firstEnabled !== undefined) {
      setFocusedIndex(firstEnabled);
      itemRefs.current[firstEnabled]?.focus();
    } else {
      setFocusedIndex(-1);
      menuEl.focus();
    }
  }, [x, y, enabledIndices]);

  // 点击外部 / 按下 ESC / 窗口 resize 或 blur 时关闭菜单
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        onClose(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
      }
    };

    const handleViewportChange = () => {
      onClose(false);
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('blur', handleViewportChange);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('blur', handleViewportChange);
    };
  }, [onClose]);

  const moveFocus = useCallback((targetIndex: number) => {
    setFocusedIndex(targetIndex);
    itemRefs.current[targetIndex]?.focus();
  }, []);

  const activateOption = useCallback(
    (
      option: FolderContextMenuOption,
      domEvent:
        React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
    ) => {
      if (option.disabled) return;
      const key = String(option.key);
      option.onClick?.({
        key,
        keyPath: [key],
        domEvent,
      });
      onClose(true);
    },
    [onClose],
  );

  const handleMenuKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
        return;
      }

      if (event.key === 'Tab') {
        onClose(false);
        return;
      }

      if (enabledIndices.length === 0) return;

      const currentPos = enabledIndices.indexOf(focusedIndex);

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextPos =
          currentPos === -1 ? 0 : (currentPos + 1) % enabledIndices.length;
        moveFocus(enabledIndices[nextPos]);
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prevPos =
          currentPos === -1
            ? enabledIndices.length - 1
            : (currentPos - 1 + enabledIndices.length) % enabledIndices.length;
        moveFocus(enabledIndices[prevPos]);
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        moveFocus(enabledIndices[0]);
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        moveFocus(enabledIndices[enabledIndices.length - 1]);
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        const currentEntry = normalizedItems[focusedIndex];
        if (
          currentEntry &&
          !isDivider(currentEntry) &&
          !currentEntry.disabled
        ) {
          event.preventDefault();
          activateOption(currentEntry, event);
        }
      }
    },
    [
      activateOption,
      enabledIndices,
      focusedIndex,
      moveFocus,
      normalizedItems,
      onClose,
    ],
  );

  if (typeof document === 'undefined' || normalizedItems.length === 0) {
    return null;
  }

  const menuNode = (
    <div
      ref={menuRef}
      role="menu"
      aria-label={ariaLabel ? `${ariaLabel} 右键菜单` : '文件树右键菜单'}
      tabIndex={-1}
      className={prefixCls('x-folder-menu')}
      style={{ left: position.left, top: position.top }}
      data-theme={themeAttrs?.theme}
      data-mode={themeAttrs?.mode}
      data-palette={themeAttrs?.palette}
      onKeyDown={handleMenuKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {normalizedItems.map((entry, index) => {
        if (isDivider(entry)) {
          return (
            <div
              key={entry.key ?? `divider-${index}`}
              role="separator"
              className={classNames(
                prefixCls('x-folder-menu-divider'),
                entry.dashed && prefixCls('x-folder-menu-divider--dashed'),
              )}
            />
          );
        }

        const isFocused = index === focusedIndex;

        return (
          <button
            key={entry.key}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            type="button"
            role="menuitem"
            title={entry.title}
            disabled={entry.disabled}
            aria-disabled={entry.disabled || undefined}
            tabIndex={entry.disabled ? -1 : isFocused ? 0 : -1}
            className={classNames(
              prefixCls('x-folder-menu-item'),
              entry.danger && prefixCls('x-folder-menu-item--danger'),
              entry.disabled && prefixCls('x-folder-menu-item--disabled'),
            )}
            onFocus={() => {
              if (!entry.disabled) setFocusedIndex(index);
            }}
            onClick={(event) => {
              event.stopPropagation();
              activateOption(entry, event);
            }}
          >
            {entry.icon ? (
              <span
                className={prefixCls('x-folder-menu-icon')}
                aria-hidden="true"
              >
                {entry.icon}
              </span>
            ) : null}
            <span className={prefixCls('x-folder-menu-label')}>
              {entry.label}
            </span>
          </button>
        );
      })}
    </div>
  );

  return createPortal(menuNode, document.body);
};

FolderContextMenu.displayName = 'FolderContextMenu';
