import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Close,
  DoubleLeft,
  DoubleRight,
} from '@aura-react-comp/icons';
import { formatLocaleMessage, useLocale } from '../locale';
import { useComponentSize, usePopupContainer } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import {
  buildCalendarGrid,
  buildYearGrid,
  formatDate,
  getToday,
  isBetweenDays,
  isDateDisabled,
  isMonthDisabled,
  isSameDay,
  isYearDisabled,
  normalizeDateValue,
  normalizeRange,
  shiftViewMonth,
  type DatePickerValue,
  type DateRangeValue,
} from './utils';

export type { DateRangeValue };

/** 日期范围快捷预设项 */
export interface RangePickerPreset {
  /** 预设展示文案 */
  label: React.ReactNode;
  /** 预设值（起止日期元组或懒计算函数） */
  value: [Date, Date] | (() => [Date, Date]);
}

/** 弹层挂载容器配置 */
export type DatePickerPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

/** 日期范围选择器属性 */
export interface RangePickerProps {
  /** 当前选中日期区间（受控） */
  value?: [DatePickerValue, DatePickerValue] | null;
  /** 默认选中日期区间（非受控） */
  defaultValue?: [DatePickerValue, DatePickerValue] | null;
  /** 区间变化回调 */
  onChange?: (
    dates: DateRangeValue | null,
    dateStrings: [string, string],
  ) => void;
  /**
   * 日期格式化与解析模板
   * @default 'YYYY-MM-DD'
   */
  format?: string;
  /** 起止输入框占位提示文案（缺省读取当前语言包） */
  placeholder?: [string, string];
  /** 可选最小日期（含当日） */
  minDate?: Date | string;
  /** 可选最大日期（含当日） */
  maxDate?: Date | string;
  /** 自定义禁用日期判断函数 */
  disabledDate?: (date: Date) => boolean;
  /** 区间快捷预设侧栏 */
  presets?: RangePickerPreset[];
  /**
   * 输入框尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: 'error' | 'warning';
  /**
   * 是否展示清除按钮
   * @default true
   */
  allowClear?: boolean;
  /** 是否禁用（缺省继承 FormDisabledContext） */
  disabled?: boolean;
  /** 是否只读 */
  readOnly?: boolean;
  /** 弹层展开状态（受控） */
  open?: boolean;
  /** 弹层展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 弹层弹出方位
   * @default 'bottomLeft'
   */
  placement?: AnchoredPlacement;
  /** 弹层挂载容器（缺省继承 ConfigProvider.getPopupContainer，默认 document.body） */
  getPopupContainer?: DatePickerPopupContainer;
  /** 起止输入框之间的分隔符
   *  @default '→'
   */
  separator?: React.ReactNode;
  /** 无障碍标签（作用于组件整体语义，输入框可独立读取起止文案） */
  'aria-label'?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

type SidePanelMode = 'date' | 'month' | 'year';

function normalizeRangeProp(
  raw: [DatePickerValue, DatePickerValue] | null | undefined,
  format: string,
): DateRangeValue {
  if (!raw) return [null, null];
  return [
    normalizeDateValue(raw[0], format),
    normalizeDateValue(raw[1], format),
  ];
}

export const RangePicker = forwardRef<HTMLDivElement, RangePickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      format = 'YYYY-MM-DD',
      placeholder,
      minDate,
      maxDate,
      disabledDate,
      presets,
      size,
      status,
      allowClear = true,
      disabled: disabledProp,
      readOnly = false,
      open: controlledOpen,
      onOpenChange,
      placement = 'bottomLeft',
      getPopupContainer,
      separator = '→',
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const configPopupContainer = usePopupContainer();
    const formDisabled = useContext(FormDisabledContext);
    const formItemStatus = useFormItemStatus();

    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? false;
    const mergedStatus = resolveControlStatus(status, formItemStatus.status);

