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
import { Close } from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
} from '../_utils/overlay';
import {
  useComponentDisabled,
  useComponentSize,
  usePopupContainer,
} from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { resolveControlStatus, useFormItemStatus } from '../form/statusContext';
import { useLocale } from '../locale';
import {
  buildAlphaTrackGradient,
  buildHueTrackGradient,
  buildSaturationPanelBackground,
  clamp,
  createColorFromHsb,
  formatColor,
  parseColor,
  toCssColor,
  type ColorPickerFormat,
  type ParsedColor,
} from './utils';
import './index.less';

export { parseColor, formatColor };
export type { ColorPickerFormat, ParsedColor };

/** 颜色选择器尺寸 */
export type ColorPickerSize = 'sm' | 'md' | 'lg';

/** 推荐色板分组配置 */
export interface ColorPickerPreset {
  /** 分组标题 */
  label: React.ReactNode;
  /** 分组内的色值列表 */
  colors: string[];
}

/** ColorPicker 颜色选择器组件属性 */
export interface ColorPickerProps {
  /** 当前选中颜色（受控，支持 HEX / RGB / HSB 字符串，`null` 或 `''` 表示清空态） */
  value?: string | null;
  /**
   * 默认颜色（非受控）
   * @default '#7c3aed'
   */
  defaultValue?: string | null;
  /** 颜色变化回调，参数依次为标准 HEX 串与 CSS 颜色值 */
  onChange?: (hex: string, cssColor: string) => void;
  /**
   * 展示与文本格式化方式
   * @default 'hex'
   */
  format?: ColorPickerFormat;
  /**
   * 是否在触发器旁展示色值文本，支持自定义渲染函数
   * @default false
   */
  showText?: boolean | ((color: string) => React.ReactNode);
  /**
   * 是否允许清空颜色
   * @default false
   */
  allowClear?: boolean;
  /** 是否禁用（缺省继承 ConfigProvider 与表单禁用态） */
  disabled?: boolean;
  /**
   * 是否禁用透明度调节；设为 `false` 时展示透明度滑条
   * @default true
   */
  disabledAlpha?: boolean;
  /** 推荐色板分组列表 */
  presets?: ColorPickerPreset[];
  /**
   * 控件尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: ColorPickerSize;
  /** 校验状态（缺省自动继承 Form.Item 校验状态） */
  status?: 'default' | 'error' | 'warning';
  /**
   * 弹层触发方式
   * @default 'click'
   */
  trigger?: 'click' | 'hover';
  /** 弹层展开状态（受控） */
  open?: boolean;
  /**
   * 默认展开状态（非受控）
   * @default false
   */
  defaultOpen?: boolean;
  /** 弹层展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 自定义浮层挂载容器（优先级高于 ConfigProvider.getPopupContainer） */
  getPopupContainer?: (triggerNode?: HTMLElement) => HTMLElement;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const DEFAULT_COLOR = '#7c3aed';
const FALLBACK_PARSED = parseColor(DEFAULT_COLOR) as ParsedColor;
const HUE_GRADIENT = buildHueTrackGradient();

export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(
  (
    {
      value,
      defaultValue = DEFAULT_COLOR,
      onChange,
      format = 'hex',
      showText = false,
      allowClear = false,
      disabled: disabledProp,
      disabledAlpha = true,
      presets,
      size,
      status,
      trigger = 'click',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      getPopupContainer,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const configDisabled = useComponentDisabled();
    const configPopupContainer = usePopupContainer();
    const formDisabled = useContext(FormDisabledContext);
    const formItemStatus = useFormItemStatus();

    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = disabledProp ?? formDisabled ?? configDisabled ?? false;
    const resolvedStatus = resolveControlStatus(status, formItemStatus.status);
    const includeAlpha = !disabledAlpha;

    const panelId = useId();
    const hexInputId = useId();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const boardRef = useRef<HTMLDivElement | null>(null);
    const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const dragRafRef = useRef<number | null>(null);

    const isValueControlled = value !== undefined;
    const [internalColor, setInternalColor] = useState<ParsedColor | null>(() =>
      parseColor(defaultValue),
    );
    const [lastHsb, setLastHsb] = useState<{ h: number; s: number; v: number }>(
      () => {
        const init = parseColor(isValueControlled ? value : defaultValue);
        return init
          ? { h: init.h, s: init.s, v: init.v }
          : {
              h: FALLBACK_PARSED.h,
              s: FALLBACK_PARSED.s,
              v: FALLBACK_PARSED.v,
            };
      },
    );

    const parsedControlled = useMemo(
      () => (isValueControlled ? parseColor(value) : null),
      [isValueControlled, value],
    );

    const activeColor = isValueControlled ? parsedControlled : internalColor;

    // 当外部受控值变化时，同步保留非灰阶下的最新色相，避免拖到黑白时色相跳回 0
    useEffect(() => {
      if (!activeColor) return;
      setLastHsb((prev) => ({
        h: activeColor.s === 0 ? prev.h : activeColor.h,
        s: activeColor.s,
        v: activeColor.v,
      }));
    }, [activeColor]);

    const workingColor = useMemo<ParsedColor>(() => {
      if (activeColor) {
        return {
          ...activeColor,
          h: activeColor.s === 0 ? lastHsb.h : activeColor.h,
        };
      }
      return createColorFromHsb(lastHsb.h, lastHsb.s, lastHsb.v, 1);
    }, [activeColor, lastHsb]);

    const isOpenControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const currentOpen = isOpenControlled ? controlledOpen : internalOpen;

    const [hexDraft, setHexDraft] = useState<string>(() =>
      activeColor ? formatColor(activeColor, 'hex', includeAlpha) : '',
    );
    const [isEditingHex, setIsEditingHex] = useState(false);

    const formattedHex = useMemo(
      () => (activeColor ? formatColor(activeColor, 'hex', includeAlpha) : ''),
      [activeColor, includeAlpha],
    );

    const formattedDisplay = useMemo(
      () => (activeColor ? formatColor(activeColor, format, includeAlpha) : ''),
      [activeColor, format, includeAlpha],
    );

    const previewCssColor = useMemo(
      () => (activeColor ? toCssColor(activeColor, includeAlpha) : ''),
      [activeColor, includeAlpha],
    );

    useEffect(() => {
      if (!isEditingHex) {
        setHexDraft(formattedHex);
      }
    }, [formattedHex, isEditingHex]);

    const clearHoverTimer = useCallback(() => {
      if (hoverTimerRef.current !== null) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    }, []);

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && disabled) return;
        if (!isOpenControlled) {
          setInternalOpen(nextOpen);
        }
        if (nextOpen !== currentOpen) {
          onOpenChange?.(nextOpen);
        }
      },
      [disabled, isOpenControlled, currentOpen, onOpenChange],
    );

