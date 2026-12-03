import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Filter } from '@aura-react-comp/icons';
import { renderOverlayPortal } from '../_utils/overlay';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { Input } from '../input';
import { Radio } from '../radio';
import type {
  TableColumnFilterItem,
  TableFilterDropdownProps,
  TableFilterValue,
} from './types';
import {
  collectFilterItemValues,
  computeTablePopupPosition,
  filterColumnFilterItems,
} from './utils';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface FilterDropdownInternalProps {
  columnTitle: React.ReactNode;
  filters?: TableColumnFilterItem[];
  filterMode?: 'menu' | 'tree';
  filterSearch?:
    boolean | ((input: string, item: TableColumnFilterItem) => boolean);
  filterResetToDefaultFilteredValue?: boolean;
  defaultFilteredValue?: TableFilterValue[] | null;
  filterMultiple?: boolean;
  filterDropdown?:
    React.ReactNode | ((props: TableFilterDropdownProps) => React.ReactNode);
  filterIcon?: React.ReactNode | ((filtered: boolean) => React.ReactNode);
  filteredKeys: TableFilterValue[];
  onConfirm: (keys: TableFilterValue[] | null) => void;
  onOpenChange?: (open: boolean) => void;
  confirmText: string;
  resetText: string;
  emptyText: string;
  searchPlaceholder: string;
  filterAriaLabel: string;
}

