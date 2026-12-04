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
import { Clock, Close } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import { useComponentSize, usePopupContainer } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
} from '../_utils/overlay';
import {
  findFirstEnabledOption,
  formatTimeValue,
  generate12HourOptions,
  generateStepOptions,
  getDisabledTimeSets,
  getNowTime,
  hasMinuteUnit,
  hasSecondUnit,
  is12HourMode,
  isTimeDisabled,
  pad2,
  parseTimeString,
  resolveEffectiveFormat,
  to12Hour,
  to24Hour,
  type DisabledTimeConfig,
  type ParsedTime,
  type TimePeriod,
} from './utils';
import './index.less';

/** 时间选择器值类型 */
export type TimePickerValue = string | null;

/** TimePicker 时间选择器组件属性 */
export interface TimePickerProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size'
> {
  /** 当前选中时间（受控），如 `'14:30:00'` 或 `'14:30'` */
  value?: TimePickerValue;
  /** 默认选中时间（非受控） */
  defaultValue?: TimePickerValue;
  /** 时间变化回调（清空时参数为 `null`） */
  onChange?: (timeString: string | null) => void;
  /**
   * 时间展示与解析格式，支持 `'HH:mm:ss'` / `'HH:mm'` / `'hh:mm:ss'` / `'hh:mm:ss A'`
   * @default 'HH:mm:ss'
   */
  format?: string;
  /**
   * 是否使用 12 小时制（开启后附带 AM/PM 时段列）
   * @default false
   */
  use12Hours?: boolean;
  /**
   * 小时选项步长
   * @default 1
   */
  hourStep?: number;
  /**
   * 分钟选项步长
   * @default 1
   */
  minuteStep?: number;
  /**
   * 秒选项步长
   * @default 1
   */
  secondStep?: number;
  /** 不可选择时间配置回调 */
  disabledTime?: () => DisabledTimeConfig;
  /** 占位提示文案（缺省读取当前语言包） */
  placeholder?: string;
  /**
   * 是否显示清除按钮
   * @default true
   */
  allowClear?: boolean;
  /**
   * 是否在面板底部显示「此刻」快捷按钮
   * @default true
   */
  showNow?: boolean;
  /**
   * 控件尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: 'default' | 'error' | 'warning';
  /** 是否禁用（缺省继承 FormDisabledContext） */
  disabled?: boolean;
  /** 是否只读 */
  readOnly?: boolean;
  /** 弹层展开状态（受控） */
  open?: boolean;
  /** 弹层展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 自定义浮层挂载容器（优先级高于 ConfigProvider.getPopupContainer） */
  getPopupContainer?: (triggerNode?: HTMLElement) => HTMLElement;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

export const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      format,
      use12Hours = false,
      hourStep = 1,
      minuteStep = 1,
      secondStep = 1,
      disabledTime,
      placeholder,
      allowClear = true,
      showNow = true,
      size,
      status,
      disabled: disabledProp,
      readOnly = false,
      open: controlledOpen,
      onOpenChange,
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
    const resolvedStatus = resolveControlStatus(status, formItemStatus.status);
    const resolvedPlaceholder = placeholder ?? locale.timePicker.placeholder;
    const effectiveFormat = resolveEffectiveFormat(format, use12Hours);
    const is12h = is12HourMode(effectiveFormat, use12Hours);
    const showMinutes = hasMinuteUnit(effectiveFormat);
    const showSeconds = hasSecondUnit(effectiveFormat);

    const panelId = useId();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);

    const isValueControlled = value !== undefined;
    const [internalTime, setInternalTime] = useState<ParsedTime | null>(() =>
      parseTimeString(defaultValue, effectiveFormat, is12h),
    );
    const currentTime = useMemo(
      () =>
        isValueControlled
          ? parseTimeString(value, effectiveFormat, is12h)
          : internalTime,
      [isValueControlled, value, effectiveFormat, is12h, internalTime],
    );

    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(false);
    const currentOpen = isOpenControlled ? controlledOpen : internalOpen;

    const [isTyping, setIsTyping] = useState(false);
    const [draftText, setDraftText] = useState('');

    const formattedValue = useMemo(
      () => formatTimeValue(currentTime, effectiveFormat, is12h),
      [currentTime, effectiveFormat, is12h],
    );
    const displayText = isTyping ? draftText : formattedValue;

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && (disabled || readOnly)) return;
        if (!isOpenControlled) {
          setInternalOpen(nextOpen);
        }
        if (nextOpen !== currentOpen) {
          onOpenChange?.(nextOpen);
        }
      },
      [disabled, readOnly, isOpenControlled, currentOpen, onOpenChange],
    );

    useOverlayEffects(currentOpen, true, false, () => setOpen(false));

    // 点击触发器与 Portal 弹层外部时关闭面板
    useEffect(() => {
      if (!currentOpen) return undefined;
      const handleMouseDown = (e: MouseEvent) => {
        const target = e.target as Node;
        const inTrigger = wrapperRef.current?.contains(target) ?? false;
        const inPopup = popupRef.current?.contains(target) ?? false;
        if (!inTrigger && !inPopup) {
          setOpen(false);
        }
      };
      document.addEventListener('mousedown', handleMouseDown);
      return () => {
        document.removeEventListener('mousedown', handleMouseDown);
      };
    }, [currentOpen, setOpen]);

    const { style: overlayStyle, actualPlacement } = useAnchoredOverlay({
      open: currentOpen,
      triggerRef: wrapperRef,
      popupRef,
      placement: 'bottomLeft',
      gap: 6,
    });

    const commitTime = useCallback(
      (nextTime: ParsedTime | null) => {
        if (!isValueControlled) {
          setInternalTime(nextTime);
        }
        const formatted = nextTime
          ? formatTimeValue(nextTime, effectiveFormat, is12h)
          : null;
        setIsTyping(false);
        setDraftText(formatted ?? '');
        onChange?.(formatted);
      },
      [isValueControlled, effectiveFormat, is12h, onChange],
    );

    const activeHour = currentTime?.hour ?? 0;
    const activeMinute = currentTime?.minute ?? 0;
    const activeSecond = currentTime?.second ?? 0;
    const { hour12: activeHour12, period: activePeriod } = to12Hour(activeHour);

    const hourOptions24 = useMemo(
      () => generateStepOptions(24, hourStep),
      [hourStep],
    );
    const hourOptions12 = useMemo(
      () => generate12HourOptions(hourStep),
      [hourStep],
    );
    const minuteOptions = useMemo(
      () => generateStepOptions(60, minuteStep),
      [minuteStep],
    );
    const secondOptions = useMemo(
      () => generateStepOptions(60, secondStep),
      [secondStep],
    );

    const disabledSets = useMemo(
      () => getDisabledTimeSets(disabledTime, activeHour, activeMinute),
      [disabledTime, activeHour, activeMinute],
    );

    const handleSelectHour24 = useCallback(
      (nextHour: number) => {
        if (disabled || readOnly || disabledSets.hours.has(nextHour)) return;
        const nextSets = getDisabledTimeSets(
          disabledTime,
          nextHour,
          activeMinute,
        );
        const safeMinute = nextSets.minutes.has(activeMinute)
          ? findFirstEnabledOption(minuteOptions, nextSets.minutes, 0)
          : activeMinute;
        const secSets = getDisabledTimeSets(disabledTime, nextHour, safeMinute);
        const safeSecond = secSets.seconds.has(activeSecond)
          ? findFirstEnabledOption(secondOptions, secSets.seconds, 0)
          : activeSecond;
        commitTime({ hour: nextHour, minute: safeMinute, second: safeSecond });
      },
      [
        disabled,
        readOnly,
        disabledSets.hours,
        disabledTime,
        activeMinute,
        activeSecond,
        minuteOptions,
        secondOptions,
        commitTime,
      ],
    );

    const handleSelectMinute = useCallback(
      (nextMinute: number) => {
        if (disabled || readOnly || disabledSets.minutes.has(nextMinute))
          return;
        const safeHour = disabledSets.hours.has(activeHour)
          ? findFirstEnabledOption(hourOptions24, disabledSets.hours, 0)
          : activeHour;
        const secSets = getDisabledTimeSets(disabledTime, safeHour, nextMinute);
        const safeSecond = secSets.seconds.has(activeSecond)
          ? findFirstEnabledOption(secondOptions, secSets.seconds, 0)
          : activeSecond;
        commitTime({ hour: safeHour, minute: nextMinute, second: safeSecond });
      },
      [
        disabled,
        readOnly,
        disabledSets.minutes,
        disabledSets.hours,
        activeHour,
        hourOptions24,
        disabledTime,
        activeSecond,
        secondOptions,
        commitTime,
      ],
    );

    const handleSelectSecond = useCallback(
      (nextSecond: number) => {
        if (disabled || readOnly || disabledSets.seconds.has(nextSecond))
          return;
        const safeHour = disabledSets.hours.has(activeHour)
          ? findFirstEnabledOption(hourOptions24, disabledSets.hours, 0)
          : activeHour;
        const minSets = getDisabledTimeSets(
          disabledTime,
          safeHour,
          activeMinute,
        );
        const safeMinute = minSets.minutes.has(activeMinute)
          ? findFirstEnabledOption(minuteOptions, minSets.minutes, 0)
          : activeMinute;
        commitTime({ hour: safeHour, minute: safeMinute, second: nextSecond });
      },
      [
        disabled,
        readOnly,
        disabledSets.seconds,
        disabledSets.hours,
        activeHour,
        hourOptions24,
        disabledTime,
        activeMinute,
        minuteOptions,
        commitTime,
      ],
    );

    const handleSelectPeriod = useCallback(
      (nextPeriod: TimePeriod) => {
        if (disabled || readOnly) return;
        const targetHour = to24Hour(activeHour12, nextPeriod);
        if (disabledSets.hours.has(targetHour)) return;
        handleSelectHour24(targetHour);
      },
      [
        disabled,
        readOnly,
        activeHour12,
        disabledSets.hours,
        handleSelectHour24,
      ],
    );

    const handleSelectNow = useCallback(() => {
      if (disabled || readOnly) return;
      const nowTime = getNowTime();
      if (isTimeDisabled(nowTime, disabledTime)) return;
      commitTime(nowTime);
      setOpen(false);
    }, [disabled, readOnly, disabledTime, commitTime, setOpen]);

    const handleConfirm = useCallback(() => {
      if (!currentTime) {
        const safeHour = findFirstEnabledOption(
          hourOptions24,
          disabledSets.hours,
          0,
        );
        const minSets = getDisabledTimeSets(disabledTime, safeHour, 0);
        const safeMinute = findFirstEnabledOption(
          minuteOptions,
          minSets.minutes,
          0,
        );
        const secSets = getDisabledTimeSets(disabledTime, safeHour, safeMinute);
        const safeSecond = findFirstEnabledOption(
          secondOptions,
          secSets.seconds,
          0,
        );
        const candidate: ParsedTime = {
          hour: safeHour,
          minute: safeMinute,
          second: safeSecond,
        };
        if (!isTimeDisabled(candidate, disabledTime)) {
          commitTime(candidate);
        }
      }
      setOpen(false);
    }, [
      currentTime,
      hourOptions24,
      disabledSets.hours,
      disabledTime,
      minuteOptions,
      secondOptions,
      commitTime,
      setOpen,
    ]);

    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled || readOnly) return;
        commitTime(null);
      },
      [disabled, readOnly, commitTime],
    );

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled || readOnly) return;
        const text = e.target.value;
        setIsTyping(true);
        setDraftText(text);
        if (text.trim() === '') {
          commitTime(null);
          setIsTyping(true);
          setDraftText('');
        }
      },
      [disabled, readOnly, commitTime],
    );

    const finalizeTyping = useCallback(() => {
      if (!isTyping) return;
      const trimmed = draftText.trim();
      if (trimmed === '') {
        if (currentTime !== null) {
          commitTime(null);
        } else {
          setIsTyping(false);
        }
        return;
      }
      const parsed = parseTimeString(trimmed, effectiveFormat, is12h);
      if (parsed && !isTimeDisabled(parsed, disabledTime)) {
        commitTime(parsed);
      } else {
        setIsTyping(false);
      }
    }, [
      isTyping,
      draftText,
      currentTime,
      effectiveFormat,
      is12h,
      disabledTime,
      commitTime,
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

    const resolveContainer = useCallback(() => {
      const getter = getPopupContainer ?? configPopupContainer;
      if (getter) {
        return getter(wrapperRef.current ?? undefined);
      }
      return document.body;
    }, [getPopupContainer, configPopupContainer]);

    const showClearBtn =
      allowClear && !disabled && !readOnly && currentTime !== null;
    const isNowDisabled =
      disabled || readOnly || isTimeDisabled(getNowTime(), disabledTime);

    const rootCls = classNames(
      prefixCls('time-picker'),
      prefixCls(`time-picker-${resolvedSize}`),
      resolvedStatus && prefixCls(`time-picker-${resolvedStatus}`),
      currentOpen && prefixCls('time-picker-open'),
      disabled && prefixCls('time-picker-disabled'),
      readOnly && prefixCls('time-picker-readonly'),
      className,
    );

    const popupNode = currentOpen ? (
      <div
        ref={popupRef}
        id={panelId}
        role="dialog"
        aria-label={locale.timePicker.panelAriaLabel}
        data-placement={actualPlacement}
        className={prefixCls('time-picker-panel')}
        style={overlayStyle}
        onMouseDown={(e) => e.preventDefault()}
      >
        <div className={prefixCls('time-picker-columns')}>
          {/* 小时列 */}
          <div className={prefixCls('time-picker-column')}>
            <div className={prefixCls('time-picker-column-header')}>
              {locale.timePicker.hour}
            </div>
            <div
              role="listbox"
              aria-label={locale.timePicker.hour}
              className={prefixCls('time-picker-column-list')}
            >
              {(is12h ? hourOptions12 : hourOptions24).map((h) => {
                const hour24 = is12h ? to24Hour(h, activePeriod) : h;
                const selected =
                  currentTime !== null &&
                  (is12h ? activeHour12 === h : activeHour === h);
                const itemDisabled = disabledSets.hours.has(hour24);
                return (
                  <button
                    key={h}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={itemDisabled}
                    className={classNames(
                      prefixCls('time-picker-cell'),
                      selected && prefixCls('time-picker-cell-selected'),
                      itemDisabled && prefixCls('time-picker-cell-disabled'),
                    )}
                    onClick={() => handleSelectHour24(hour24)}
                  >
                    {pad2(h)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 分钟列 */}
          {showMinutes && (
            <div className={prefixCls('time-picker-column')}>
              <div className={prefixCls('time-picker-column-header')}>
                {locale.timePicker.minute}
              </div>
              <div
                role="listbox"
                aria-label={locale.timePicker.minute}
                className={prefixCls('time-picker-column-list')}
              >
                {minuteOptions.map((m) => {
                  const selected = currentTime !== null && activeMinute === m;
                  const itemDisabled = disabledSets.minutes.has(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={itemDisabled}
                      className={classNames(
                        prefixCls('time-picker-cell'),
                        selected && prefixCls('time-picker-cell-selected'),
                        itemDisabled && prefixCls('time-picker-cell-disabled'),
                      )}
                      onClick={() => handleSelectMinute(m)}
                    >
                      {pad2(m)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 秒列 */}
          {showSeconds && (
            <div className={prefixCls('time-picker-column')}>
              <div className={prefixCls('time-picker-column-header')}>
                {locale.timePicker.second}
              </div>
              <div
                role="listbox"
                aria-label={locale.timePicker.second}
                className={prefixCls('time-picker-column-list')}
              >
                {secondOptions.map((s) => {
                  const selected = currentTime !== null && activeSecond === s;
                  const itemDisabled = disabledSets.seconds.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={itemDisabled}
                      className={classNames(
                        prefixCls('time-picker-cell'),
                        selected && prefixCls('time-picker-cell-selected'),
                        itemDisabled && prefixCls('time-picker-cell-disabled'),
                      )}
                      onClick={() => handleSelectSecond(s)}
                    >
                      {pad2(s)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 12 小时制 AM / PM 列 */}
          {is12h && (
            <div className={prefixCls('time-picker-column')}>
              <div className={prefixCls('time-picker-column-header')}>
                AM/PM
              </div>
              <div
                role="listbox"
                aria-label="AM/PM"
                className={prefixCls('time-picker-column-list')}
              >
                {(['AM', 'PM'] as const).map((period) => {
                  const selected =
                    currentTime !== null && activePeriod === period;
                  const targetHour = to24Hour(activeHour12, period);
                  const itemDisabled = disabledSets.hours.has(targetHour);
                  return (
                    <button
                      key={period}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={itemDisabled}
                      className={classNames(
                        prefixCls('time-picker-cell'),
                        selected && prefixCls('time-picker-cell-selected'),
                        itemDisabled && prefixCls('time-picker-cell-disabled'),
                      )}
                      onClick={() => handleSelectPeriod(period)}
                    >
                      {period}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className={prefixCls('time-picker-footer')}>
          {showNow ? (
            <button
              type="button"
              className={prefixCls('time-picker-now-btn')}
              disabled={isNowDisabled}
              onClick={handleSelectNow}
            >
              {locale.timePicker.now}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className={prefixCls('time-picker-ok-btn')}
            onClick={handleConfirm}
          >
            {locale.timePicker.ok}
          </button>
        </div>
      </div>
    ) : null;

    return (
      <div ref={wrapperRef} className={rootCls} style={style}>
        <div className={prefixCls('time-picker-input-wrap')}>
          <input
            ref={ref}
            type="text"
            autoComplete="off"
            className={prefixCls('time-picker-input')}
            value={displayText}
            placeholder={resolvedPlaceholder}
            disabled={disabled}
            readOnly={readOnly}
            aria-haspopup="dialog"
            aria-controls={currentOpen ? panelId : undefined}
            aria-invalid={resolvedStatus === 'error' || undefined}
            onClick={handleInputClick}
            onChange={handleInputChange}
            onFocus={onFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            {...rest}
          />
          <span className={prefixCls('time-picker-suffix')}>
            {showClearBtn && (
              <button
                type="button"
                className={prefixCls('time-picker-clear')}
                aria-label={locale.timePicker.clearAriaLabel}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleClear}
              >
                <Close size={12} />
              </button>
            )}
            <span className={prefixCls('time-picker-icon')} aria-hidden="true">
              <Clock size={14} />
            </span>
          </span>
        </div>

        {popupNode && renderOverlayPortal(popupNode, resolveContainer)}
      </div>
    );
  },
);

TimePicker.displayName = 'TimePicker';
