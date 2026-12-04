import React, { forwardRef, useEffect, useState, useMemo, useRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { renderOverlayPortal } from '../_utils/overlay';
import { useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import './index.less';

export interface SpinProps {
  /**
   * 加载指示器尺寸
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 是否加载中
   * @default true
   */
  spinning?: boolean;
  /**
   * 是否开启全屏遮罩加载模式
   * @default false
   */
  fullscreen?: boolean;
  /**
   * 延迟显示加载指示器（ms），避免快速加载时闪烁
   * @default 0
   */
  delay?: number;
  /**
   * 加载动画样式
   * @default 'default'
   */
  variant?: 'default' | 'dot';
  /**
   * 加载提示文字
   */
  tip?: React.ReactNode;
  /**
   * 自定义加载图标
   */
  indicator?: React.ReactNode;
  /**
   * 包裹的内容（加载时半透明并启用 inert 防止键盘穿透）
   */
  children?: React.ReactNode;
  /**
   * 自定义类名
   */
  className?: string;
  /**
   * 自定义样式
   */
  style?: React.CSSProperties;
}

/** 尺寸 → 像素映射 */
const SIZE_MAP: Record<string, number> = { sm: 16, md: 24, lg: 36 };

/**
 * 内联 Spinner SVG：底层半透明轨道圆 + 顶层追逐弧线
 */
const SpinnerSvg: React.FC<{
  pixelSize: number;
  className?: string;
}> = ({ pixelSize, className }) => {
  const strokeWidth = pixelSize <= 16 ? 2.5 : pixelSize <= 24 ? 2.5 : 3;
  const center = pixelSize / 2;
  const radius = center - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${pixelSize} ${pixelSize}`}
      width={pixelSize}
      height={pixelSize}
      aria-hidden="true"
      fill="none"
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        opacity={0.18}
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={`${arcLength} ${circumference}`}
      />
    </svg>
  );
};

/**
 * 点状加载动画 — 三个弹跳圆点
 */
const DotIndicator: React.FC<{ className?: string }> = ({ className }) => (
  <span className={className} aria-hidden="true">
    <span className={prefixCls('spin-dot-item')} />
    <span className={prefixCls('spin-dot-item')} />
    <span className={prefixCls('spin-dot-item')} />
  </span>
);

export const Spin = forwardRef<HTMLDivElement, SpinProps>(
  (
    {
      size,
      spinning: spinningProp = true,
      fullscreen = false,
      delay = 0,
      variant = 'default',
      tip,
      indicator,
      children,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const pixelSize = SIZE_MAP[resolvedSize] ?? 24;
    const contentRef = useRef<HTMLDivElement | null>(null);

    // delay 防闪烁：依赖 spinningProp 与 delay，每次由 false 切 true 均重新计时
    const [showSpinner, setShowSpinner] = useState(
      () => spinningProp && delay <= 0,
    );
    useEffect(() => {
      if (!spinningProp) {
        setShowSpinner(false);
        return undefined;
      }
      if (delay <= 0) {
        setShowSpinner(true);
        return undefined;
      }
      setShowSpinner(false);
      const timer = setTimeout(() => setShowSpinner(true), delay);
      return () => clearTimeout(timer);
    }, [spinningProp, delay]);

    // 合并 spinning 状态：外部 spinning + 内部 delay
    const effectiveSpinning = spinningProp && (delay <= 0 || showSpinner);

    // 兼容 React 18 / 19：通过 DOM 属性切换 inert 防止遮罩下内容区键盘穿透
    useEffect(() => {
      const el = contentRef.current;
      if (!el) return;
      if (effectiveSpinning) {
        el.setAttribute('inert', '');
      } else {
        el.removeAttribute('inert');
      }
    }, [effectiveSpinning]);

    // 构建默认指示器
    const defaultIndicator = useMemo(() => {
      if (indicator) return indicator;
      if (variant === 'dot') {
        return <DotIndicator className={prefixCls('spin-dot')} />;
      }
      return (
        <SpinnerSvg pixelSize={pixelSize} className={prefixCls('spin-svg')} />
      );
    }, [indicator, variant, pixelSize]);

    const ariaLabel = typeof tip === 'string' ? tip : locale.common.loadingText;

    // 核心 spin 元素
    const spinElement = (
      <div className={prefixCls('spin-indicator')}>
        {defaultIndicator}
        {tip && <span className={prefixCls('spin-tip')}>{tip}</span>}
      </div>
    );

    // 全屏模式：通过 Portal 挂载全屏遮罩
    if (fullscreen) {
      if (!effectiveSpinning) return null;
      const fullscreenCls = classNames(
        prefixCls('spin'),
        prefixCls('spin-fullscreen'),
        prefixCls(`spin-${resolvedSize}`),
        className,
      );
      return (
        <>
          {renderOverlayPortal(
            <div
              ref={ref}
              className={fullscreenCls}
              style={style}
              role="status"
              aria-label={ariaLabel}
            >
              {spinElement}
            </div>,
          )}
        </>
      );
    }

    // 无 children：独立显示
    if (!children) {
      const cls = classNames(
        prefixCls('spin'),
        prefixCls(`spin-${resolvedSize}`),
        !effectiveSpinning && prefixCls('spin-hidden'),
        className,
      );
      return (
        <div
          ref={ref}
          className={cls}
          style={style}
          role="status"
          aria-label={ariaLabel}
        >
          {effectiveSpinning && spinElement}
        </div>
      );
    }

    // 有 children：包裹模式
    const containerCls = classNames(
      prefixCls('spin-container'),
      effectiveSpinning && prefixCls('spin-spinning'),
      className,
    );

    return (
      <div ref={ref} className={containerCls} style={style}>
        {effectiveSpinning && (
          <div
            className={prefixCls('spin-overlay')}
            role="status"
            aria-label={ariaLabel}
          >
            {spinElement}
          </div>
        )}
        <div
          ref={contentRef}
          className={classNames(
            prefixCls('spin-content'),
            effectiveSpinning && prefixCls('spin-content-blur'),
          )}
          aria-busy={effectiveSpinning}
        >
          {children}
        </div>
      </div>
    );
  },
);

Spin.displayName = 'Spin';
