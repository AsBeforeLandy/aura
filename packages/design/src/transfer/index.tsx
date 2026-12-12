import React, {
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  ChevronLeft,
  ChevronRight,
  Delete,
  Search,
} from '@aura-react-comp/icons';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { useComponentDisabled } from '../config-provider';
import { Empty } from '../empty';
import { FormDisabledContext } from '../form/disabledContext';
import {
  resolveControlStatus,
  useFormItemStatus,
  type FormControlStatus,
} from '../form/statusContext';
import { Input } from '../input';
import { useLocale } from '../locale';
import {
  computeMoveResult,
  computeSelectAllState,
  filterTransferItems,
  paginateTransferItems,
  partitionTransferData,
  type TransferDirection,
  type TransferItem,
  type TransferPaginationConfig,
} from './utils';
import './index.less';

export type { TransferDirection, TransferItem, TransferPaginationConfig };

/** 穿梭框自定义渲染结果（支持直接返回节点或返回 `{ label, value }` 对象） */
export type TransferRenderResult =
  | React.ReactNode
  | {
      /** 列表项展示内容 */
      label: React.ReactNode;
      /** 纯文本值（用于辅助标题提示） */
      value: string;
    };

/** 穿梭框国际化文案配置 */
export interface TransferLocale {
  /** 左右列表默认标题 */
  titles?: [React.ReactNode, React.ReactNode];
  /** 搜索框占位文本 */
  searchPlaceholder?: string;
  /** 列表为空时的展示文案 */
  notFoundContent?: React.ReactNode;
  /** 单数条数单位 */
  itemUnit?: string;
  /** 复数条数单位 */
  itemsUnit?: string;
  /** 向右移动按钮无障碍标签 */
  moveToRightAriaLabel?: string;
  /** 向左移动按钮无障碍标签 */
  moveToLeftAriaLabel?: string;
  /** 全选复选框无障碍标签 */
  selectAllAriaLabel?: string;
}

export interface TransferProps<T extends TransferItem = TransferItem> {
  /** 数据源，其中的数据将会被渲染到左边一栏中，targetKeys 中指定的除外 */
  dataSource?: T[];
  /** 显示在右侧框数据的 key 集合（受控） */
  targetKeys?: string[];
  /** 默认显示在右侧框数据的 key 集合（非受控） */
  defaultTargetKeys?: string[];
  /** 设置哪些项应该被选中（受控） */
  selectedKeys?: string[];
  /** 默认选中的项 key 集合（非受控） */
  defaultSelectedKeys?: string[];
  /** 左右标题集合，顺序从左至右 */
  titles?: [React.ReactNode, React.ReactNode];
  /** 操作按钮文案集合，顺序从上至下（右移、左移） */
  operations?: [string, string];
  /** 是否显示搜索框
   *  @default false
   */
  showSearch?: boolean;
  /** 接收 inputValue、item 与 direction 三个参数，当过滤函数返回 true 时该项会被展示 */
  filterOption?: (
    inputValue: string,
    item: T,
    direction: TransferDirection,
  ) => boolean;
  /** 搜索框占位文本 */
  searchPlaceholder?: string;
  /** 是否展示全选勾选框
   *  @default true
   */
  showSelectAll?: boolean;
  /** 是否展示为单向样式（右侧仅保留单个移除按钮）
   *  @default false
   */
  oneWay?: boolean;
  /** 是否禁用（缺省自动继承表单与全局禁用态） */
  disabled?: boolean;
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: FormControlStatus;
  /** 使用分页样式，传 `true` 时默认每页 10 条 */
  pagination?: boolean | TransferPaginationConfig;
  /** 每行数据渲染函数，默认展示 `item.title ?? item.key` */
  render?: (item: T) => TransferRenderResult;
  /** 底部自定义渲染函数 */
  footer?: (props: { direction: TransferDirection }) => React.ReactNode;
  /** 两个穿梭框的自定义样式，支持对象或按方向返回样式的函数 */
  listStyle?:
    | React.CSSProperties
    | ((info: { direction: TransferDirection }) => React.CSSProperties);
  /** 局部覆写文案 */
  locale?: Partial<TransferLocale>;
  /** 选项在两栏之间转移时的回调函数 */
  onChange?: (
    nextTargetKeys: string[],
    direction: TransferDirection,
    moveKeys: string[],
  ) => void;
  /** 选中项发生改变时的回调函数 */
  onSelectChange?: (
    sourceSelectedKeys: string[],
    targetSelectedKeys: string[],
  ) => void;
  /** 搜索框内容改变时的回调函数 */
  onSearch?: (direction: TransferDirection, value: string) => void;
  /** 自定义根容器类名 */
  className?: string;
  /** 自定义根容器样式 */
  style?: React.CSSProperties;
}

