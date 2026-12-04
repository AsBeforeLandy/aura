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
  RangePicker,
  type DatePickerPopupContainer,
  type DateRangeValue,
  type RangePickerPreset,
  type RangePickerProps,
} from './RangePicker';
import {
  addDays,
  buildCalendarGrid,
  buildYearGrid,
  cloneDateWithTime,
  formatDate,
  getDefaultFormat,
  getQuarter,
  getToday,
  isDateDisabled,
  isMonthDisabled,
  isQuarterDisabled,
  isSameDay,
  isSameMonth,
  isSameQuarter,
  isSameYear,
  isYearDisabled,
  normalizeDateValue,
  pad2,
  shiftViewMonth,
  type DatePickerMode,
  type DatePickerValue,
} from './utils';
import './index.less';

export { RangePicker };
export type {
  DatePickerMode,
  DatePickerPopupContainer,
  DatePickerValue,
  DateRangeValue,
  RangePickerPreset,
  RangePickerProps,
};

/** 日期快捷预设项 */
export interface DatePickerPreset {
  /** 预设展示文案 */
  label: React.ReactNode;
  /** 预设日期或懒计算函数 */
  value: Date | (() => Date);
}

/** 日期选择器属性 */
export interface DatePickerProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size'
> {
  /** 当前选中日期（受控） */
  value?: DatePickerValue;
  /** 默认选中日期（非受控） */
  defaultValue?: DatePickerValue;
  /** 日期变化回调，参数为 Date 对象（清空时为 null）与格式化后的字符串 */
  onChange?: (date: Date | null, dateString: string) => void;
  /**
   * 选择粒度模式
   * @default 'date'
   */
  picker?: DatePickerMode;
  /**
   * 是否开启时/分/秒选择（仅 `picker="date"` 时生效）
   * @default false
   */
  showTime?: boolean;
  /**
   * 日期格式化与解析模板，支持 YYYY / MM / DD / HH / mm / ss / Q
   * 缺省按 picker 与 showTime 自动推导（如 `'YYYY-MM-DD'` / `'YYYY-MM-DD HH:mm:ss'` / `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'`）
   */
  format?: string;
  /** 快捷预设侧栏 */
  presets?: DatePickerPreset[];
  /** 占位提示文案（缺省读取当前语言包） */
  placeholder?: string;
  /** 可选最小日期（含当日） */
  minDate?: Date | string;
  /** 可选最大日期（含当日） */
  maxDate?: Date | string;
  /** 自定义禁用日期判断函数 */
  disabledDate?: (date: Date) => boolean;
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
  /**
   * 是否在面板底部展示「今天」快捷按钮（仅 `picker="date"` 且未开启 `showTime` 时生效）
   * @default true
   */
  showToday?: boolean;
  /** 日历浮层展开状态（受控） */
  open?: boolean;
  /** 日历浮层展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 弹层弹出方位
   * @default 'bottomLeft'
   */
  placement?: AnchoredPlacement;
  /** 弹层挂载容器（缺省继承 ConfigProvider.getPopupContainer，默认 document.body，传 false 原地渲染） */
  getPopupContainer?: DatePickerPopupContainer;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES_SECONDS = Array.from({ length: 60 }, (_, i) => i);
const QUARTERS = [1, 2, 3, 4] as const;

const DatePickerInner = forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      picker = 'date',
      showTime = false,
      format: formatProp,
      presets,
      placeholder,
      minDate,
      maxDate,
      disabledDate,
      size,
      status,
      allowClear = true,
      disabled: disabledProp,
      readOnly = false,
      showToday = true,
      open: controlledOpen,
      onOpenChange,
      placement = 'bottomLeft',
      getPopupContainer,
      onClick,
      onFocus,
      onBlur,
      onKeyDown,
      className,
      style,
      ...rest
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
    const enableTime = picker === 'date' && Boolean(showTime);
    const resolvedFormat = formatProp ?? getDefaultFormat(picker, enableTime);
    const resolvedPlaceholder = placeholder ?? locale.DatePicker.placeholder;

    const panelId = useId();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const inputInnerRef = useRef<HTMLInputElement | null>(null);

    const isValueControlled = value !== undefined;
    const [internalDate, setInternalDate] = useState<Date | null>(() =>
      normalizeDateValue(defaultValue, resolvedFormat, enableTime),
    );
    const currentDate = useMemo(
      () =>
        isValueControlled
          ? normalizeDateValue(value, resolvedFormat, enableTime)
          : internalDate,
      [isValueControlled, value, resolvedFormat, enableTime, internalDate],
    );

    const normalizedMinDate = useMemo(
      () => normalizeDateValue(minDate, resolvedFormat),
      [minDate, resolvedFormat],
    );
    const normalizedMaxDate = useMemo(
      () => normalizeDateValue(maxDate, resolvedFormat),
      [maxDate, resolvedFormat],
    );

    const disableOptions = useMemo(
      () => ({
        minDate: normalizedMinDate,
        maxDate: normalizedMaxDate,
        disabledDate,
      }),
      [normalizedMinDate, normalizedMaxDate, disabledDate],
    );

    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const currentOpen =
      disabled || readOnly
        ? false
        : isOpenControlled
          ? Boolean(controlledOpen)
          : internalOpen;

    const now = getToday();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();
    const today = useMemo(
      () => new Date(todayYear, todayMonth, todayDay),
      [todayYear, todayMonth, todayDay],
    );

    const initialAnchor = currentDate ?? today;
    const [viewDate, setViewDate] = useState(() => ({
      year: initialAnchor.getFullYear(),
      month: initialAnchor.getMonth(),
    }));
    const { year: viewYear, month: viewMonth } = viewDate;

    // 面板内部视图模式（支持顶部点击年份/月份按钮快速切入 12年/12月 视图）
    const [panelMode, setPanelMode] = useState<DatePickerMode>(picker);
    const [yearReturnMode, setYearReturnMode] =
      useState<DatePickerMode>(picker);

    // 键盘导航焦点日期（date 视图）
    const [focusedDate, setFocusedDate] = useState<Date>(
      () => currentDate ?? today,
    );
    // showTime 暂存日期时间
    const [pendingDate, setPendingDate] = useState<Date>(
      () => currentDate ?? cloneDateWithTime(new Date()),
    );

    const [isTyping, setIsTyping] = useState(false);
    const [draftText, setDraftText] = useState('');

    // 当外部 picker prop 变化且面板关闭时同步 panelMode
    useEffect(() => {
      if (!currentOpen) {
        setPanelMode(picker);
        setYearReturnMode(picker);
      }
    }, [picker, currentOpen]);

    const formattedValue = useMemo(
      () => formatDate(currentDate, resolvedFormat),
      [currentDate, resolvedFormat],
    );
    const displayText = isTyping ? draftText : formattedValue;

    // Portal 防裁切定位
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

    const syncViewToDate = useCallback(
      (target: Date | null) => {
        const anchor = target ?? today;
        setViewDate({
          year: anchor.getFullYear(),
          month: anchor.getMonth(),
        });
        setFocusedDate(anchor);
        setPendingDate(
          target ? cloneDateWithTime(target) : cloneDateWithTime(new Date()),
        );
      },
      [today],
    );

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && (disabled || readOnly)) return;
        if (nextOpen) {
          syncViewToDate(currentDate);
          setPanelMode(picker);
          setYearReturnMode(picker);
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
        syncViewToDate,
        currentDate,
        picker,
        isOpenControlled,
        currentOpen,
        onOpenChange,
      ],
    );

    // 点击外部与 ESC 关闭面板（同时识别 trigger 与 Portal 弹层）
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

    const commitDate = useCallback(
      (nextDate: Date | null) => {
        if (!isValueControlled) {
          setInternalDate(nextDate);
        }
        const nextStr = formatDate(nextDate, resolvedFormat);
        setIsTyping(false);
        setDraftText(nextStr);
        onChange?.(nextDate, nextStr);
      },
      [isValueControlled, resolvedFormat, onChange],
    );

    const checkDisabled = useCallback(
      (date: Date) => isDateDisabled(date, disableOptions),
      [disableOptions],
    );

    // 聚焦到指定日期对应的单元格按钮
    const focusCellByDate = useCallback((target: Date) => {
      const key = formatDate(target, 'YYYY-MM-DD');
      const focusNow = () => {
        const btn = panelRef.current?.querySelector<HTMLButtonElement>(
          `button[data-date="${key}"]`,
        );
        btn?.focus({ preventScroll: true });
      };
      if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        window.requestAnimationFrame(focusNow);
      } else {
        focusNow();
      }
    }, []);

    // 选中日历单元格
    const handleSelectDateCell = useCallback(
      (date: Date) => {
        if (disabled || readOnly || checkDisabled(date)) return;
        setFocusedDate(date);
        if (enableTime) {
          const merged = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            pendingDate.getHours(),
            pendingDate.getMinutes(),
            pendingDate.getSeconds(),
            0,
          );
          setPendingDate(merged);
          return;
        }
        commitDate(date);
        setOpen(false);
      },
      [
        disabled,
        readOnly,
        checkDisabled,
        enableTime,
        pendingDate,
        commitDate,
        setOpen,
      ],
    );

    // 选中年份单元格
    const handleSelectYearCell = useCallback(
      (year: number) => {
        if (disabled || readOnly || isYearDisabled(year, disableOptions))
          return;
        if (picker === 'year') {
          commitDate(new Date(year, 0, 1));
          setOpen(false);
          return;
        }
        setViewDate((prev) => ({ year, month: prev.month }));
        setPanelMode(yearReturnMode === 'year' ? picker : yearReturnMode);
      },
      [
        disabled,
        readOnly,
        disableOptions,
        picker,
        commitDate,
        setOpen,
        yearReturnMode,
      ],
    );

    // 选中月份单元格
    const handleSelectMonthCell = useCallback(
      (month: number) => {
        if (
          disabled ||
          readOnly ||
          isMonthDisabled(viewYear, month, disableOptions)
        ) {
          return;
        }
        if (picker === 'month') {
          commitDate(new Date(viewYear, month, 1));
          setOpen(false);
          return;
        }
        setViewDate({ year: viewYear, month });
        setPanelMode('date');
      },
      [
        disabled,
        readOnly,
        viewYear,
        disableOptions,
        picker,
        commitDate,
        setOpen,
      ],
    );

    // 选中季度单元格
    const handleSelectQuarterCell = useCallback(
      (quarter: number) => {
        if (
          disabled ||
          readOnly ||
          isQuarterDisabled(viewYear, quarter, disableOptions)
        ) {
          return;
        }
        const startMonth = (quarter - 1) * 3;
        commitDate(new Date(viewYear, startMonth, 1));
        setOpen(false);
      },
      [disabled, readOnly, viewYear, disableOptions, commitDate, setOpen],
    );

    const isTodayDisabled = disabled || readOnly || checkDisabled(today);

    const handleSelectToday = useCallback(() => {
      if (isTodayDisabled) return;
      commitDate(today);
      setOpen(false);
    }, [isTodayDisabled, commitDate, today, setOpen]);

    const handleSelectNow = useCallback(() => {
      if (isTodayDisabled) return;
      const currentMoment = cloneDateWithTime(new Date());
      setPendingDate(currentMoment);
      commitDate(currentMoment);
      setOpen(false);
    }, [isTodayDisabled, commitDate, setOpen]);

    const handleConfirmTime = useCallback(() => {
      if (disabled || readOnly || checkDisabled(pendingDate)) return;
      commitDate(cloneDateWithTime(pendingDate));
      setOpen(false);
    }, [disabled, readOnly, checkDisabled, pendingDate, commitDate, setOpen]);

    const handleSelectPreset = useCallback(
      (preset: DatePickerPreset) => {
        if (disabled || readOnly) return;
        const raw =
          typeof preset.value === 'function' ? preset.value() : preset.value;
        const normalized = normalizeDateValue(raw, resolvedFormat, enableTime);
        if (!normalized || checkDisabled(normalized)) return;
        setPendingDate(cloneDateWithTime(normalized));
        commitDate(normalized);
        setOpen(false);
      },
      [
        disabled,
        readOnly,
        resolvedFormat,
        enableTime,
        checkDisabled,
        commitDate,
        setOpen,
      ],
    );

    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled || readOnly) return;
        commitDate(null);
      },
      [disabled, readOnly, commitDate],
    );

    const handleShiftMonth = useCallback((deltaMonths: number) => {
      setViewDate((prev) => shiftViewMonth(prev.year, prev.month, deltaMonths));
    }, []);

    // 更新 showTime 的时/分/秒
    const handleTimePartChange = useCallback(
      (part: 'hour' | 'minute' | 'second', val: number) => {
        setPendingDate((prev) => {
          const next = cloneDateWithTime(prev);
          if (part === 'hour') next.setHours(val);
          else if (part === 'minute') next.setMinutes(val);
          else next.setSeconds(val);
          return next;
        });
      },
      [],
    );

    // 日期网格键盘导航（方向键 / PageUp / PageDown / Enter / Escape）
    const handleGridKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (panelMode !== 'date') return;
        let nextFocused: Date | null = null;
        if (e.key === 'ArrowLeft') {
          nextFocused = addDays(focusedDate, -1);
        } else if (e.key === 'ArrowRight') {
          nextFocused = addDays(focusedDate, 1);
        } else if (e.key === 'ArrowUp') {
          nextFocused = addDays(focusedDate, -7);
        } else if (e.key === 'ArrowDown') {
          nextFocused = addDays(focusedDate, 7);
        } else if (e.key === 'PageUp') {
          const shifted = shiftViewMonth(
            focusedDate.getFullYear(),
            focusedDate.getMonth(),
            -1,
          );
          const maxD = new Date(shifted.year, shifted.month + 1, 0).getDate();
          nextFocused = new Date(
            shifted.year,
            shifted.month,
            Math.min(focusedDate.getDate(), maxD),
          );
        } else if (e.key === 'PageDown') {
          const shifted = shiftViewMonth(
            focusedDate.getFullYear(),
            focusedDate.getMonth(),
            1,
          );
          const maxD = new Date(shifted.year, shifted.month + 1, 0).getDate();
          nextFocused = new Date(
            shifted.year,
            shifted.month,
            Math.min(focusedDate.getDate(), maxD),
          );
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleSelectDateCell(focusedDate);
          return;
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setOpen(false);
          inputInnerRef.current?.focus();
          return;
        } else {
          return;
        }

        if (nextFocused) {
          e.preventDefault();
          setFocusedDate(nextFocused);
          if (
            nextFocused.getFullYear() !== viewYear ||
            nextFocused.getMonth() !== viewMonth
          ) {
            setViewDate({
              year: nextFocused.getFullYear(),
              month: nextFocused.getMonth(),
            });
          }
          focusCellByDate(nextFocused);
        }
      },
      [
        panelMode,
        focusedDate,
        handleSelectDateCell,
        setOpen,
        viewYear,
        viewMonth,
        focusCellByDate,
      ],
    );

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled || readOnly) return;
        const text = e.target.value;
        setIsTyping(true);
        setDraftText(text);

        if (text.trim() === '') {
          commitDate(null);
          setIsTyping(true);
          setDraftText('');
          return;
        }

        const parsed = normalizeDateValue(text, resolvedFormat, enableTime);
        if (parsed && !checkDisabled(parsed)) {
          setViewDate({
            year: parsed.getFullYear(),
            month: parsed.getMonth(),
          });
          setFocusedDate(parsed);
          if (enableTime) {
            setPendingDate(cloneDateWithTime(parsed));
          }
        }
      },
      [
        disabled,
        readOnly,
        resolvedFormat,
        enableTime,
        checkDisabled,
        commitDate,
      ],
    );

    const finalizeTyping = useCallback(() => {
      if (!isTyping) return;
      const trimmed = draftText.trim();
      if (trimmed === '') {
        if (currentDate !== null) {
          commitDate(null);
        } else {
          setIsTyping(false);
        }
        return;
      }
      const parsed = normalizeDateValue(trimmed, resolvedFormat, enableTime);
      if (parsed && !checkDisabled(parsed)) {
        const changed = enableTime
          ? !currentDate || parsed.getTime() !== currentDate.getTime()
          : !isSameDay(parsed, currentDate);
        if (changed) {
          commitDate(parsed);
        } else {
          setIsTyping(false);
        }
      } else {
        setIsTyping(false);
      }
    }, [
      isTyping,
      draftText,
      currentDate,
      resolvedFormat,
      enableTime,
      checkDisabled,
      commitDate,
    ]);

    const handleInputClick = useCallback(
      (e: React.MouseEvent<HTMLInputElement>) => {
        if (!disabled && !readOnly) {
          setOpen(true);
        }
        onClick?.(e);
      },
      [disabled, readOnly, setOpen, onClick],
    );

    const handleInputFocus = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        onFocus?.(e);
      },
      [onFocus],
    );

    const handleInputBlur = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        finalizeTyping();
        onBlur?.(e);
      },
      [finalizeTyping, onBlur],
    );

    const handleInputKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!disabled && !readOnly) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!currentOpen) {
              setOpen(true);
            } else if (panelMode === 'date') {
              focusCellByDate(focusedDate);
            }
          } else if (e.key === 'Enter') {
            if (!currentOpen) {
              e.preventDefault();
              setOpen(true);
            } else if (isTyping) {
              e.preventDefault();
              finalizeTyping();
              setOpen(false);
            }
          } else if (e.key === 'Escape' && currentOpen) {
            e.preventDefault();
            setOpen(false);
          }
        }
        onKeyDown?.(e);
      },
      [
        disabled,
        readOnly,
        currentOpen,
        setOpen,
        panelMode,
        focusCellByDate,
        focusedDate,
        isTyping,
        finalizeTyping,
        onKeyDown,
      ],
    );

    const calendarCells = useMemo(
      () => buildCalendarGrid(viewYear, viewMonth, today),
      [viewYear, viewMonth, today],
    );

    const yearGrid = useMemo(
      () => buildYearGrid(viewYear, todayYear),
      [viewYear, todayYear],
    );

    const yearLabel = formatLocaleMessage(locale.DatePicker.yearFormat, {
      year: viewYear,
    });
    const monthLabel =
      locale.DatePicker.months[viewMonth] ?? `${viewMonth + 1}`;

    const showClearBtn =
      allowClear && !disabled && !readOnly && currentDate !== null;

    const activeDateForHighlight = enableTime ? pendingDate : currentDate;

    const rootCls = classNames(
      prefixCls('date-picker'),
      prefixCls(`date-picker-${resolvedSize}`),
      mergedStatus && prefixCls(`date-picker-${mergedStatus}`),
      currentOpen && prefixCls('date-picker-open'),
      disabled && prefixCls('date-picker-disabled'),
      readOnly && prefixCls('date-picker-readonly'),
      enableTime && prefixCls('date-picker-has-time'),
      className,
    );

    // 面板头部标题区（可点击年份/月份按钮切入对应面板）
    const renderHeaderTitle = () => {
      if (panelMode === 'year') {
        return (
          <span className={prefixCls('date-picker-header-title')}>
            {yearGrid.startYear} - {yearGrid.endYear}
          </span>
        );
      }

      if (panelMode === 'month' || panelMode === 'quarter') {
        return (
          <button
            type="button"
            className={prefixCls('date-picker-header-btn')}
            aria-label={locale.DatePicker.selectYear}
            onClick={() => {
              setYearReturnMode(panelMode);
              setPanelMode('year');
            }}
          >
            {yearLabel}
          </button>
        );
      }

      const yearBtn = (
        <button
          type="button"
          className={prefixCls('date-picker-header-btn')}
          aria-label={locale.DatePicker.selectYear}
          onClick={() => {
            setYearReturnMode('date');
            setPanelMode('year');
          }}
        >
          {yearLabel}
        </button>
      );

      const monthBtn = (
        <button
          type="button"
          className={prefixCls('date-picker-header-btn')}
          aria-label={locale.DatePicker.selectMonth}
          onClick={() => setPanelMode('month')}
        >
          {monthLabel}
        </button>
      );

      return (
        <span className={prefixCls('date-picker-header-btns')}>
          {locale.locale === 'en-US' ? (
            <>
              {monthBtn}
              {yearBtn}
            </>
          ) : (
            <>
              {yearBtn}
              {monthBtn}
            </>
          )}
        </span>
      );
    };

    // 渲染时间三列（showTime 模式）
    const renderTimeColumns = () => {
      const selH = pendingDate.getHours();
      const selM = pendingDate.getMinutes();
      const selS = pendingDate.getSeconds();

      return (
        <div
          className={prefixCls('date-picker-time-panel')}
          aria-label={locale.timePicker.panelAriaLabel}
        >
          <div className={prefixCls('date-picker-time-header')}>
            {pad2(selH)}:{pad2(selM)}:{pad2(selS)}
          </div>
          <div className={prefixCls('date-picker-time-columns')}>
            <div
              className={prefixCls('date-picker-time-column')}
              aria-label={locale.timePicker.hour}
            >
              {HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  className={classNames(
                    prefixCls('date-picker-time-cell'),
                    h === selH && prefixCls('date-picker-time-cell-selected'),
                  )}
                  aria-label={`${locale.timePicker.hour} ${pad2(h)}`}
                  aria-pressed={h === selH}
                  onClick={() => handleTimePartChange('hour', h)}
                >
                  {pad2(h)}
                </button>
              ))}
            </div>
            <div
              className={prefixCls('date-picker-time-column')}
              aria-label={locale.timePicker.minute}
            >
              {MINUTES_SECONDS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={classNames(
                    prefixCls('date-picker-time-cell'),
                    m === selM && prefixCls('date-picker-time-cell-selected'),
                  )}
                  aria-label={`${locale.timePicker.minute} ${pad2(m)}`}
                  aria-pressed={m === selM}
                  onClick={() => handleTimePartChange('minute', m)}
                >
                  {pad2(m)}
                </button>
              ))}
            </div>
            <div
              className={prefixCls('date-picker-time-column')}
              aria-label={locale.timePicker.second}
            >
              {MINUTES_SECONDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={classNames(
                    prefixCls('date-picker-time-cell'),
                    s === selS && prefixCls('date-picker-time-cell-selected'),
                  )}
                  aria-label={`${locale.timePicker.second} ${pad2(s)}`}
                  aria-pressed={s === selS}
                  onClick={() => handleTimePartChange('second', s)}
                >
                  {pad2(s)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    };

    const panelNode = currentOpen
      ? renderOverlayPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={locale.DatePicker.panelAriaLabel}
            className={classNames(
              prefixCls('date-picker-panel'),
              enableTime && prefixCls('date-picker-panel-with-time'),
              presets &&
                presets.length > 0 &&
                prefixCls('date-picker-panel-with-presets'),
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

              <div className={prefixCls('date-picker-panel-main')}>
                <div className={prefixCls('date-picker-panel-content')}>
                  <div className={prefixCls('date-picker-calendar-side')}>
                    <div className={prefixCls('date-picker-header')}>
                      <div className={prefixCls('date-picker-header-group')}>
                        <button
                          type="button"
                          className={prefixCls('date-picker-nav-btn')}
                          aria-label={locale.DatePicker.prevYearAriaLabel}
                          onClick={() =>
                            handleShiftMonth(panelMode === 'year' ? -144 : -12)
                          }
                        >
                          <DoubleLeft size={14} />
                        </button>
                        {panelMode === 'date' && (
                          <button
                            type="button"
                            className={prefixCls('date-picker-nav-btn')}
                            aria-label={locale.DatePicker.prevMonthAriaLabel}
                            onClick={() => handleShiftMonth(-1)}
                          >
                            <ChevronLeft size={14} />
                          </button>
                        )}
                      </div>

                      {renderHeaderTitle()}

                      <div className={prefixCls('date-picker-header-group')}>
                        {panelMode === 'date' && (
                          <button
                            type="button"
                            className={prefixCls('date-picker-nav-btn')}
                            aria-label={locale.DatePicker.nextMonthAriaLabel}
                            onClick={() => handleShiftMonth(1)}
                          >
                            <ChevronRight size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className={prefixCls('date-picker-nav-btn')}
                          aria-label={locale.DatePicker.nextYearAriaLabel}
                          onClick={() =>
                            handleShiftMonth(panelMode === 'year' ? 144 : 12)
                          }
                        >
                          <DoubleRight size={14} />
                        </button>
                      </div>
                    </div>

                    <div className={prefixCls('date-picker-body')}>
                      {panelMode === 'year' && (
                        <div className={prefixCls('date-picker-panel-grid')}>
                          {yearGrid.cells.map((cell) => {
                            const yearDisabled = isYearDisabled(
                              cell.year,
                              disableOptions,
                            );
                            const selected =
                              activeDateForHighlight !== null &&
                              isSameYear(
                                activeDateForHighlight,
                                new Date(cell.year, 0, 1),
                              );
                            return (
                              <button
                                key={cell.year}
                                type="button"
                                disabled={yearDisabled}
                                aria-pressed={selected}
                                className={classNames(
                                  prefixCls('date-picker-grid-cell'),
                                  cell.isCurrentYear &&
                                    prefixCls('date-picker-cell-today'),
                                  selected &&
                                    prefixCls('date-picker-cell-selected'),
                                  yearDisabled &&
                                    prefixCls('date-picker-cell-disabled'),
                                )}
                                onClick={() => handleSelectYearCell(cell.year)}
                              >
                                {cell.year}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {panelMode === 'month' && (
                        <div className={prefixCls('date-picker-panel-grid')}>
                          {locale.DatePicker.months.map((label, mIdx) => {
                            const monthDisabled = isMonthDisabled(
                              viewYear,
                              mIdx,
                              disableOptions,
                            );
                            const selected =
                              activeDateForHighlight !== null &&
                              isSameMonth(
                                activeDateForHighlight,
                                new Date(viewYear, mIdx, 1),
                              );
                            const isCurrentMonth =
                              viewYear === todayYear && mIdx === todayMonth;
                            return (
                              <button
                                key={label}
                                type="button"
                                disabled={monthDisabled}
                                aria-pressed={selected}
                                className={classNames(
                                  prefixCls('date-picker-grid-cell'),
                                  isCurrentMonth &&
                                    prefixCls('date-picker-cell-today'),
                                  selected &&
                                    prefixCls('date-picker-cell-selected'),
                                  monthDisabled &&
                                    prefixCls('date-picker-cell-disabled'),
                                )}
                                onClick={() => handleSelectMonthCell(mIdx)}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {panelMode === 'quarter' && (
                        <div className={prefixCls('date-picker-quarter-grid')}>
                          {QUARTERS.map((q) => {
                            const quarterDisabled = isQuarterDisabled(
                              viewYear,
                              q,
                              disableOptions,
                            );
                            const sampleDate = new Date(
                              viewYear,
                              (q - 1) * 3,
                              1,
                            );
                            const selected =
                              activeDateForHighlight !== null &&
                              isSameQuarter(activeDateForHighlight, sampleDate);
                            const isCurrentQuarter =
                              viewYear === todayYear && getQuarter(today) === q;
                            return (
                              <button
                                key={q}
                                type="button"
                                disabled={quarterDisabled}
                                aria-pressed={selected}
                                className={classNames(
                                  prefixCls('date-picker-grid-cell'),
                                  isCurrentQuarter &&
                                    prefixCls('date-picker-cell-today'),
                                  selected &&
                                    prefixCls('date-picker-cell-selected'),
                                  quarterDisabled &&
                                    prefixCls('date-picker-cell-disabled'),
                                )}
                                onClick={() => handleSelectQuarterCell(q)}
                              >
                                Q{q}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {panelMode === 'date' && (
                        <>
                          <div
                            className={prefixCls('date-picker-weekdays')}
                            aria-hidden="true"
                          >
                            {locale.DatePicker.weekdays.map((wd) => (
                              <span
                                key={wd}
                                className={prefixCls('date-picker-weekday')}
                              >
                                {wd}
                              </span>
                            ))}
                          </div>

                          <div
                            className={prefixCls('date-picker-grid')}
                            role="grid"
                            onKeyDown={handleGridKeyDown}
                          >
                            {calendarCells.map((cell) => {
                              const selected = isSameDay(
                                cell.date,
                                activeDateForHighlight,
                              );
                              const focused = isSameDay(cell.date, focusedDate);
                              const cellDisabled = checkDisabled(cell.date);
                              const cellCls = classNames(
                                prefixCls('date-picker-cell'),
                                !cell.isCurrentMonth &&
                                  prefixCls('date-picker-cell-other-month'),
                                cell.isToday &&
                                  prefixCls('date-picker-cell-today'),
                                focused &&
                                  prefixCls('date-picker-cell-focused'),
                                selected &&
                                  prefixCls('date-picker-cell-selected'),
                                cellDisabled &&
                                  prefixCls('date-picker-cell-disabled'),
                              );

                              return (
                                <button
                                  key={cell.key}
                                  type="button"
                                  data-date={cell.key}
                                  tabIndex={focused ? 0 : -1}
                                  className={cellCls}
                                  disabled={cellDisabled}
                                  aria-pressed={selected}
                                  aria-label={formatDate(
                                    cell.date,
                                    enableTime ? 'YYYY-MM-DD' : resolvedFormat,
                                  )}
                                  onClick={() =>
                                    handleSelectDateCell(cell.date)
                                  }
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

                  {enableTime && panelMode === 'date' && renderTimeColumns()}
                </div>

                {enableTime && panelMode === 'date' ? (
                  <div
                    className={classNames(
                      prefixCls('date-picker-footer'),
                      prefixCls('date-picker-footer-time'),
                    )}
                  >
                    <button
                      type="button"
                      className={prefixCls('date-picker-today-btn')}
                      disabled={isTodayDisabled}
                      onClick={handleSelectNow}
                    >
                      {locale.DatePicker.now}
                    </button>
                    <button
                      type="button"
                      className={prefixCls('date-picker-ok-btn')}
                      disabled={checkDisabled(pendingDate)}
                      onClick={handleConfirmTime}
                    >
                      {locale.DatePicker.ok}
                    </button>
                  </div>
                ) : (
                  showToday &&
                  picker === 'date' &&
                  panelMode === 'date' && (
                    <div className={prefixCls('date-picker-footer')}>
                      <button
                        type="button"
                        className={prefixCls('date-picker-today-btn')}
                        disabled={isTodayDisabled}
                        onClick={handleSelectToday}
                      >
                        {locale.DatePicker.today}
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>,
          resolvedPopupContainer,
        )
      : null;

    return (
      <div ref={wrapperRef} className={rootCls} style={style}>
        <div className={prefixCls('date-picker-input-wrap')}>
          <input
            ref={(node) => {
              inputInnerRef.current = node;
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                (
                  ref as React.MutableRefObject<HTMLInputElement | null>
                ).current = node;
              }
            }}
            type="text"
            autoComplete="off"
            className={prefixCls('date-picker-input')}
            value={displayText}
            placeholder={resolvedPlaceholder}
            disabled={disabled}
            readOnly={readOnly}
            aria-haspopup="dialog"
            aria-controls={currentOpen ? panelId : undefined}
            aria-invalid={mergedStatus === 'error' || undefined}
            onClick={handleInputClick}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            {...rest}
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

DatePickerInner.displayName = 'DatePicker';

/** DatePicker 复合组件类型（挂载 RangePicker） */
export type DatePickerComponent = typeof DatePickerInner & {
  RangePicker: typeof RangePicker;
};

export const DatePicker = DatePickerInner as DatePickerComponent;
DatePicker.RangePicker = RangePicker;
