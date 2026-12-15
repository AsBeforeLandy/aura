import React, { forwardRef, useEffect, useMemo, useRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { CheckCircleFilled, Refresh } from '@aura-react-comp/icons';
import { Spin } from '../spin';
import { useLocale } from '../locale';
import {
  generateQRMatrix,
  qrMatrixToSvgPath,
  type QRCodeErrorLevel,
} from './utils';
import './index.less';

export { generateQRMatrix };
export type { QRCodeErrorLevel };

/** 二维码状态 */
export type QRCodeStatus = 'active' | 'expired' | 'loading' | 'scanned';

/** 二维码渲染模式 */
export type QRCodeType = 'svg' | 'canvas';

/** 自定义状态覆层渲染入参 */
export interface QRCodeStatusRenderInfo {
  /** 当前非 active 状态 */
  status: Exclude<QRCodeStatus, 'active'>;
  /** 刷新回调 */
  onRefresh?: () => void;
}

/** QRCode 二维码组件属性 */
export interface QRCodeProps {
  /** 编码后的扫描内容（URL 或任意 UTF-8 文本） */
  value: string;
  /**
   * 渲染模式
   * @default 'svg'
   */
  type?: QRCodeType;
  /** 中心嵌入 Logo 图片地址 */
  icon?: string;
  /**
   * 二维码尺寸（px）
   * @default 160
   */
  size?: number;
  /**
   * 中心 Logo 尺寸（px）
   * @default 40
   */
  iconSize?: number;
  /** 二维码前景色（缺省跟随主题文字色 `currentColor`） */
  color?: string;
  /** 二维码背景色（缺省跟随主题容器底色） */
  bgColor?: string;
  /**
   * 是否展示外边框
   * @default true
   */
  bordered?: boolean;
  /**
   * 纠错等级（容错率：L 7% / M 15% / Q 25% / H 30%；含中心 Logo 建议 H）
   * @default 'M'
   */
  errorLevel?: QRCodeErrorLevel;
  /**
   * 二维码业务状态
   * @default 'active'
   */
  status?: QRCodeStatus;
  /** 过期状态点击刷新按钮回调 */
  onRefresh?: () => void;
  /** 自定义非 active 状态覆盖层渲染 */
  statusRender?: (info: QRCodeStatusRenderInfo) => React.ReactNode;
  /** 无障碍标签（缺省基于 value 生成） */
  'aria-label'?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const QUIET_ZONE = 2;

export const QRCode = forwardRef<HTMLDivElement, QRCodeProps>(
  (
    {
      value,
      type = 'svg',
      icon,
      size = 160,
      iconSize = 40,
      color,
      bgColor,
      bordered = true,
      errorLevel = 'M',
      status = 'active',
      onRefresh,
      statusRender,
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const safeSize =
      typeof size === 'number' && Number.isFinite(size) && size > 0
        ? size
        : 160;
    const safeIconSize =
      typeof iconSize === 'number' && Number.isFinite(iconSize) && iconSize > 0
        ? Math.min(iconSize, Math.round(safeSize * 0.36))
        : 40;

    const matrix = useMemo(
      () => generateQRMatrix(value, errorLevel),
      [value, errorLevel],
    );
    const viewSize = matrix.length + QUIET_ZONE * 2;
    const svgPath = useMemo(
      () => qrMatrixToSvgPath(matrix, QUIET_ZONE),
      [matrix],
    );

    // Canvas 模式按 DPR 绘制高清矩阵与可选中心 Logo
    useEffect(() => {
      if (type !== 'canvas') return undefined;
      const canvas = canvasRef.current;
      if (!canvas) return undefined;

      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas.getContext('2d');
      } catch {
        return undefined;
      }
      if (!ctx) return undefined;

      const dpr =
        typeof window !== 'undefined' && window.devicePixelRatio
          ? Math.min(window.devicePixelRatio, 3)
          : 1;
      canvas.width = safeSize * dpr;
      canvas.height = safeSize * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const computed =
        typeof window !== 'undefined' && containerRef.current
          ? window.getComputedStyle(containerRef.current)
          : null;
      const fgColor = color || computed?.color || 'currentColor';
      const background = bgColor || computed?.backgroundColor || 'transparent';

      ctx.clearRect(0, 0, safeSize, safeSize);
      if (background && background !== 'transparent') {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, safeSize, safeSize);
      }

      const cell = safeSize / viewSize;
      ctx.fillStyle = fgColor;
      for (let r = 0; r < matrix.length; r += 1) {
        const row = matrix[r];
        for (let c = 0; c < row.length; c += 1) {
          if (row[c]) {
            ctx.fillRect(
              (c + QUIET_ZONE) * cell,
              (r + QUIET_ZONE) * cell,
              Math.ceil(cell),
              Math.ceil(cell),
            );
          }
        }
      }

      if (!icon || typeof Image === 'undefined') return undefined;

      let cancelled = false;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled || !ctx) return;
        const pad = 4;
        const x = (safeSize - safeIconSize) / 2;
        const y = (safeSize - safeIconSize) / 2;
        if (background && background !== 'transparent') {
          ctx.fillStyle = background;
          ctx.fillRect(
            x - pad,
            y - pad,
            safeIconSize + pad * 2,
            safeIconSize + pad * 2,
          );
        }
        ctx.drawImage(img, x, y, safeIconSize, safeIconSize);
      };
      img.src = icon;

      return () => {
        cancelled = true;
      };
    }, [type, matrix, viewSize, safeSize, safeIconSize, color, bgColor, icon]);

    const resolvedAriaLabel =
      ariaLabel ?? (value ? `QRCode: ${value}` : 'QRCode');

    const renderStatusOverlay = () => {
      if (status === 'active') return null;
      if (statusRender) {
        return (
          <div className={prefixCls('qrcode-mask')}>
            {statusRender({ status, onRefresh })}
          </div>
        );
      }

      if (status === 'loading') {
        return (
          <div className={prefixCls('qrcode-mask')} role="status">
            <Spin size="sm" />
            <span className={prefixCls('qrcode-mask-text')}>
              {locale.qrCode.loading}
            </span>
          </div>
        );
      }

      if (status === 'expired') {
        return (
          <div className={prefixCls('qrcode-mask')}>
            <span className={prefixCls('qrcode-mask-text')}>
              {locale.qrCode.expired}
            </span>
            {onRefresh && (
              <button
                type="button"
                className={prefixCls('qrcode-refresh-btn')}
                onClick={onRefresh}
              >
                <Refresh size={14} />
                <span>{locale.qrCode.refresh}</span>
              </button>
            )}
          </div>
        );
      }

      return (
        <div className={prefixCls('qrcode-mask')}>
          <span className={prefixCls('qrcode-scanned-icon')} aria-hidden="true">
            <CheckCircleFilled size={20} />
          </span>
          <span className={prefixCls('qrcode-mask-text')}>
            {locale.qrCode.scanned}
          </span>
        </div>
      );
    };

    const rootCls = classNames(
      prefixCls('qrcode'),
      bordered && prefixCls('qrcode-bordered'),
      status !== 'active' && prefixCls(`qrcode-${status}`),
      className,
    );

    const rootStyle: React.CSSProperties = {
      width: safeSize,
      height: safeSize,
      ...(color ? { color } : undefined),
      ...(bgColor ? { backgroundColor: bgColor } : undefined),
      ...style,
    };

    return (
      <div
        ref={(node) => {
          containerRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref)
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
        }}
        className={rootCls}
        style={rootStyle}
      >
        <div
          className={prefixCls('qrcode-stage')}
          role="img"
          aria-label={resolvedAriaLabel}
        >
          {type === 'canvas' ? (
            <canvas
              ref={canvasRef}
              className={prefixCls('qrcode-canvas')}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <>
              <svg
                className={prefixCls('qrcode-svg')}
                viewBox={`0 0 ${viewSize} ${viewSize}`}
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                <rect
                  x={0}
                  y={0}
                  width={viewSize}
                  height={viewSize}
                  fill={bgColor || 'transparent'}
                />
                <path d={svgPath} fill={color || 'currentColor'} />
              </svg>
              {icon && (
                <span
                  className={prefixCls('qrcode-icon-wrap')}
                  style={{
                    width: safeIconSize,
                    height: safeIconSize,
                    ...(bgColor ? { backgroundColor: bgColor } : undefined),
                  }}
                >
                  <img src={icon} alt="" className={prefixCls('qrcode-icon')} />
                </span>
              )}
            </>
          )}
        </div>

        {renderStatusOverlay()}
      </div>
    );
  },
);

QRCode.displayName = 'QRCode';