    useOverlayEffects(currentOpen, true, false, () => setOpen(false));

    // 点击外部关闭面板
    useEffect(() => {
      if (!currentOpen) return undefined;
      const handleMouseDown = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !wrapperRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          setOpen(false);
        }
      };
      document.addEventListener('mousedown', handleMouseDown);
      return () => {
        document.removeEventListener('mousedown', handleMouseDown);
      };
    }, [currentOpen, setOpen]);

    // 卸载清理定时器与 rAF
    useEffect(
      () => () => {
        clearHoverTimer();
        if (dragRafRef.current !== null) {
          cancelAnimationFrame(dragRafRef.current);
          dragRafRef.current = null;
        }
      },
      [clearHoverTimer],
    );

    const { style: overlayStyle, actualPlacement } = useAnchoredOverlay({
      open: currentOpen,
      triggerRef: wrapperRef,
      popupRef,
      placement: 'bottomLeft',
      gap: 6,
    });

    const commitColor = useCallback(
      (next: ParsedColor | null) => {
        if (next) {
          const normalized = includeAlpha ? next : { ...next, a: 1 };
          setLastHsb({ h: normalized.h, s: normalized.s, v: normalized.v });
          if (!isValueControlled) {
            setInternalColor(normalized);
          }
          const hex = formatColor(normalized, 'hex', includeAlpha);
          const css =
            format === 'rgb'
              ? formatColor(normalized, 'rgb', includeAlpha)
              : toCssColor(normalized, includeAlpha);
          onChange?.(hex, css);
        } else {
          if (!isValueControlled) {
            setInternalColor(null);
          }
          onChange?.('', '');
        }
      },
      [includeAlpha, isValueControlled, format, onChange],
    );

    // 根据指针坐标计算饱和度/明度并更新
    const updateBoardFromPoint = useCallback(
      (clientX: number, clientY: number, hue: number, alpha: number) => {
        const board = boardRef.current;
        if (!board) return;
        const rect = board.getBoundingClientRect();
        const width = rect.width || 224;
        const height = rect.height || 140;
        const s = clamp(((clientX - rect.left) / width) * 100, 0, 100);
        const v = clamp((1 - (clientY - rect.top) / height) * 100, 0, 100);
        commitColor(createColorFromHsb(hue, s, v, alpha));
      },
      [commitColor],
    );

    const handleBoardMouseDown = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (disabled) return;
        e.preventDefault();
        const hue = workingColor.h;
        const alpha = workingColor.a;
        updateBoardFromPoint(e.clientX, e.clientY, hue, alpha);

        let latestX = e.clientX;
        let latestY = e.clientY;

        const handleMouseMove = (moveEvent: MouseEvent) => {
          latestX = moveEvent.clientX;
          latestY = moveEvent.clientY;
          if (dragRafRef.current !== null) return;
          dragRafRef.current = window.requestAnimationFrame(() => {
            dragRafRef.current = null;
            updateBoardFromPoint(latestX, latestY, hue, alpha);
          });
        };

        const handleMouseUp = (upEvent: MouseEvent) => {
          if (dragRafRef.current !== null) {
            window.cancelAnimationFrame(dragRafRef.current);
            dragRafRef.current = null;
          }
          updateBoardFromPoint(upEvent.clientX, upEvent.clientY, hue, alpha);
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
      },
      [disabled, workingColor.h, workingColor.a, updateBoardFromPoint],
    );

    const handleBoardKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        const step = e.shiftKey ? 10 : 2;
        let nextS = workingColor.s;
        let nextV = workingColor.v;
        if (e.key === 'ArrowRight') {
          nextS = clamp(nextS + step, 0, 100);
        } else if (e.key === 'ArrowLeft') {
          nextS = clamp(nextS - step, 0, 100);
        } else if (e.key === 'ArrowUp') {
          nextV = clamp(nextV + step, 0, 100);
        } else if (e.key === 'ArrowDown') {
          nextV = clamp(nextV - step, 0, 100);
        } else {
          return;
        }
        e.preventDefault();
        commitColor(
          createColorFromHsb(workingColor.h, nextS, nextV, workingColor.a),
        );
      },
      [disabled, workingColor, commitColor],
    );

    const handleHueChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled) return;
        const nextHue = Number(e.target.value);
        commitColor(
          createColorFromHsb(
            nextHue,
            workingColor.s,
            workingColor.v,
            workingColor.a,
          ),
        );
      },
      [disabled, workingColor.s, workingColor.v, workingColor.a, commitColor],
    );

    const handleAlphaChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled) return;
        const nextAlpha = clamp(Number(e.target.value) / 100, 0, 1);
        commitColor(
          createColorFromHsb(
            workingColor.h,
            workingColor.s,
            workingColor.v,
            nextAlpha,
          ),
        );
      },
      [disabled, workingColor.h, workingColor.s, workingColor.v, commitColor],
    );

    const commitHexDraft = useCallback(() => {
      const trimmed = hexDraft.trim();
      setIsEditingHex(false);
      if (!trimmed && allowClear) {
        commitColor(null);
        return;
      }
      const parsed = parseColor(trimmed);
      if (parsed) {
        commitColor(parsed);
      } else {
        setHexDraft(formattedHex);
      }
    }, [hexDraft, allowClear, commitColor, formattedHex]);

    const handleClear = useCallback(
      (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (disabled) return;
        commitColor(null);
      },
      [disabled, commitColor],
    );

    const handleMouseEnter = useCallback(() => {
      if (trigger !== 'hover' || disabled) return;
      clearHoverTimer();
      setOpen(true);
    }, [trigger, disabled, clearHoverTimer, setOpen]);

    const handleMouseLeave = useCallback(() => {
      if (trigger !== 'hover' || disabled) return;
      clearHoverTimer();
      hoverTimerRef.current = setTimeout(() => {
        hoverTimerRef.current = null;
        setOpen(false);
      }, 120);
    }, [trigger, disabled, clearHoverTimer, setOpen]);

    const handleTriggerClick = useCallback(() => {
      if (disabled) return;
      if (trigger === 'click') {
        setOpen(!currentOpen);
      }
    }, [disabled, trigger, currentOpen, setOpen]);

    const resolveContainer = useCallback(() => {
      const getter = getPopupContainer ?? configPopupContainer;
      if (getter) {
        return getter(wrapperRef.current ?? undefined);
      }
      return document.body;
    }, [getPopupContainer, configPopupContainer]);

    const boardStyle = useMemo(
      () => buildSaturationPanelBackground(workingColor.h),
      [workingColor.h],
    );

    const alphaGradient = useMemo(
      () => buildAlphaTrackGradient(workingColor),
      [workingColor],
    );

    const renderedText = useMemo(() => {
      if (!showText) return null;
      if (typeof showText === 'function') {
        return showText(formattedDisplay);
      }
      return formattedDisplay || locale.colorPicker.clear;
    }, [showText, formattedDisplay, locale.colorPicker.clear]);

    const rootCls = classNames(
      prefixCls('color-picker'),
      prefixCls(`color-picker-${resolvedSize}`),
      resolvedStatus && prefixCls(`color-picker-${resolvedStatus}`),
      currentOpen && prefixCls('color-picker-open'),
      disabled && prefixCls('color-picker-disabled'),
      className,
    );

    const popupNode = currentOpen ? (
      <div
        ref={popupRef}
        id={panelId}
        role="dialog"
        aria-label={locale.colorPicker.panelAriaLabel}
        data-placement={actualPlacement}
        className={prefixCls('color-picker-panel')}
        style={overlayStyle}
        onMouseEnter={trigger === 'hover' ? handleMouseEnter : undefined}
        onMouseLeave={trigger === 'hover' ? handleMouseLeave : undefined}
      >
        {/* 饱和度 / 明度二维画板 */}
        <div
          ref={boardRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={locale.colorPicker.panelAriaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={workingColor.s}
          aria-valuetext={`${workingColor.s}%, ${workingColor.v}%`}
          className={prefixCls('color-picker-saturation')}
          style={boardStyle}
          onMouseDown={handleBoardMouseDown}
          onKeyDown={handleBoardKeyDown}
        >
          <span
            className={prefixCls('color-picker-saturation-thumb')}
            style={{
              left: `${workingColor.s}%`,
              top: `${100 - workingColor.v}%`,
              backgroundColor: toCssColor(workingColor, false),
            }}
            aria-hidden="true"
          />
        </div>

        {/* 滑条与预览区 */}
        <div className={prefixCls('color-picker-controls')}>
          <div className={prefixCls('color-picker-sliders')}>
            {/* Hue 色相滑条 */}
            <div
              className={prefixCls('color-picker-slider-track')}
              style={{ background: HUE_GRADIENT }}
            >
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={workingColor.h}
                disabled={disabled}
                aria-label="Hue"
                className={prefixCls('color-picker-range')}
                onChange={handleHueChange}
              />
            </div>

            {/* Alpha 透明度滑条 */}
            {includeAlpha && (
              <div
                className={classNames(
                  prefixCls('color-picker-slider-track'),
                  prefixCls('color-picker-alpha-track'),
                )}
              >
                <span
                  className={prefixCls('color-picker-alpha-gradient')}
                  style={{ background: alphaGradient }}
                  aria-hidden="true"
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(workingColor.a * 100)}
                  disabled={disabled}
                  aria-label="Alpha"
                  className={prefixCls('color-picker-range')}
                  onChange={handleAlphaChange}
                />
              </div>
            )}
          </div>

          <span
            className={classNames(
              prefixCls('color-picker-preview'),
              !activeColor && prefixCls('color-picker-swatch-empty'),
            )}
            aria-hidden="true"
          >
            {previewCssColor && (
              <span
                className={prefixCls('color-picker-swatch-inner')}
                style={{ backgroundColor: previewCssColor }}
              />
            )}
          </span>
        </div>

        {/* HEX 输入与清除 */}
        <div className={prefixCls('color-picker-input-row')}>
          <label
            htmlFor={hexInputId}
            className={prefixCls('color-picker-hex-label')}
          >
            {locale.colorPicker.hexLabel}
          </label>
          <input
            id={hexInputId}
            type="text"
            value={hexDraft}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            className={prefixCls('color-picker-hex-input')}
            onFocus={() => setIsEditingHex(true)}
            onChange={(e) => {
              setIsEditingHex(true);
              setHexDraft(e.target.value);
            }}
            onBlur={commitHexDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitHexDraft();
              }
            }}
          />
          {allowClear && (
            <button
              type="button"
              disabled={disabled || !activeColor}
              className={prefixCls('color-picker-clear-btn')}
              onClick={handleClear}
            >
              {locale.colorPicker.clear}
            </button>
          )}
        </div>

        {/* 推荐色板 */}
        {presets && presets.length > 0 && (
          <div className={prefixCls('color-picker-presets')}>
            {presets.map((group, groupIndex) => (
              <div
                key={groupIndex}
                className={prefixCls('color-picker-preset-group')}
              >
                <div className={prefixCls('color-picker-preset-label')}>
                  {group.label || locale.colorPicker.presets}
                </div>
                <div className={prefixCls('color-picker-preset-list')}>
                  {group.colors.map((presetRaw, idx) => {
                    const parsedPreset = parseColor(presetRaw);
                    if (!parsedPreset) return null;
                    const presetHex = formatColor(
                      parsedPreset,
                      'hex',
                      includeAlpha,
                    );
                    const isSelected =
                      Boolean(activeColor) &&
                      presetHex.toLowerCase() === formattedHex.toLowerCase();
                    return (
                      <button
                        key={`${presetHex}-${idx}`}
                        type="button"
                        aria-label={presetHex}
                        aria-pressed={isSelected}
                        disabled={disabled}
                        className={classNames(
                          prefixCls('color-picker-preset-item'),
                          isSelected &&
                            prefixCls('color-picker-preset-item-active'),
                        )}
                        style={{
                          backgroundColor: toCssColor(
                            parsedPreset,
                            includeAlpha,
                          ),
                        }}
                        onClick={() => commitColor(parsedPreset)}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    ) : null;

    return (
      <div
        ref={(node) => {
          wrapperRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref)
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
        }}
        className={rootCls}
        style={style}
        onMouseEnter={trigger === 'hover' ? handleMouseEnter : undefined}
        onMouseLeave={trigger === 'hover' ? handleMouseLeave : undefined}
      >
        <button
          type="button"
          disabled={disabled}
          aria-label={locale.colorPicker.triggerAriaLabel}
          aria-haspopup="dialog"
          aria-expanded={currentOpen}
          aria-controls={currentOpen ? panelId : undefined}
          aria-invalid={resolvedStatus === 'error' || undefined}
          className={prefixCls('color-picker-trigger')}
          onClick={handleTriggerClick}
          onFocus={trigger === 'hover' ? handleMouseEnter : undefined}
        >
          <span
            className={classNames(
              prefixCls('color-picker-swatch'),
              !activeColor && prefixCls('color-picker-swatch-empty'),
            )}
          >
            {previewCssColor && (
              <span
                className={prefixCls('color-picker-swatch-inner')}
                style={{ backgroundColor: previewCssColor }}
              />
            )}
          </span>
          {renderedText !== null && (
            <span className={prefixCls('color-picker-text')}>
              {renderedText}
            </span>
          )}
        </button>

        {allowClear && activeColor && !disabled && (
          <button
            type="button"
            aria-label={locale.colorPicker.clear}
            className={prefixCls('color-picker-trigger-clear')}
            onClick={handleClear}
          >
            <Close size={12} />
          </button>
        )}

        {popupNode && renderOverlayPortal(popupNode, resolveContainer)}
      </div>
    );
  },
);

ColorPicker.displayName = 'ColorPicker';