/** 列头筛选弹出浮层（支持多选、单选、搜索过滤、树形筛选、重置默认与自定义浮层） */
export const FilterDropdown: React.FC<FilterDropdownInternalProps> = ({
  columnTitle,
  filters = [],
  filterMode = 'menu',
  filterSearch = false,
  filterResetToDefaultFilteredValue = false,
  defaultFilteredValue,
  filterMultiple = true,
  filterDropdown,
  filterIcon,
  filteredKeys,
  onConfirm,
  onOpenChange,
  confirmText,
  resetText,
  emptyText,
  searchPlaceholder,
  filterAriaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [draftKeys, setDraftKeys] = useState<TableFilterValue[]>(filteredKeys);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [popupPos, setPopupPos] = useState<{ top: number; left: number }>({
    top: -9999,
    left: -9999,
  });
  const draftKeysRef = useRef<TableFilterValue[]>(filteredKeys);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const dialogId = useId();
  const radioName = useId();

  const updatePopupPosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const triggerEl = triggerRef.current;
    const popupEl = popupRef.current;
    if (!triggerEl || !popupEl) return;
    const triggerRect = triggerEl.getBoundingClientRect();
    const popupRect = popupEl.getBoundingClientRect();
    const next = computeTablePopupPosition(
      triggerRect,
      {
        width: popupRect.width || 200,
        height: popupRect.height || 180,
      },
      { width: window.innerWidth, height: window.innerHeight },
      'left',
    );
    setPopupPos(next);
  }, []);

  const updateDraftKeys = useCallback((next: TableFilterValue[]) => {
    draftKeysRef.current = next;
    setDraftKeys(next);
  }, []);

  const isFiltered = filteredKeys.length > 0;

  const setOpenState = useCallback(
    (next: boolean) => {
      setOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  // 打开浮层时将草稿同步为当前已提交的筛选值，并清空临时搜索关键字
  const handleToggle = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!open) {
        updateDraftKeys(filteredKeys);
        setSearchKeyword('');
      }
      setOpenState(!open);
    },
    [open, filteredKeys, setOpenState, updateDraftKeys],
  );

  // 打开后立即测算并跟随窗口缩放或表格滚动实时更新浮层坐标（避免被容器 overflow 裁切）
  useIsomorphicLayoutEffect(() => {
    if (!open) return undefined;
    updatePopupPosition();
    const handleReposition = () => updatePopupPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePopupPosition]);

  // 点击外部或按 Escape 时关闭浮层（同时识别 Portal 内部点击）
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current?.contains(target) ||
        popupRef.current?.contains(target)
      ) {
        return;
      }
      setOpenState(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenState(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpenState]);

  const handleConfirm = useCallback(
    (param?: { closeDropdown?: boolean }) => {
      const latest = draftKeysRef.current;
      onConfirm(latest.length > 0 ? latest : null);
      if (param?.closeDropdown !== false) {
        setOpenState(false);
      }
    },
    [onConfirm, setOpenState],
  );

  const handleReset = useCallback(() => {
    if (filterResetToDefaultFilteredValue) {
      const fallback = defaultFilteredValue ? [...defaultFilteredValue] : [];
      updateDraftKeys(fallback);
      onConfirm(fallback.length > 0 ? fallback : null);
    } else {
      updateDraftKeys([]);
      onConfirm(null);
    }
    setSearchKeyword('');
    setOpenState(false);
  }, [
    filterResetToDefaultFilteredValue,
    defaultFilteredValue,
    onConfirm,
    setOpenState,
    updateDraftKeys,
  ]);

  const handleClearDraft = useCallback(() => {
    updateDraftKeys([]);
  }, [updateDraftKeys]);

  const handleOptionToggle = useCallback(
    (val: TableFilterValue, checked: boolean) => {
      if (!filterMultiple) {
        updateDraftKeys(checked ? [val] : []);
        return;
      }
      const prev = draftKeysRef.current;
      const next = checked
        ? prev.includes(val)
          ? prev
          : [...prev, val]
        : prev.filter((item) => item !== val);
      updateDraftKeys(next);
    },
    [filterMultiple, updateDraftKeys],
  );

  /** 树形父节点多选联动：一次添加或移除该节点下的全部叶子筛选值 */
  const handleTreeGroupToggle = useCallback(
    (leafValues: TableFilterValue[], checked: boolean) => {
      const prev = draftKeysRef.current;
      const set = new Set<TableFilterValue>(prev);
      for (const val of leafValues) {
        if (checked) set.add(val);
        else set.delete(val);
      }
      updateDraftKeys(Array.from(set));
    },
    [updateDraftKeys],
  );

  const displayedFilters = useMemo(() => {
    if (!filterSearch || !searchKeyword.trim()) return filters;
    return filterColumnFilterItems(
      filters,
      searchKeyword,
      typeof filterSearch === 'function' ? filterSearch : undefined,
    );
  }, [filters, filterSearch, searchKeyword]);

  const triggerAriaLabel =
    typeof columnTitle === 'string'
      ? `${columnTitle} ${filterAriaLabel}`
      : filterAriaLabel;

  const iconNode =
    typeof filterIcon === 'function'
      ? filterIcon(isFiltered)
      : (filterIcon ?? <Filter size={13} />);

  const customDropdownNode =
    typeof filterDropdown === 'function'
      ? filterDropdown({
          setSelectedKeys: updateDraftKeys,
          selectedKeys: draftKeys,
          confirm: handleConfirm,
          clearFilters: handleClearDraft,
          close: () => setOpenState(false),
          visible: open,
        })
      : filterDropdown;

  const renderFilterNodes = (
    items: readonly TableColumnFilterItem[],
    depth = 0,
  ): React.ReactNode => {
    return items.map((item) => {
      const hasChildren =
        filterMode === 'tree' &&
        Array.isArray(item.children) &&
        item.children.length > 0;

      if (hasChildren && item.children) {
        const leafValues = collectFilterItemValues(item);
        const selectedCount = leafValues.filter((v) =>
          draftKeys.includes(v),
        ).length;
        const allChecked =
          leafValues.length > 0 && selectedCount === leafValues.length;
        const indeterminate =
          selectedCount > 0 && selectedCount < leafValues.length;

        return (
          <div
            key={`${depth}-${String(item.value)}`}
            className={prefixCls('table-filter-tree-node')}
          >
            <div className={prefixCls('table-filter-item')}>
              {filterMultiple ? (
                <Checkbox
                  size="sm"
                  checked={allChecked}
                  indeterminate={indeterminate}
                  onChange={(e) =>
                    handleTreeGroupToggle(leafValues, e.target.checked)
                  }
                >
                  {item.text}
                </Checkbox>
              ) : (
                <Radio
                  size="sm"
                  name={radioName}
                  checked={draftKeys.includes(item.value)}
                  onChange={(e) =>
                    handleOptionToggle(item.value, e.target.checked)
                  }
                >
                  {item.text}
                </Radio>
              )}
            </div>
            <div className={prefixCls('table-filter-tree-children')}>
              {renderFilterNodes(item.children, depth + 1)}
            </div>
          </div>
        );
      }

      const checked = draftKeys.includes(item.value);
      return (
        <div
          key={`${depth}-${String(item.value)}`}
          className={prefixCls('table-filter-item')}
        >
          {filterMultiple ? (
            <Checkbox
              size="sm"
              checked={checked}
              onChange={(e) => handleOptionToggle(item.value, e.target.checked)}
            >
              {item.text}
            </Checkbox>
          ) : (
            <Radio
              size="sm"
              name={radioName}
              checked={checked}
              onChange={(e) => handleOptionToggle(item.value, e.target.checked)}
            >
              {item.text}
            </Radio>
          )}
        </div>
      );
    });
  };

  const resetDisabled = !filterResetToDefaultFilteredValue
    ? draftKeys.length === 0 && !isFiltered
    : false;

  const dropdownNode = open ? (
    <div
      ref={popupRef}
      id={dialogId}
      role="dialog"
      aria-label={triggerAriaLabel}
      className={prefixCls('table-filter-dropdown')}
      style={{ top: popupPos.top, left: popupPos.left }}
    >
      {customDropdownNode !== undefined ? (
        customDropdownNode
      ) : (
        <>
          {filterSearch && (
            <div className={prefixCls('table-filter-search')}>
              <Input
                size="sm"
                allowClear
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
              />
            </div>
          )}

          <div className={prefixCls('table-filter-list')}>
            {displayedFilters.length === 0 ? (
              <div className={prefixCls('table-filter-empty')}>{emptyText}</div>
            ) : (
              renderFilterNodes(displayedFilters)
            )}
          </div>

          <div className={prefixCls('table-filter-actions')}>
            <Button
              size="sm"
              variant="text"
              disabled={resetDisabled}
              onClick={handleReset}
            >
              {resetText}
            </Button>
            <Button size="sm" variant="primary" onClick={() => handleConfirm()}>
              {confirmText}
            </Button>
          </div>
        </>
      )}
    </div>
  ) : null;

  return (
    <div ref={rootRef} className={prefixCls('table-filter')}>
      <button
        ref={triggerRef}
        type="button"
        className={classNames(
          prefixCls('table-filter-trigger'),
          isFiltered && prefixCls('table-filter-trigger-active'),
        )}
        aria-label={triggerAriaLabel}
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={handleToggle}
      >
        {iconNode}
      </button>

      {dropdownNode && renderOverlayPortal(dropdownNode)}
    </div>
  );
};

FilterDropdown.displayName = 'TableFilterDropdown';
