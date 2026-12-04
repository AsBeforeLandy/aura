import React, {
  forwardRef,
  useState,
  useRef,
  useCallback,
  useEffect,
  useContext,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { FormDisabledContext } from '../form/disabledContext';
import { useLocale } from '../locale';
import './index.less';

/** Slider 提示气泡配置 */
export interface SliderTooltipConfig {
  /** 自定义提示文案格式化函数 */
  formatter?: (value: number) => React.ReactNode;
  /** 受控显示或隐藏提示气泡 */
  open?: boolean;
}

export interface SliderProps extends React.AriaAttributes {
  /** 最小值
   *  @default 0
   */
  min?: number;
  /** 最大值
   *  @default 100
   */
  max?: number;
  /** 步长
   *  @default 1
   */
  step?: number;
  /** 当前值（受控） */
  value?: number | [number, number];
  /** 默认值（非受控）
   *  @default 0
   */
  defaultValue?: number | [number, number];
  /** 是否禁用 */
  disabled?: boolean;
  /** 标记 */
  marks?: Record<number, React.ReactNode>;
  /** 是否为范围滑块 */
  range?: boolean;
  /** 是否为垂直方向滑块
   *  @default false
   */
  vertical?: boolean;
  /** 数值提示气泡配置（true 开启默认提示，false 关闭，也可传入 { formatter, open }） */
  tooltip?: boolean | SliderTooltipConfig;
  /** 值变化回调（拖拽 / 点击 / 键盘调节过程中持续触发） */
  onChange?: (value: number | [number, number]) => void;
  /** 一次调节结束后的回调（松开拖拽、轨道点击、单次键盘调节） */
  onChangeComplete?: (value: number | [number, number]) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 将值限制在 [min, max] 范围内 */
function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

/** 计算步长与起点的小数位数，消除浮点运算误差 */
function getStepPrecision(step: number, min: number): number {
  const countDecimals = (num: number): number => {
    if (!Number.isFinite(num)) return 0;
    const str = String(num).toLowerCase();
    if (str.includes('e-')) {
      const [base, exp] = str.split('e-');
      const baseDecimals = (base.split('.')[1] ?? '').length;
      return baseDecimals + Number(exp);
    }
    return (str.split('.')[1] ?? '').length;
  };
  return Math.max(countDecimals(step), countDecimals(min));
}

/** 将值对齐到步长并消除小数浮点误差 */
function alignToStep(val: number, min: number, step: number): number {
  const safeStep = step > 0 && Number.isFinite(step) ? step : 1;
  const steps = Math.round((val - min) / safeStep);
  const raw = min + steps * safeStep;
  const precision = getStepPrecision(safeStep, min);
  const rounded = Number(raw.toFixed(precision));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      min = 0,
      max = 100,
      step = 1,
      value: controlledValue,
      defaultValue,
      disabled,
      marks,
      range = false,
      vertical = false,
      tooltip,
      onChange,
      onChangeComplete,
      className,
      style,
      // role="slider" 落在滑块本体上，名称需由调用方通过 aria-* 提供
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
    },
    ref,
  ) => {
    const locale = useLocale();
    const formDisabled = useContext(FormDisabledContext);
    const mergedDisabled = disabled ?? formDisabled ?? false;

    // 内部维护的值（非受控模式）
    const [internalValue, setInternalValue] = useState<
      number | [number, number]
    >(() => {
      if (defaultValue !== undefined) return defaultValue;
      return range ? [min, max] : min;
    });

    // 当前生效的值
    const currentValue =
      controlledValue !== undefined ? controlledValue : internalValue;

    // 拖拽 / 悬停 / 聚焦状态（用于 tooltip 展示）
    const [dragging, setDragging] = useState<'start' | 'end' | null>(null);
    const [hoveredHandle, setHoveredHandle] = useState<'start' | 'end' | null>(
      null,
    );
    const [focusedHandle, setFocusedHandle] = useState<'start' | 'end' | null>(
      null,
    );
    const trackRef = useRef<HTMLDivElement>(null);

    // 获取单个值对应的百分比
    const getPercent = useCallback(
      (val: number) => {
        const total = max - min;
        if (total === 0) return 0;
        return ((val - min) / total) * 100;
      },
      [min, max],
    );

    // 根据指针坐标计算值（支持水平与垂直轨道）
    const getValueFromPosition = useCallback(
      (clientX: number, clientY: number) => {
        if (!trackRef.current) return min;
        const rect = trackRef.current.getBoundingClientRect();
        let percent = 0;
        if (vertical) {
          percent =
            rect.height > 0
              ? clamp((rect.bottom - clientY) / rect.height, 0, 1)
              : 0;
        } else {
          percent =
            rect.width > 0
              ? clamp((clientX - rect.left) / rect.width, 0, 1)
              : 0;
        }
        const rawValue = min + percent * (max - min);
        return clamp(
          alignToStep(clamp(rawValue, min, max), min, step),
          min,
          max,
        );
      },
      [min, max, step, vertical],
    );

    // 更新值
    const updateValue = useCallback(
      (newValue: number | [number, number]) => {
        if (controlledValue === undefined) {
          setInternalValue(newValue);
        }
        onChange?.(newValue);
      },
      [controlledValue, onChange],
    );

    // 处理按下（Pointer Events：鼠标 / 触摸 / 触控笔统一处理）
    const handlePointerDown = useCallback(
      (e: React.PointerEvent, handle: 'start' | 'end') => {
        if (mergedDisabled) return;
        e.preventDefault();
        setDragging(handle);
      },
      [mergedDisabled],
    );

    // 键盘调节（方向键 ±step、PageUp/Down ±10step、Home/End 到两端）
    const stepValue = useCallback(
      (handle: 'start' | 'end', delta: number | 'min' | 'max') => {
        let next: number | [number, number];
        if (range) {
          const [start, end] = currentValue as [number, number];
          if (handle === 'start') {
            const target =
              delta === 'min' ? min : delta === 'max' ? end : start + delta;
            const newStart = clamp(
              alignToStep(clamp(target, min, end), min, step),
              min,
              end,
            );
            next = [newStart, end];
          } else {
            const target =
              delta === 'min' ? start : delta === 'max' ? max : end + delta;
            const newEnd = clamp(
              alignToStep(clamp(target, start, max), min, step),
              start,
              max,
            );
            next = [start, newEnd];
          }
        } else {
          const base = currentValue as number;
          const target =
            delta === 'min' ? min : delta === 'max' ? max : base + delta;
          next = clamp(
            alignToStep(clamp(target, min, max), min, step),
            min,
            max,
          );
        }
        updateValue(next);
        onChangeComplete?.(next);
      },
      [currentValue, range, min, max, step, updateValue, onChangeComplete],
    );

    const makeHandleKeyDown =
      (handle: 'start' | 'end') => (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (mergedDisabled) return;
        const deltas: Record<string, number | 'min' | 'max'> = {
          ArrowLeft: -step,
          ArrowDown: -step,
          ArrowRight: step,
          ArrowUp: step,
          PageDown: -step * 10,
          PageUp: step * 10,
          Home: 'min',
          End: 'max',
        };
        const delta = deltas[e.key];
        if (delta === undefined) return;
        e.preventDefault();
        stepValue(handle, delta);
      };

    // 处理轨道点击（非拖拽）
    const handleTrackClick = useCallback(
      (e: React.MouseEvent) => {
        if (mergedDisabled || dragging) return;
        // 忽略来自滑块手柄的事件
        const target = e.target as HTMLElement;
        if (target.closest(`.${prefixCls('slider-handle')}`)) return;

        const newValue = getValueFromPosition(e.clientX, e.clientY);
        if (range) {
          const [start, end] = currentValue as [number, number];
          // 靠近哪个滑块就移动哪个，且 onChangeComplete 传出完整区间元组
          const distStart = Math.abs(newValue - start);
          const distEnd = Math.abs(newValue - end);
          const nextRange: [number, number] =
            distStart <= distEnd ? [newValue, end] : [start, newValue];
          updateValue(nextRange);
          onChangeComplete?.(nextRange);
        } else {
          updateValue(newValue);
          onChangeComplete?.(newValue);
        }
      },
      [
        mergedDisabled,
        dragging,
        getValueFromPosition,
        currentValue,
        range,
        updateValue,
        onChangeComplete,
      ],
    );

    // 拖拽移动和松开事件（Pointer Events 覆盖鼠标与触摸）
    useEffect(() => {
      if (!dragging) return;

      const handlePointerMove = (e: PointerEvent) => {
        const newValue = getValueFromPosition(e.clientX, e.clientY);
        if (range) {
          const [start, end] = currentValue as [number, number];
          if (dragging === 'start') {
            const newStart = Math.min(newValue, end);
            updateValue([newStart, end]);
          } else {
            const newEnd = Math.max(newValue, start);
            updateValue([start, newEnd]);
          }
        } else {
          updateValue(newValue);
        }
      };

      const handlePointerUp = () => {
        setDragging(null);
        // 松开时提交最后一次更新（回调闭包随 currentValue 更新，此处值是新鲜的）
        onChangeComplete?.(currentValue);
      };

      document.addEventListener('pointermove', handlePointerMove);
      document.addEventListener('pointerup', handlePointerUp);
      document.addEventListener('pointercancel', handlePointerUp);
      return () => {
        document.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerup', handlePointerUp);
        document.removeEventListener('pointercancel', handlePointerUp);
      };
    }, [
      dragging,
      getValueFromPosition,
      currentValue,
      range,
      updateValue,
      onChangeComplete,
    ]);

    // 获取当前展示值
    // 单值模式选段从轨道起点（min）铺到当前值；range 模式铺在两把手之间。
    const startValue = range ? (currentValue as [number, number])[0] : min;
    const endValue = range
      ? (currentValue as [number, number])[1]
      : (currentValue as number);

    const startPercent = getPercent(startValue);
    const endPercent = getPercent(endValue);

    const cls = classNames(
      prefixCls('slider'),
      vertical && prefixCls('slider-vertical'),
      mergedDisabled && prefixCls('slider-disabled'),
      dragging && prefixCls('slider-dragging'),
      className,
    );

    // Tooltip 判定
    const tooltipEnabled = tooltip !== undefined && tooltip !== false;
    const tooltipConfig = typeof tooltip === 'object' ? tooltip : undefined;
    const isTooltipVisible = (which: 'start' | 'end'): boolean => {
      if (!tooltipEnabled) return false;
      if (tooltipConfig?.open !== undefined) return tooltipConfig.open;
      return (
        dragging === which || hoveredHandle === which || focusedHandle === which
      );
    };

    const renderTooltip = (which: 'start' | 'end', val: number) => {
      if (!isTooltipVisible(which)) return null;
      const content = tooltipConfig?.formatter
        ? tooltipConfig.formatter(val)
        : val;
      return (
        <span className={prefixCls('slider-tooltip')} role="tooltip">
          {content}
        </span>
      );
    };

    // 渲染标记
    const renderMarks = () => {
      if (!marks) return null;
      const markKeys = Object.keys(marks)
        .map(Number)
        .sort((a, b) => a - b);

      return (
        <div className={prefixCls('slider-marks')}>
          {markKeys.map((markValue) => (
            <span
              key={markValue}
              className={classNames(
                prefixCls('slider-mark'),
                markValue >= startValue &&
                  markValue <= endValue &&
                  prefixCls('slider-mark-active'),
              )}
              style={
                vertical
                  ? { bottom: `${getPercent(markValue)}%` }
                  : { left: `${getPercent(markValue)}%` }
              }
            >
              {marks[markValue]}
            </span>
          ))}
        </div>
      );
    };

    /** 滑块的可访问名称：range 模式下两个滑块需要彼此可区分 */
    const handleAriaLabel = (which: 'start' | 'end'): string | undefined => {
      if (!range) return ariaLabel;
      const suffix =
        which === 'start'
          ? locale.slider.minAriaLabel
          : locale.slider.maxAriaLabel;
      return ariaLabel ? `${ariaLabel}·${suffix}` : suffix;
    };

    const selectedTrackStyle: React.CSSProperties = vertical
      ? {
          bottom: `${startPercent}%`,
          height: `${endPercent - startPercent}%`,
        }
      : {
          left: `${startPercent}%`,
          width: `${endPercent - startPercent}%`,
        };

    return (
      // 容器不是可聚焦控件，不应承担 role="slider"：否则容器与滑块体会重复表达
      // 同一语义，且容器无名称可用（axe 报 aria-input-field-name）。语义交给滑块本体。
      <div ref={ref} className={cls} style={style}>
        <div
          ref={trackRef}
          className={prefixCls('slider-track')}
          onClick={handleTrackClick}
        >
          {/* 已选区域 */}
          <div
            className={prefixCls('slider-track-selected')}
            style={selectedTrackStyle}
          />

          {/* 起始滑块（range 模式） */}
          {range && (
            <div
              className={classNames(
                prefixCls('slider-handle'),
                prefixCls('slider-handle-start'),
                dragging === 'start' && prefixCls('slider-handle-active'),
              )}
              style={
                vertical
                  ? { bottom: `${startPercent}%` }
                  : { left: `${startPercent}%` }
              }
              onPointerDown={(e) => handlePointerDown(e, 'start')}
              onKeyDown={makeHandleKeyDown('start')}
              onMouseEnter={() => setHoveredHandle('start')}
              onMouseLeave={() =>
                setHoveredHandle((prev) => (prev === 'start' ? null : prev))
              }
              onFocus={() => setFocusedHandle('start')}
              onBlur={() =>
                setFocusedHandle((prev) => (prev === 'start' ? null : prev))
              }
              role="slider"
              aria-orientation={vertical ? 'vertical' : 'horizontal'}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={startValue}
              aria-label={handleAriaLabel('start')}
              aria-labelledby={ariaLabelledBy}
              aria-disabled={mergedDisabled}
              tabIndex={mergedDisabled ? -1 : 0}
            >
              {renderTooltip('start', startValue)}
            </div>
          )}

          {/* 结束滑块 */}
          <div
            className={classNames(
              prefixCls('slider-handle'),
              prefixCls('slider-handle-end'),
              dragging === 'end' && prefixCls('slider-handle-active'),
            )}
            style={
              vertical
                ? { bottom: `${endPercent}%` }
                : { left: `${endPercent}%` }
            }
            onPointerDown={(e) => handlePointerDown(e, 'end')}
            onKeyDown={makeHandleKeyDown('end')}
            onMouseEnter={() => setHoveredHandle('end')}
            onMouseLeave={() =>
              setHoveredHandle((prev) => (prev === 'end' ? null : prev))
            }
            onFocus={() => setFocusedHandle('end')}
            onBlur={() =>
              setFocusedHandle((prev) => (prev === 'end' ? null : prev))
            }
            role="slider"
            aria-orientation={vertical ? 'vertical' : 'horizontal'}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={endValue}
            aria-label={handleAriaLabel('end')}
            aria-labelledby={ariaLabelledBy}
            aria-disabled={mergedDisabled}
            tabIndex={mergedDisabled ? -1 : 0}
          >
            {renderTooltip('end', endValue)}
          </div>
        </div>

        {renderMarks()}
      </div>
    );
  },
);

Slider.displayName = 'Slider';
