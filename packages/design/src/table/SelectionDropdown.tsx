import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { prefixCls } from '@aura-react-comp/shared';
import { ChevronDown } from '@aura-react-comp/icons';
import { renderOverlayPortal } from '../_utils/overlay';
import {
  SELECTION_ALL,
  SELECTION_INVERT,
  SELECTION_NONE,
  type TableBuiltInSelection,
  type TableSelectionItem,
} from './types';
import { computeTablePopupPosition } from './utils';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface SelectionDropdownProps {
  selections: boolean | (TableBuiltInSelection | TableSelectionItem)[];
  changeableRowKeys: React.Key[];
  onSelectAllData: () => void;
  onInvertCurrentPage: () => void;
  onClearAll: () => void;
  labels: {
    selectionAll: string;
    selectInvert: string;
    selectNone: string;
    ariaLabel: string;
  };
}

/** 选择列表头快捷下拉菜单（支持内置全选/反选/清空及自定义选项） */
export const SelectionDropdown: React.FC<SelectionDropdownProps> = ({
  selections,
  changeableRowKeys,
  onSelectAllData,
  onInvertCurrentPage,
  onClearAll,
  labels,
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({
    top: -9999,
    left: -9999,
  });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  const updateMenuPosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!triggerEl || !menuEl) return;
    const triggerRect = triggerEl.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();
    setMenuPos(
      computeTablePopupPosition(
        triggerRect,
        { width: menuRect.width || 140, height: menuRect.height || 120 },
        { width: window.innerWidth, height: window.innerHeight },
        'left',
      ),
    );
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!open) return undefined;
    updateMenuPosition();
    const handleReposition = () => updateMenuPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const rawItems: (TableBuiltInSelection | TableSelectionItem)[] =
    selections === true
      ? [SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE]
      : Array.isArray(selections)
        ? selections
        : [];

  const resolvedItems = rawItems
    .map((item) => {
      if (item === SELECTION_ALL) {
        return {
          key: SELECTION_ALL,
          text: labels.selectionAll,
          action: onSelectAllData,
        };
      }
      if (item === SELECTION_INVERT) {
        return {
          key: SELECTION_INVERT,
          text: labels.selectInvert,
          action: onInvertCurrentPage,
        };
      }
      if (item === SELECTION_NONE) {
        return {
          key: SELECTION_NONE,
          text: labels.selectNone,
          action: onClearAll,
        };
      }
      return {
        key: item.key,
        text: item.text,
        action: () => item.onSelect?.(changeableRowKeys),
      };
    })
    .filter(Boolean);

  const handleToggle = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setOpen((prev) => !prev);
  }, []);

  if (resolvedItems.length === 0) return null;

  const menuNode = open ? (
    <div
      ref={menuRef}
      id={menuId}
      role="menu"
      aria-label={labels.ariaLabel}
      className={prefixCls('table-selection-menu')}
      style={{ top: menuPos.top, left: menuPos.left }}
    >
      {resolvedItems.map((entry) => (
        <button
          key={entry.key}
          type="button"
          role="menuitem"
          className={prefixCls('table-selection-menu-item')}
          onClick={() => {
            entry.action();
            setOpen(false);
          }}
        >
          {entry.text}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div ref={rootRef} className={prefixCls('table-selection-extra')}>
      <button
        ref={triggerRef}
        type="button"
        className={prefixCls('table-selection-extra-trigger')}
        aria-label={labels.ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={handleToggle}
      >
        <ChevronDown size={12} />
      </button>

      {menuNode && renderOverlayPortal(menuNode)}
    </div>
  );
};

SelectionDropdown.displayName = 'TableSelectionDropdown';
