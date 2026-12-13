import React, {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Checkbox, Tooltip } from 'antd';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  collectSubtree,
  expandWithDescendants,
  pickTopSelected,
  refreshTreeStates,
} from './utils';
import type { CascaderOption } from './utils';
import './index.less';

// 公开类型原先由本文件声明，现移至 utils.ts；此处保持导出不变
export type { CascaderOption } from './utils';

export interface CascaderPanelProps {
  /** 级联选项数据 */
  options: CascaderOption[];
  /** 首列标题 */
  title?: string;
  /** 受控选中值（勾选父级时自动包含其全部子孙） */
  value?: string[];
  /** 选中值变化回调（每次交互只触发一次） */
  onChange?: (
    selectedValues: string[],
    selectedOptions: CascaderOption[],
  ) => void;
  /** 点击选项（展开下级）回调 */
  onCurrentClick?: (value: CascaderOption) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/**
 * CascaderPanel — 级联多选面板
 *
 * 以横向多列的形式呈现多级选项：点击选项展开下级，勾选后级联作用于整棵子树，
 * 逐列提供「全选」，父级自动呈现全选 / 半选状态。
 *
 * 与 antd Cascader（下拉形态、单选路径）不同，本组件为平铺面板的**多选**形态，
 * 适用于组织架构、类目树等需要批量圈选子级场景。
 */
export const CascaderPanel = forwardRef<HTMLDivElement, CascaderPanelProps>(
  (
    { options, title = '', value, onChange, onCurrentClick, className, style },
    ref,
  ) => {
    const prefix = prefixCls('cascader-panel');
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const mergedRef = useCallback(
      (node: HTMLDivElement | null) => {
        scrollRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const isControlled = value !== undefined;

    /** 展开路径：仅存每一级当前点开选项的 value，渲染期按最新 options 动态解析节点 */
    const [selectedPathValues, setSelectedPathValues] = useState<string[]>([]);
    /** 非受控态选中值（含级联子孙） */
    const [innerSelectedValues, setInnerSelectedValues] = useState<string[]>(
      [],
    );
    /** 非受控态半选值（父级的部分子级被选中） */
    const [innerIndeterminateValues, setInnerIndeterminateValues] = useState<
      string[]
    >([]);

    /** 受控态由外部 value 经展开与全树重算派生，完整覆盖父级选中与半选态 */
    const controlledState = useMemo(() => {
      if (!isControlled) return null;
      const expanded = expandWithDescendants(options, new Set(value));
      return refreshTreeStates(options, expanded, new Set());
    }, [isControlled, options, value]);

    /** 选中态与半选态的 Set 视图：把逐项查找降为 O(1) */
    const selectedSet = useMemo<ReadonlySet<string>>(
      () =>
        controlledState ? controlledState.values : new Set(innerSelectedValues),
      [controlledState, innerSelectedValues],
    );

    const indeterminateSet = useMemo<ReadonlySet<string>>(
      () =>
        controlledState
          ? controlledState.indeterminate
          : new Set(innerIndeterminateValues),
      [controlledState, innerIndeterminateValues],
    );

    /** 沿 selectedPathValues 从最新 options 动态解析当前展开的节点链 */
    const resolvedPaths = useMemo(() => {
      const paths: CascaderOption[] = [];
      let current = options;
      for (const val of selectedPathValues) {
        const found = current.find((opt) => opt.value === val);
        if (!found) break;
        paths.push(found);
        current = found.children ?? [];
      }
      return paths;
    }, [options, selectedPathValues]);

    /** 提交一次状态变更：受控态不擅改内部 state，仅触发一次 onChange */
    const commit = useCallback(
      (values: Iterable<string>, indeterminate: Iterable<string>) => {
        const selected = new Set(values);
        if (!isControlled) {
          setInnerSelectedValues([...selected]);
          setInnerIndeterminateValues([...indeterminate]);
        }
        const result = pickTopSelected(options, selected);
        onChange?.(result.selectedValues, result.selectedOptions);
      },
      [isControlled, options, onChange],
    );

    const isChecked = useCallback(
      (val: string) => selectedSet.has(val),
      [selectedSet],
    );

    const someSelectedFn = useCallback(
      (opts: CascaderOption[]): boolean =>
        opts.some(
          (opt) =>
            selectedSet.has(opt.value) ||
            indeterminateSet.has(opt.value) ||
            (opt.children?.length ? someSelectedFn(opt.children) : false),
        ),
      [selectedSet, indeterminateSet],
    );

    /** 点开某一级：截断展开路径并自动向右滚动 */
    const handleSelect = useCallback(
      (level: number, option: CascaderOption) => {
        scrollRef.current?.scrollBy?.({
          left: level * 212,
          behavior: 'smooth',
        });
        setSelectedPathValues((prev) => {
          const paths = prev.slice(0, level);
          paths[level] = option.value;
          return paths;
        });
        onCurrentClick?.(option);
      },
      [onCurrentClick],
    );

    /** 勾选 / 取消勾选：级联作用于整棵子树，全树重算状态，单次 onChange */
    const handleCheck = useCallback(
      (
        checked: boolean,
        option: CascaderOption,
        level: number,
        alsoExpand?: boolean,
      ) => {
        if (alsoExpand) handleSelect(level, option);

        const values = new Set(selectedSet);
        const subtree = new Set<string>();
        collectSubtree(option, subtree);

        if (checked) {
          subtree.forEach((val) => values.add(val));
        } else {
          subtree.forEach((val) => values.delete(val));
        }

        const state = refreshTreeStates(options, values, indeterminateSet);
        commit(state.values, state.indeterminate);
      },
      [selectedSet, indeterminateSet, options, handleSelect, commit],
    );

    /** 整列全选 / 取消全选（含全部子孙） */
    const handleCheckLevelAll = useCallback(
      (checked: boolean, opts: CascaderOption[]) => {
        const values = new Set(selectedSet);
        const subtree = new Set<string>();
        opts.forEach((opt) => collectSubtree(opt, subtree));

        if (checked) {
          subtree.forEach((val) => values.add(val));
        } else {
          subtree.forEach((val) => values.delete(val));
        }

        const state = refreshTreeStates(options, values, indeterminateSet);
        commit(state.values, state.indeterminate);
      },
      [selectedSet, indeterminateSet, options, commit],
    );

    const renderColumn = (opts: CascaderOption[], level: number) => {
      if (!opts?.length) return null;

      const allSelected = opts.every((opt) => isChecked(opt.value));
      const someSelected = someSelectedFn(opts);
      const columnTitle = level === 0 ? title : resolvedPaths[level - 1]?.label;

      return (
        <div className={`${prefix}-column`} key={level}>
          {columnTitle && (
            <div className={`${prefix}-column-title`}>{columnTitle}</div>
          )}

          <Checkbox
            className={`${prefix}-check-all`}
            indeterminate={someSelected && !allSelected}
            checked={allSelected}
            onChange={(e) => handleCheckLevelAll(e.target.checked, opts)}
          >
            全选
          </Checkbox>

          <div className={`${prefix}-column-list`} role="listbox">
            {opts.map((option) => {
              const isSelected = isChecked(option.value);
              const isIndeterminate = indeterminateSet.has(option.value);
              const hasChildren = !!option.children?.length;
              const expanded = resolvedPaths[level]?.value === option.value;

              return (
                <div
                  key={option.value}
                  role="option"
                  tabIndex={0}
                  aria-selected={expanded}
                  className={classNames(
                    `${prefix}-option`,
                    expanded && `${prefix}-option-active`,
                  )}
                  onClick={() => handleSelect(level, option)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'ArrowRight') {
                      e.preventDefault();
                      handleSelect(level, option);
                    } else if (e.key === ' ') {
                      e.preventDefault();
                      handleCheck(!isSelected, option, level, true);
                    }
                  }}
                >
                  <div className={`${prefix}-option-main`}>
                    <span
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={isSelected}
                        indeterminate={isIndeterminate && !isSelected}
                        onChange={(e) =>
                          handleCheck(e.target.checked, option, level, true)
                        }
                      />
                    </span>
                    <Tooltip title={option.tooltips} mouseEnterDelay={0.5}>
                      <span className={`${prefix}-option-label`}>
                        {option.label}
                      </span>
                    </Tooltip>
                  </div>
                  {hasChildren && (
                    <span className={`${prefix}-option-arrow`} aria-hidden>
                      ›
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    };

    /** 沿展开路径渲染每一列 */
    const renderColumns = () => {
      const columns: React.ReactNode[] = [];
      let current = options;

      for (let level = 0; level <= resolvedPaths.length; level += 1) {
        columns.push(renderColumn(current, level));
        const next = resolvedPaths[level];
        if (next?.children?.length) current = next.children;
        else break;
      }
      return columns;
    };

    return (
      <div
        ref={mergedRef}
        className={classNames(prefix, className)}
        style={style}
      >
        {renderColumns()}
      </div>
    );
  },
);

CascaderPanel.displayName = 'CascaderPanel';