function isRenderResultObject(
  val: TransferRenderResult,
): val is { label: React.ReactNode; value: string } {
  return (
    typeof val === 'object' &&
    val !== null &&
    !React.isValidElement(val) &&
    'label' in val &&
    'value' in val
  );
}

const DEFAULT_PAGE_SIZE = 10;

function TransferInner<T extends TransferItem = TransferItem>(
  {
    dataSource = [],
    targetKeys: controlledTargetKeys,
    defaultTargetKeys = [],
    selectedKeys: controlledSelectedKeys,
    defaultSelectedKeys = [],
    titles,
    operations,
    showSearch = false,
    filterOption,
    searchPlaceholder,
    showSelectAll = true,
    oneWay = false,
    disabled: disabledProp,
    status,
    pagination = false,
    render,
    footer,
    listStyle,
    locale: localeOverride,
    onChange,
    onSelectChange,
    onSearch,
    className,
    style,
  }: TransferProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const globalLocale = useLocale();
  const configDisabled = useComponentDisabled();
  const formDisabled = useContext(FormDisabledContext);
  const formItemStatus = useFormItemStatus();

  const disabled = disabledProp ?? formDisabled ?? configDisabled ?? false;
  const mergedStatus = resolveControlStatus(status, formItemStatus.status);

  const mergedLocale = useMemo(
    () => ({
      ...globalLocale.transfer,
      ...localeOverride,
    }),
    [globalLocale.transfer, localeOverride],
  );

  const isTargetControlled = controlledTargetKeys !== undefined;
  const [innerTargetKeys, setInnerTargetKeys] = useState<string[]>(() =>
    Array.isArray(defaultTargetKeys) ? defaultTargetKeys : [],
  );
  const currentTargetKeys = useMemo(
    () =>
      isTargetControlled
        ? Array.isArray(controlledTargetKeys)
          ? controlledTargetKeys
          : []
        : innerTargetKeys,
    [isTargetControlled, controlledTargetKeys, innerTargetKeys],
  );

  const isSelectedControlled = controlledSelectedKeys !== undefined;
  const [innerSelectedKeys, setInnerSelectedKeys] = useState<string[]>(() =>
    Array.isArray(defaultSelectedKeys) ? defaultSelectedKeys : [],
  );
  const currentSelectedKeys = useMemo(
    () =>
      isSelectedControlled
        ? Array.isArray(controlledSelectedKeys)
          ? controlledSelectedKeys
          : []
        : innerSelectedKeys,
    [isSelectedControlled, controlledSelectedKeys, innerSelectedKeys],
  );

  const [leftSearch, setLeftSearch] = useState('');
  const [rightSearch, setRightSearch] = useState('');
  const [leftPage, setLeftPage] = useState(1);
  const [rightPage, setRightPage] = useState(1);

  const { leftItems, rightItems } = useMemo(
    () => partitionTransferData(dataSource, currentTargetKeys),
    [dataSource, currentTargetKeys],
  );

  const leftKeySet = useMemo(
    () => new Set(leftItems.map((item) => item.key)),
    [leftItems],
  );
  const rightKeySet = useMemo(
    () => new Set(rightItems.map((item) => item.key)),
    [rightItems],
  );
  const disabledKeySet = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(dataSource)) {
      for (const item of dataSource) {
        if (item?.disabled) set.add(item.key);
      }
    }
    return set;
  }, [dataSource]);

  const selectedSet = useMemo(
    () => new Set(currentSelectedKeys),
    [currentSelectedKeys],
  );

  const sourceSelectedKeys = useMemo(
    () => currentSelectedKeys.filter((k) => leftKeySet.has(k)),
    [currentSelectedKeys, leftKeySet],
  );
  const targetSelectedKeys = useMemo(
    () => currentSelectedKeys.filter((k) => rightKeySet.has(k)),
    [currentSelectedKeys, rightKeySet],
  );

  const movableLeftKeys = useMemo(
    () => sourceSelectedKeys.filter((k) => !disabledKeySet.has(k)),
    [sourceSelectedKeys, disabledKeySet],
  );
  const movableRightKeys = useMemo(
    () => targetSelectedKeys.filter((k) => !disabledKeySet.has(k)),
    [targetSelectedKeys, disabledKeySet],
  );

  const updateSelectedKeys = useCallback(
    (nextSourceKeys: string[], nextTargetKeys: string[]) => {
      const merged = [...nextSourceKeys, ...nextTargetKeys];
      if (!isSelectedControlled) {
        setInnerSelectedKeys(merged);
      }
      onSelectChange?.(nextSourceKeys, nextTargetKeys);
    },
    [isSelectedControlled, onSelectChange],
  );

  const handleItemSelect = useCallback(
    (direction: TransferDirection, key: string, checked: boolean) => {
      if (disabled || disabledKeySet.has(key)) return;
      if (direction === 'left') {
        const nextSource = checked
          ? Array.from(new Set([...sourceSelectedKeys, key]))
          : sourceSelectedKeys.filter((k) => k !== key);
        updateSelectedKeys(nextSource, targetSelectedKeys);
      } else {
        const nextTarget = checked
          ? Array.from(new Set([...targetSelectedKeys, key]))
          : targetSelectedKeys.filter((k) => k !== key);
        updateSelectedKeys(sourceSelectedKeys, nextTarget);
      }
    },
    [
      disabled,
      disabledKeySet,
      sourceSelectedKeys,
      targetSelectedKeys,
      updateSelectedKeys,
    ],
  );

  const handleSelectAll = useCallback(
    (
      direction: TransferDirection,
      selectableKeys: string[],
      checkAll: boolean,
    ) => {
      if (disabled || selectableKeys.length === 0) return;
      const selectableSet = new Set(selectableKeys);
      if (direction === 'left') {
        const nextSource = checkAll
          ? Array.from(new Set([...sourceSelectedKeys, ...selectableKeys]))
          : sourceSelectedKeys.filter((k) => !selectableSet.has(k));
        updateSelectedKeys(nextSource, targetSelectedKeys);
      } else {
        const nextTarget = checkAll
          ? Array.from(new Set([...targetSelectedKeys, ...selectableKeys]))
          : targetSelectedKeys.filter((k) => !selectableSet.has(k));
        updateSelectedKeys(sourceSelectedKeys, nextTarget);
      }
    },
    [disabled, sourceSelectedKeys, targetSelectedKeys, updateSelectedKeys],
  );

  const handleMove = useCallback(
    (direction: TransferDirection, explicitKeys?: string[]) => {
      if (disabled) return;
      const moveKeys =
        explicitKeys ??
        (direction === 'right' ? movableLeftKeys : movableRightKeys);
      if (moveKeys.length === 0) return;

      const moveSet = new Set(moveKeys);
      const nextTargetKeys = computeMoveResult(
        currentTargetKeys,
        direction,
        moveKeys,
      );

      if (!isTargetControlled) {
        setInnerTargetKeys(nextTargetKeys);
      }

      // 移动后自动清空已移动项的勾选状态
      const nextSourceSelected = sourceSelectedKeys.filter(
        (k) => !moveSet.has(k),
      );
      const nextTargetSelected = targetSelectedKeys.filter(
        (k) => !moveSet.has(k),
      );
      if (
        nextSourceSelected.length !== sourceSelectedKeys.length ||
        nextTargetSelected.length !== targetSelectedKeys.length
      ) {
        updateSelectedKeys(nextSourceSelected, nextTargetSelected);
      }

      onChange?.(nextTargetKeys, direction, moveKeys);
    },
    [
      disabled,
      movableLeftKeys,
      movableRightKeys,
      currentTargetKeys,
      isTargetControlled,
      sourceSelectedKeys,
      targetSelectedKeys,
      updateSelectedKeys,
      onChange,
    ],
  );

  const handleSearchChange = useCallback(
    (direction: TransferDirection, value: string) => {
      if (direction === 'left') {
        setLeftSearch(value);
        setLeftPage(1);
      } else {
        setRightSearch(value);
        setRightPage(1);
      }
      onSearch?.(direction, value);
    },
    [onSearch],
  );

  const pageSize =
    pagination === true
      ? DEFAULT_PAGE_SIZE
      : typeof pagination === 'object' && pagination !== null
        ? (pagination.pageSize ?? DEFAULT_PAGE_SIZE)
        : 0;

  const resolveListStyle = (
    direction: TransferDirection,
  ): React.CSSProperties | undefined =>
    typeof listStyle === 'function' ? listStyle({ direction }) : listStyle;

  const renderPanel = (direction: TransferDirection) => {
    const isLeft = direction === 'left';
    const items = isLeft ? leftItems : rightItems;
    const searchVal = isLeft ? leftSearch : rightSearch;
    const currentPage = isLeft ? leftPage : rightPage;
    const setPage = isLeft ? setLeftPage : setRightPage;
    const isRightOneWay = !isLeft && oneWay;

    const filteredItems = filterTransferItems(
      items,
      searchVal,
      direction,
      filterOption,
    );

    const paginationData =
      pageSize > 0
        ? paginateTransferItems(filteredItems, currentPage, pageSize)
        : null;
    const visibleItems = paginationData
      ? paginationData.pageItems
      : filteredItems;

    const selectAllState = computeSelectAllState(
      filteredItems,
      selectedSet,
      disabled,
    );

    const panelSelectedCount = isLeft
      ? sourceSelectedKeys.length
      : targetSelectedKeys.length;
    const totalCount = items.length;
    const unit =
      totalCount <= 1 ? mergedLocale.itemUnit : mergedLocale.itemsUnit;
    const countText =
      !isRightOneWay && panelSelectedCount > 0
        ? `${panelSelectedCount}/${totalCount} ${unit}`
        : `${totalCount} ${unit}`;

    const resolvedTitle =
      titles?.[isLeft ? 0 : 1] ?? mergedLocale.titles?.[isLeft ? 0 : 1];

    const resolvedSearchPlaceholder =
      searchPlaceholder ?? mergedLocale.searchPlaceholder;

    const panelCls = classNames(
      prefixCls('transfer-list'),
      disabled && prefixCls('transfer-list-disabled'),
    );

    return (
      <div
        className={panelCls}
        style={resolveListStyle(direction)}
        data-direction={direction}
      >
        <div className={prefixCls('transfer-list-header')}>
          {showSelectAll && !isRightOneWay && (
            <Checkbox
              size="sm"
              checked={selectAllState.allChecked}
              indeterminate={selectAllState.indeterminate}
              disabled={disabled || selectAllState.selectableKeys.length === 0}
              aria-label={mergedLocale.selectAllAriaLabel}
              onChange={(e) =>
                handleSelectAll(
                  direction,
                  selectAllState.selectableKeys,
                  e.target.checked,
                )
              }
            />
          )}
          <span className={prefixCls('transfer-list-header-selected')}>
            {countText}
          </span>
          {resolvedTitle !== undefined && (
            <span className={prefixCls('transfer-list-header-title')}>
              {resolvedTitle}
            </span>
          )}
        </div>

        {showSearch && (
          <div className={prefixCls('transfer-list-search')}>
            <Input
              size="sm"
              allowClear
              disabled={disabled}
              prefix={<Search size={14} />}
              placeholder={resolvedSearchPlaceholder}
              value={searchVal}
              onChange={(e) => handleSearchChange(direction, e.target.value)}
            />
          </div>
        )}

        <div className={prefixCls('transfer-list-body')}>
          {visibleItems.length > 0 ? (
            <ul className={prefixCls('transfer-list-content')}>
              {visibleItems.map((item) => {
                const itemDisabled = disabled || Boolean(item.disabled);
                const checked = selectedSet.has(item.key);
                const rendered = render
                  ? render(item)
                  : (item.title ?? item.key);
                const labelNode = isRenderResultObject(rendered)
                  ? rendered.label
                  : rendered;
                const titleAttr = isRenderResultObject(rendered)
                  ? rendered.value
                  : typeof item.title === 'string'
                    ? item.title
                    : item.key;

                return (
                  <li
                    key={item.key}
                    className={classNames(
                      prefixCls('transfer-list-content-item'),
                      checked &&
                        !isRightOneWay &&
                        prefixCls('transfer-list-content-item-checked'),
                      itemDisabled &&
                        prefixCls('transfer-list-content-item-disabled'),
                    )}
                    title={titleAttr}
                  >
                    {isRightOneWay ? (
                      <div className={prefixCls('transfer-list-item-oneway')}>
                        <span className={prefixCls('transfer-list-item-text')}>
                          {labelNode}
                        </span>
                        <button
                          type="button"
                          className={prefixCls('transfer-list-item-remove')}
                          disabled={itemDisabled}
                          aria-label={`${mergedLocale.moveToLeftAriaLabel} ${titleAttr}`}
                          onClick={() => handleMove('left', [item.key])}
                        >
                          <Delete size={14} />
                        </button>
                      </div>
                    ) : (
                      <Checkbox
                        size="sm"
                        checked={checked}
                        disabled={itemDisabled}
                        className={prefixCls('transfer-list-item-checkbox')}
                        onChange={(e) =>
                          handleItemSelect(
                            direction,
                            item.key,
                            e.target.checked,
                          )
                        }
                      >
                        <span className={prefixCls('transfer-list-item-text')}>
                          {labelNode}
                        </span>
                      </Checkbox>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={prefixCls('transfer-list-empty')}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={mergedLocale.notFoundContent}
              />
            </div>
          )}
        </div>

        {paginationData && paginationData.totalPages > 1 && (
          <div className={prefixCls('transfer-list-pagination')}>
            <Button
              size="sm"
              variant="text"
              disabled={disabled || paginationData.safePage <= 1}
              aria-label={globalLocale.pagination.prev}
              icon={<ChevronLeft size={14} />}
              onClick={() => setPage(Math.max(1, paginationData.safePage - 1))}
            />
            <span className={prefixCls('transfer-list-pagination-info')}>
              {paginationData.safePage} / {paginationData.totalPages}
            </span>
            <Button
              size="sm"
              variant="text"
              disabled={
                disabled || paginationData.safePage >= paginationData.totalPages
              }
              aria-label={globalLocale.pagination.next}
              icon={<ChevronRight size={14} />}
              onClick={() =>
                setPage(
                  Math.min(
                    paginationData.totalPages,
                    paginationData.safePage + 1,
                  ),
                )
              }
            />
          </div>
        )}

        {footer && (
          <div className={prefixCls('transfer-list-footer')}>
            {footer({ direction })}
          </div>
        )}
      </div>
    );
  };

  const rootCls = classNames(
    prefixCls('transfer'),
    disabled && prefixCls('transfer-disabled'),
    mergedStatus && prefixCls(`transfer-${mergedStatus}`),
    className,
  );

  const rightOpText = operations?.[0];
  const leftOpText = operations?.[1];

  return (
    <div ref={ref} className={rootCls} style={style}>
      {renderPanel('left')}

      <div className={prefixCls('transfer-operation')}>
        <Button
          size="sm"
          variant="primary"
          disabled={disabled || movableLeftKeys.length === 0}
          aria-label={mergedLocale.moveToRightAriaLabel}
          icon={<ChevronRight size={14} />}
          iconPosition={rightOpText ? 'end' : 'start'}
          onClick={() => handleMove('right')}
        >
          {rightOpText}
        </Button>

        {!oneWay && (
          <Button
            size="sm"
            variant="primary"
            disabled={disabled || movableRightKeys.length === 0}
            aria-label={mergedLocale.moveToLeftAriaLabel}
            icon={<ChevronLeft size={14} />}
            onClick={() => handleMove('left')}
          >
            {leftOpText}
          </Button>
        )}
      </div>

      {renderPanel('right')}
    </div>
  );
}

/** 穿梭框组件，用于在双栏列表间高效地筛选、勾选与转移数据 */
export const Transfer = forwardRef(TransferInner) as <
  T extends TransferItem = TransferItem,
>(
  props: TransferProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement | null;

(Transfer as React.FC).displayName = 'Transfer';