    const startPlaceholder =
      placeholder?.[0] ?? locale.DatePicker.startPlaceholder;
    const endPlaceholder = placeholder?.[1] ?? locale.DatePicker.endPlaceholder;

    const panelId = useId();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const startInputRef = useRef<HTMLInputElement | null>(null);
    const endInputRef = useRef<HTMLInputElement | null>(null);

    const isValueControlled = value !== undefined;
    const [internalRange, setInternalRange] = useState<DateRangeValue>(() =>
      normalizeRangeProp(defaultValue, format),
    );
    const currentRange = useMemo<DateRangeValue>(
      () =>
        isValueControlled ? normalizeRangeProp(value, format) : internalRange,
      [isValueControlled, value, format, internalRange],
    );

    const normalizedMinDate = useMemo(
      () => normalizeDateValue(minDate, format),
      [minDate, format],
    );
    const normalizedMaxDate = useMemo(
      () => normalizeDateValue(maxDate, format),
      [maxDate, format],
    );

    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const currentOpen =
      disabled || readOnly
        ? false
        : isOpenControlled
          ? Boolean(controlledOpen)
          : internalOpen;

    const [activePart, setActivePart] = useState<'start' | 'end'>('start');
    // 记录区间选点过程中的第一端点
    const [selectingStart, setSelectingStart] = useState<Date | null>(null);
    // 鼠标悬停日期，用于实时预览区间高亮
    const [hoverDate, setHoverDate] = useState<Date | null>(null);

    const now = getToday();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();
    const today = useMemo(
      () => new Date(todayYear, todayMonth, todayDay),
      [todayYear, todayMonth, todayDay],
    );

    const initialAnchor = currentRange[0] ?? today;
    const [leftView, setLeftView] = useState(() => ({
      year: initialAnchor.getFullYear(),
      month: initialAnchor.getMonth(),
    }));
    const [leftMode, setLeftMode] = useState<SidePanelMode>('date');
    const [rightMode, setRightMode] = useState<SidePanelMode>('date');

    const rightView = useMemo(
      () => shiftViewMonth(leftView.year, leftView.month, 1),
      [leftView.year, leftView.month],
    );

    const { style: overlayStyle } = useAnchoredOverlay({
      open: currentOpen,
      triggerRef: wrapperRef,
      popupRef: panelRef,
      placement,
      gap: 4,
    });

