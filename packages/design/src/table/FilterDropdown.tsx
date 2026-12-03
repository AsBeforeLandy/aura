import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Filter } from '@aura-react-comp/icons';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { Radio } from '../radio';
import type {
  TableColumnFilterItem,
  TableFilterDropdownProps,
  TableFilterValue,
} from './types';

export interface FilterDropdownInternalProps {
  columnTitle: React.ReactNode;
  filters?: TableColumnFilterItem[];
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
  filterAriaLabel: string;
}

/** 列头筛选弹出浮层（支持多选、单选与自定义 filterDropdown） */
export const FilterDropdown: React.FC<FilterDropdownInternalProps> = ({
  columnTitle,
  filters = [],
  filterMultiple = true,
  filterDropdown,
  filterIcon,
  filteredKeys,
  onConfirm,
  onOpenChange,
  confirmText,
  resetText,
  emptyText,
  filterAriaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [draftKeys, setDraftKeys] = useState<TableFilterValue[]>(filteredKeys);
  const draftKeysRef = useRef<TableFilterValue[]>(filteredKeys);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dialogId = useId();
  const radioName = useId();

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

  // 打开浮层时将草稿同步为当前已提交的筛选值
  const handleToggle = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!open) {
        updateDraftKeys(filteredKeys);
      }
      setOpenState(!open);
    },
    [open, filteredKeys, setOpenState, updateDraftKeys],
  );

  // 点击外部或按 Escape 时关闭浮层
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenState(false);
      }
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
    updateDraftKeys([]);
    onConfirm(null);
    setOpenState(false);
  }, [onConfirm, setOpenState, updateDraftKeys]);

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

  return (
    <div ref={rootRef} className={prefixCls('table-filter')}>
      <button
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

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label={triggerAriaLabel}
          className={prefixCls('table-filter-dropdown')}
        >
          {customDropdownNode !== undefined ? (
            customDropdownNode
          ) : (
            <>
              <div className={prefixCls('table-filter-list')}>
                {filters.length === 0 ? (
                  <div className={prefixCls('table-filter-empty')}>
                    {emptyText}
                  </div>
                ) : (
                  filters.map((item) => {
                    const checked = draftKeys.includes(item.value);
                    return (
                      <div
                        key={String(item.value)}
                        className={prefixCls('table-filter-item')}
                      >
                        {filterMultiple ? (
                          <Checkbox
                            size="sm"
                            checked={checked}
                            onChange={(e) =>
                              handleOptionToggle(item.value, e.target.checked)
                            }
                          >
                            {item.text}
                          </Checkbox>
                        ) : (
                          <Radio
                            size="sm"
                            name={radioName}
                            checked={checked}
                            onChange={(e) =>
                              handleOptionToggle(item.value, e.target.checked)
                            }
                          >
                            {item.text}
                          </Radio>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
              <div className={prefixCls('table-filter-actions')}>
                <Button
                  size="sm"
                  variant="text"
                  disabled={draftKeys.length === 0 && !isFiltered}
                  onClick={handleReset}
                >
                  {resetText}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleConfirm()}
                >
                  {confirmText}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

FilterDropdown.displayName = 'TableFilterDropdown';
