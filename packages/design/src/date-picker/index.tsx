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
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import {
  buildCalendarGrid,
  formatDate,
  getToday,
  isDateDisabled,
  isSameDay,
  normalizeDateValue,
  shiftViewMonth,
} from './utils';
import './index.less';

/** 日期选择器接受的值类型 */
export type DatePickerValue = Date | string | null;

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
   * 日期格式化与解析模板，支持 YYYY / MM / DD
   * @default 'YYYY-MM-DD'
   */
  format?: string;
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
  /** 校验状态 */
  status?: 'error' | 'warning';
  /**
   * 是否展示清除按钮
   * @default true
   */
  allowClear?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否只读 */
  readOnly?: boolean;
  /**
   * 是否在面板底部展示「今天」快捷按钮
   * @default true
   */
  showToday?: boolean;
  /** 日历浮层展开状态（受控） */
  open?: boolean;
  /** 日历浮层展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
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
      size,
      status,
      allowClear = true,
      disabled: disabledProp,
      readOnly = false,
      showToday = true,
      open: controlledOpen,
      onOpenChange,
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
    const formDisabled = useContext(FormDisabledContext);

    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? false;
    const resolvedPlaceholder = placeholder ?? locale.DatePicker.placeholder;

    const panelId = useId();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const inputInnerRef = useRef<HTMLInputElement | null>(null);

    const isValueControlled = value !== undefined;
    const [internalDate, setInternalDate] = useState<Date | null>(() =>
      normalizeDateValue(defaultValue, format),
    );
    const currentDate = useMemo(
      () =>
        isValueControlled ? normalizeDateValue(value, format) : internalDate,
      [isValueControlled, value, format, internalDate],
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
    const currentOpen = isOpenControlled ? controlledOpen : internalOpen;

    const initialAnchor = currentDate ?? getToday();
    const [viewDate, setViewDate] = useState(() => ({
      year: initialAnchor.getFullYear(),
      month: initialAnchor.getMonth(),
    }));
    const { year: viewYear, month: viewMonth } = viewDate;

    const [isTyping, setIsTyping] = useState(false);
    const [draftText, setDraftText] = useState('');

    const formattedValue = useMemo(
      () => formatDate(currentDate, format),
      [currentDate, format],
    );
    const displayText = isTyping ? draftText : formattedValue;

    const syncViewToDate = useCallback((target: Date | null) => {
      const anchor = target ?? getToday();
      setViewDate({
        year: anchor.getFullYear(),
        month: anchor.getMonth(),
      });
    }, []);

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && (disabled || readOnly)) return;
        if (nextOpen) {
          syncViewToDate(currentDate);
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
        isOpenControlled,
        currentOpen,
        onOpenChange,
      ],
    );

    // 点击外部与 ESC 关闭面板
    useEffect(() => {
      if (!currentOpen) return;

      const handleMouseDown = (e: MouseEvent) => {
        if (
          wrapperRef.current &&
          !wrapperRef.current.contains(e.target as Node)
        ) {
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
        setIsTyping(false);
        setDraftText(formatDate(nextDate, format));
        onChange?.(nextDate, formatDate(nextDate, format));
      },
      [isValueControlled, format, onChange],
    );

    const checkDisabled = useCallback(
      (date: Date) =>
        isDateDisabled(date, {
          minDate: normalizedMinDate,
          maxDate: normalizedMaxDate,
          disabledDate,
        }),
      [normalizedMinDate, normalizedMaxDate, disabledDate],
    );

    const handleSelectCell = useCallback(
      (date: Date) => {
        if (disabled || readOnly || checkDisabled(date)) return;
        commitDate(date);
        setOpen(false);
      },
      [disabled, readOnly, checkDisabled, commitDate, setOpen],
    );

    const now = getToday();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();
    const today = useMemo(
      () => new Date(todayYear, todayMonth, todayDay),
      [todayYear, todayMonth, todayDay],
    );
    const isTodayDisabled = disabled || readOnly || checkDisabled(today);

    const handleSelectToday = useCallback(() => {
      if (isTodayDisabled) return;
      commitDate(today);
      setOpen(false);
    }, [isTodayDisabled, commitDate, today, setOpen]);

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

        const parsed = normalizeDateValue(text, format);
        if (parsed && !checkDisabled(parsed)) {
          setViewDate({
            year: parsed.getFullYear(),
            month: parsed.getMonth(),
          });
        }
      },
      [disabled, readOnly, format, checkDisabled, commitDate],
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
      const parsed = normalizeDateValue(trimmed, format);
      if (parsed && !checkDisabled(parsed)) {
        if (!isSameDay(parsed, currentDate)) {
          commitDate(parsed);
        } else {
          setIsTyping(false);
        }
      } else {
        setIsTyping(false);
      }
    }, [isTyping, draftText, currentDate, format, checkDisabled, commitDate]);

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
            if (!currentOpen) setOpen(true);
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
        isTyping,
        finalizeTyping,
        onKeyDown,
      ],
    );

    const calendarCells = useMemo(
      () => buildCalendarGrid(viewYear, viewMonth, today),
      [viewYear, viewMonth, today],
    );

    const yearLabel = formatLocaleMessage(locale.DatePicker.yearFormat, {
      year: viewYear,
    });
    const monthLabel =
      locale.DatePicker.months[viewMonth] ?? `${viewMonth + 1}`;
    const headerTitle =
      locale.locale === 'en-US'
        ? `${monthLabel} ${yearLabel}`
        : `${yearLabel} ${monthLabel}`;

    const showClearBtn =
      allowClear && !disabled && !readOnly && currentDate !== null;

    const rootCls = classNames(
      prefixCls('date-picker'),
      prefixCls(`date-picker-${resolvedSize}`),
      status && prefixCls(`date-picker-${status}`),
      currentOpen && prefixCls('date-picker-open'),
      disabled && prefixCls('date-picker-disabled'),
      readOnly && prefixCls('date-picker-readonly'),
      className,
    );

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
            aria-invalid={status === 'error' || undefined}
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

        {currentOpen && (
          <div
            id={panelId}
            role="dialog"
            aria-label={locale.DatePicker.panelAriaLabel}
            className={prefixCls('date-picker-panel')}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className={prefixCls('date-picker-header')}>
              <div className={prefixCls('date-picker-header-group')}>
                <button
                  type="button"
                  className={prefixCls('date-picker-nav-btn')}
                  aria-label={locale.DatePicker.prevYearAriaLabel}
                  onClick={() => handleShiftMonth(-12)}
                >
                  <DoubleLeft size={14} />
                </button>
                <button
                  type="button"
                  className={prefixCls('date-picker-nav-btn')}
                  aria-label={locale.DatePicker.prevMonthAriaLabel}
                  onClick={() => handleShiftMonth(-1)}
                >
                  <ChevronLeft size={14} />
                </button>
              </div>

              <span className={prefixCls('date-picker-header-title')}>
                {headerTitle}
              </span>

              <div className={prefixCls('date-picker-header-group')}>
                <button
                  type="button"
                  className={prefixCls('date-picker-nav-btn')}
                  aria-label={locale.DatePicker.nextMonthAriaLabel}
                  onClick={() => handleShiftMonth(1)}
                >
                  <ChevronRight size={14} />
                </button>
                <button
                  type="button"
                  className={prefixCls('date-picker-nav-btn')}
                  aria-label={locale.DatePicker.nextYearAriaLabel}
                  onClick={() => handleShiftMonth(12)}
                >
                  <DoubleRight size={14} />
                </button>
              </div>
            </div>

            <div className={prefixCls('date-picker-body')}>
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

              <div className={prefixCls('date-picker-grid')}>
                {calendarCells.map((cell) => {
                  const selected = isSameDay(cell.date, currentDate);
                  const cellDisabled = checkDisabled(cell.date);
                  const cellCls = classNames(
                    prefixCls('date-picker-cell'),
                    !cell.isCurrentMonth &&
                      prefixCls('date-picker-cell-other-month'),
                    cell.isToday && prefixCls('date-picker-cell-today'),
                    selected && prefixCls('date-picker-cell-selected'),
                    cellDisabled && prefixCls('date-picker-cell-disabled'),
                  );

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className={cellCls}
                      disabled={cellDisabled}
                      aria-pressed={selected}
                      aria-label={formatDate(cell.date, format)}
                      onClick={() => handleSelectCell(cell.date)}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>

            {showToday && (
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
            )}
          </div>
        )}
      </div>
    );
  },
);

DatePicker.displayName = 'DatePicker';