    const resolvedPopupContainer = useMemo<OverlayContainer | undefined>(() => {
      if (getPopupContainer === false) return false;
      if (typeof getPopupContainer === 'function') {
        return () => getPopupContainer(wrapperRef.current ?? undefined);
      }
      if (getPopupContainer !== undefined) {
        return getPopupContainer;
      }
      if (configPopupContainer) {
        return () => configPopupContainer(wrapperRef.current ?? undefined);
      }
      return undefined;
    }, [getPopupContainer, configPopupContainer]);

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && (disabled || readOnly)) return;
        if (nextOpen) {
          const anchor = currentRange[0] ?? today;
          setLeftView({
            year: anchor.getFullYear(),
            month: anchor.getMonth(),
          });
          setLeftMode('date');
          setRightMode('date');
          setSelectingStart(null);
          setHoverDate(null);
        } else {
          setSelectingStart(null);
          setHoverDate(null);
        }
        if (!isOpenControlled) {
          setInternalOpen(nextOpen);
        }
        if (nextOpen !== currentOpen) {
          onOpenChange?.(nextOpen);
        }
      },
      [
        disabled,
        readOnly,
        currentRange,
        today,
        isOpenControlled,
        currentOpen,
        onOpenChange,
      ],
    );

    // 点击外部与 ESC 关闭弹层（同时识别 trigger 与 Portal 弹层）
    useEffect(() => {
      if (!currentOpen) return undefined;

      const handleMouseDown = (e: MouseEvent) => {
        const target = e.target as Node;
        const inTrigger = Boolean(wrapperRef.current?.contains(target));
        const inPanel = Boolean(panelRef.current?.contains(target));
        if (!inTrigger && !inPanel) {
          setOpen(false);
        }
      };

      const handleDocumentKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false);
        }
      };

      document.addEventListener('mousedown', handleMouseDown);
      document.addEventListener('keydown', handleDocumentKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleMouseDown);
        document.removeEventListener('keydown', handleDocumentKeyDown);
      };
    }, [currentOpen, setOpen]);

    const checkDisabled = useCallback(
      (date: Date) =>
        isDateDisabled(date, {
          minDate: normalizedMinDate,
          maxDate: normalizedMaxDate,
          disabledDate,
        }),
      [normalizedMinDate, normalizedMaxDate, disabledDate],
    );

    const disableOptions = useMemo(
      () => ({
        minDate: normalizedMinDate,
        maxDate: normalizedMaxDate,
        disabledDate,
      }),
      [normalizedMinDate, normalizedMaxDate, disabledDate],
    );

    const commitRange = useCallback(
      (nextRange: DateRangeValue | null) => {
        const normalized: DateRangeValue = nextRange ?? [null, null];
        if (!isValueControlled) {
          setInternalRange(normalized);
        }
        if (!nextRange || (normalized[0] === null && normalized[1] === null)) {
          onChange?.(null, ['', '']);
        } else {
          onChange?.(normalized, [
            formatDate(normalized[0], format),
            formatDate(normalized[1], format),
          ]);
        }
      },
      [isValueControlled, format, onChange],
    );

    const handleSelectCell = useCallback(
      (date: Date) => {
        if (disabled || readOnly || checkDisabled(date)) return;
        if (!selectingStart) {
          setSelectingStart(date);
          setHoverDate(date);
          setActivePart('end');
          return;
        }
        const [start, end] = normalizeRange(selectingStart, date);
        commitRange([start, end]);
        setSelectingStart(null);
        setHoverDate(null);
        setOpen(false);
      },
      [disabled, readOnly, checkDisabled, selectingStart, commitRange, setOpen],
    );

    const handleSelectPreset = useCallback(
      (preset: RangePickerPreset) => {
        if (disabled || readOnly) return;
        const rawVal =
          typeof preset.value === 'function' ? preset.value() : preset.value;
        const s = normalizeDateValue(rawVal[0], format);
        const e = normalizeDateValue(rawVal[1], format);
        if (!s || !e || checkDisabled(s) || checkDisabled(e)) return;
        const [start, end] = normalizeRange(s, e);
        commitRange([start, end]);
        setOpen(false);
      },
      [disabled, readOnly, format, checkDisabled, commitRange, setOpen],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled || readOnly) return;
        setSelectingStart(null);
        setHoverDate(null);
        commitRange(null);
      },
      [disabled, readOnly, commitRange],
    );

    // 计算当前高亮起止端点（优先使用正在选择的悬停预览区间）
    const [displayStart, displayEnd, isPreview] = useMemo<
      [Date | null, Date | null, boolean]
    >(() => {
      if (selectingStart) {
        if (hoverDate) {
          const [s, e] = normalizeRange(selectingStart, hoverDate);
          return [s, e, true];
        }
        return [selectingStart, null, true];
      }
      return [currentRange[0], currentRange[1], false];
    }, [selectingStart, hoverDate, currentRange]);

    const startText = useMemo(() => {
      if (selectingStart) return formatDate(selectingStart, format);
      return formatDate(currentRange[0], format);
    }, [selectingStart, currentRange, format]);

    const endText = useMemo(() => {
      if (selectingStart) return '';
      return formatDate(currentRange[1], format);
    }, [selectingStart, currentRange, format]);

    const showClearBtn =
      allowClear &&
      !disabled &&
      !readOnly &&
      (currentRange[0] !== null || currentRange[1] !== null);

    // 渲染单侧月份面板（左侧或右侧）
    const renderSidePanel = (side: 'left' | 'right') => {
      const view = side === 'left' ? leftView : rightView;
      const mode = side === 'left' ? leftMode : rightMode;
      const setMode = side === 'left' ? setLeftMode : setRightMode;

      const yearLabel = formatLocaleMessage(locale.DatePicker.yearFormat, {
        year: view.year,
      });
      const monthLabel =
        locale.DatePicker.months[view.month] ?? `${view.month + 1}`;

      const handleShift = (deltaMonths: number) => {
        setLeftView((prev) =>
          shiftViewMonth(prev.year, prev.month, deltaMonths),
        );
      };

      const yearGrid = buildYearGrid(view.year, todayYear);
      const calendarCells = buildCalendarGrid(view.year, view.month, today);

      const headerTitleNode =
        mode === 'year' ? (
          <span className={prefixCls('date-picker-header-title')}>
            {yearGrid.startYear} - {yearGrid.endYear}
          </span>
        ) : mode === 'month' ? (
          <button
            type="button"
            className={prefixCls('date-picker-header-btn')}
            aria-label={locale.DatePicker.selectYear}
            onClick={() => setMode('year')}
          >
            {yearLabel}
          </button>
        ) : locale.locale === 'en-US' ? (
          <span className={prefixCls('date-picker-header-btns')}>
            <button
              type="button"
              className={prefixCls('date-picker-header-btn')}
              aria-label={locale.DatePicker.selectMonth}
              onClick={() => setMode('month')}
            >
              {monthLabel}
            </button>
            <button
              type="button"
              className={prefixCls('date-picker-header-btn')}
              aria-label={locale.DatePicker.selectYear}
              onClick={() => setMode('year')}
            >
              {yearLabel}
            </button>
          </span>
        ) : (
          <span className={prefixCls('date-picker-header-btns')}>
            <button
              type="button"
              className={prefixCls('date-picker-header-btn')}
              aria-label={locale.DatePicker.selectYear}
              onClick={() => setMode('year')}
            >
              {yearLabel}
            </button>
            <button
              type="button"
              className={prefixCls('date-picker-header-btn')}
              aria-label={locale.DatePicker.selectMonth}
              onClick={() => setMode('month')}
            >
              {monthLabel}
            </button>
          </span>
        );

      return (
        <div
          key={side}
          className={prefixCls('date-picker-range-side')}
          data-side={side}
        >
          <div className={prefixCls('date-picker-header')}>
            <div className={prefixCls('date-picker-header-group')}>
              {side === 'left' && (
                <>
                  <button
                    type="button"
                    className={prefixCls('date-picker-nav-btn')}
                    aria-label={locale.DatePicker.prevYearAriaLabel}
                    onClick={() => handleShift(mode === 'year' ? -144 : -12)}
                  >
                    <DoubleLeft size={14} />
                  </button>
                  {mode === 'date' && (
                    <button
                      type="button"
                      className={prefixCls('date-picker-nav-btn')}
                      aria-label={locale.DatePicker.prevMonthAriaLabel}
                      onClick={() => handleShift(-1)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                  )}
                </>
              )}
            </div>

            {headerTitleNode}

            <div className={prefixCls('date-picker-header-group')}>
              {side === 'right' && (
                <>
                  {mode === 'date' && (
                    <button
                      type="button"
                      className={prefixCls('date-picker-nav-btn')}
                      aria-label={locale.DatePicker.nextMonthAriaLabel}
                      onClick={() => handleShift(1)}
                    >
                      <ChevronRight size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className={prefixCls('date-picker-nav-btn')}
                    aria-label={locale.DatePicker.nextYearAriaLabel}
                    onClick={() => handleShift(mode === 'year' ? 144 : 12)}
                  >
                    <DoubleRight size={14} />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className={prefixCls('date-picker-body')}>
            {mode === 'year' && (
              <div className={prefixCls('date-picker-panel-grid')}>
                {yearGrid.cells.map((cell) => {
                  const yearDisabled = isYearDisabled(
                    cell.year,
                    disableOptions,
                  );
                  const selected = view.year === cell.year;
                  return (
                    <button
                      key={cell.year}
                      type="button"
                      disabled={yearDisabled}
                      className={classNames(
                        prefixCls('date-picker-grid-cell'),
                        cell.isCurrentYear &&
                          prefixCls('date-picker-cell-today'),
                        selected && prefixCls('date-picker-cell-selected'),
                        yearDisabled && prefixCls('date-picker-cell-disabled'),
                      )}
                      onClick={() => {
                        const targetMonth =
                          side === 'left' ? leftView.month : leftView.month;
                        const targetYear =
                          side === 'left'
                            ? cell.year
                            : shiftViewMonth(cell.year, view.month, -1).year;
                        setLeftView({ year: targetYear, month: targetMonth });
                        setMode('date');
                      }}
                    >
                      {cell.year}
                    </button>
                  );
                })}
              </div>
            )}

            {mode === 'month' && (
              <div className={prefixCls('date-picker-panel-grid')}>
                {locale.DatePicker.months.map((label, mIdx) => {
                  const monthDisabled = isMonthDisabled(
                    view.year,
                    mIdx,
                    disableOptions,
                  );
                  const selected = view.month === mIdx;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={monthDisabled}
                      className={classNames(
                        prefixCls('date-picker-grid-cell'),
                        selected && prefixCls('date-picker-cell-selected'),
                        monthDisabled && prefixCls('date-picker-cell-disabled'),
                      )}
                      onClick={() => {
                        if (side === 'left') {
                          setLeftView({ year: view.year, month: mIdx });
                        } else {
                          setLeftView(shiftViewMonth(view.year, mIdx, -1));
                        }
                        setMode('date');
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {mode === 'date' && (
              <>
                <div
                  className={prefixCls('date-picker-weekdays')}
                  aria-hidden="true"
                >
                  {locale.DatePicker.weekdays.map((wd) => (
                    <span key={wd} className={prefixCls('date-picker-weekday')}>
                      {wd}
                    </span>
                  ))}
                </div>

                <div
                  className={prefixCls('date-picker-grid')}
                  onMouseLeave={() => {
                    if (selectingStart) {
                      setHoverDate(null);
                    }
                  }}
                >
                  {calendarCells.map((cell) => {
                    const cellDisabled = checkDisabled(cell.date);
                    const isStart =
                      cell.isCurrentMonth && isSameDay(cell.date, displayStart);
                    const isEnd =
                      cell.isCurrentMonth && isSameDay(cell.date, displayEnd);
                    const inRange =
                      cell.isCurrentMonth &&
                      isBetweenDays(cell.date, displayStart, displayEnd);

                    const cellCls = classNames(
                      prefixCls('date-picker-cell'),
                      !cell.isCurrentMonth &&
                        prefixCls('date-picker-cell-other-month'),
                      cell.isToday && prefixCls('date-picker-cell-today'),
                      isStart && prefixCls('date-picker-cell-range-start'),
                      isEnd && prefixCls('date-picker-cell-range-end'),
                      inRange &&
                        (isPreview
                          ? prefixCls('date-picker-cell-hover-in-range')
                          : prefixCls('date-picker-cell-in-range')),
                      cellDisabled && prefixCls('date-picker-cell-disabled'),
                    );

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        className={cellCls}
                        disabled={cellDisabled}
                        aria-pressed={isStart || isEnd}
                        aria-label={formatDate(cell.date, format)}
                        onMouseEnter={() => {
                          if (selectingStart && !cellDisabled) {
                            setHoverDate(cell.date);
                          }
                        }}
                        onClick={() => handleSelectCell(cell.date)}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      );
    };

    const rootCls = classNames(
      prefixCls('date-picker'),
      prefixCls('date-picker-range'),
      prefixCls(`date-picker-${resolvedSize}`),
      mergedStatus && prefixCls(`date-picker-${mergedStatus}`),
      currentOpen && prefixCls('date-picker-open'),
      disabled && prefixCls('date-picker-disabled'),
      readOnly && prefixCls('date-picker-readonly'),
      className,
    );

    const panelNode = currentOpen
      ? renderOverlayPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={ariaLabel ?? locale.DatePicker.panelAriaLabel}
            className={classNames(
              prefixCls('date-picker-panel'),
              prefixCls('date-picker-range-panel'),
            )}
            style={overlayStyle}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className={prefixCls('date-picker-panel-container')}>
              {presets && presets.length > 0 && (
                <div className={prefixCls('date-picker-presets')}>
                  {presets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={prefixCls('date-picker-preset-btn')}
                      onClick={() => handleSelectPreset(preset)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
              <div className={prefixCls('date-picker-range-panels')}>
                {renderSidePanel('left')}
                {renderSidePanel('right')}
              </div>
            </div>
          </div>,
          resolvedPopupContainer,
        )
      : null;

    return (
      <div
        ref={(node) => {
          wrapperRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
          }
        }}
        className={rootCls}
        style={style}
        aria-label={ariaLabel}
      >
        <div
          className={classNames(
            prefixCls('date-picker-input-wrap'),
            prefixCls('date-picker-range-wrap'),
          )}
        >
          <input
            ref={startInputRef}
            type="text"
            readOnly
            autoComplete="off"
            className={classNames(
              prefixCls('date-picker-input'),
              prefixCls('date-picker-range-input'),
              currentOpen &&
                activePart === 'start' &&
                prefixCls('date-picker-range-input-active'),
            )}
            value={startText}
            placeholder={startPlaceholder}
            disabled={disabled}
            aria-label={startPlaceholder}
            aria-haspopup="dialog"
            aria-controls={currentOpen ? panelId : undefined}
            aria-invalid={mergedStatus === 'error' || undefined}
            onClick={() => {
              if (disabled || readOnly) return;
              setActivePart('start');
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (disabled || readOnly) return;
              if (e.key === 'ArrowDown' || e.key === 'Enter') {
                e.preventDefault();
                setActivePart('start');
                setOpen(true);
              } else if (e.key === 'Escape' && currentOpen) {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
          <span
            className={prefixCls('date-picker-range-separator')}
            aria-hidden="true"
          >
            {separator}
          </span>
          <input
            ref={endInputRef}
            type="text"
            readOnly
            autoComplete="off"
            className={classNames(
              prefixCls('date-picker-input'),
              prefixCls('date-picker-range-input'),
              currentOpen &&
                activePart === 'end' &&
                prefixCls('date-picker-range-input-active'),
            )}
            value={endText}
            placeholder={endPlaceholder}
            disabled={disabled}
            aria-label={endPlaceholder}
            aria-haspopup="dialog"
            aria-controls={currentOpen ? panelId : undefined}
            aria-invalid={mergedStatus === 'error' || undefined}
            onClick={() => {
              if (disabled || readOnly) return;
              setActivePart('end');
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (disabled || readOnly) return;
              if (e.key === 'ArrowDown' || e.key === 'Enter') {
                e.preventDefault();
                setActivePart('end');
                setOpen(true);
              } else if (e.key === 'Escape' && currentOpen) {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
          <span className={prefixCls('date-picker-suffix')}>
            {showClearBtn && (
              <button
                type="button"
                className={prefixCls('date-picker-clear')}
                aria-label={locale.DatePicker.clear}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleClear}
              >
                <Close size={12} />
              </button>
            )}
            <span className={prefixCls('date-picker-icon')} aria-hidden="true">
              <Calendar size={14} />
            </span>
          </span>
        </div>

        {panelNode}
      </div>
    );
  },
);

RangePicker.displayName = 'RangePicker';
