import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  buildWatermarkLayerCssText,
  buildWatermarkSvgDataUri,
  normalizeWatermarkLines,
  resolveFontSize,
  resolveFontStyle,
  resolveFontWeight,
  resolveWatermarkMetrics,
  type WatermarkFont,
} from './utils';
import './index.less';

export type { WatermarkFont };

/** Watermark 防泄密水印组件属性 */
export interface WatermarkProps {
  /** 水印文字内容，支持单行字符串或多行字符串数组 */
  content?: string | string[];
  /** 水印图片地址（优先于文字绘制；加载失败时自动降级展示文字） */
  image?: string;
  /**
   * 单个水印单元宽度（px）
   * @default 120
   */
  width?: number;
  /**
   * 单个水印单元高度（px）
   * @default 64
   */
  height?: number;
  /**
   * 水印旋转角度（deg）
   * @default -22
   */
  rotate?: number;
  /**
   * 水印覆盖层 z-index 层级
   * @default 9
   */
  zIndex?: number;
  /**
   * 水印单元之间的水平与垂直间距 [gapX, gapY]（px）
   * @default [100, 100]
   */
  gap?: [number, number];
  /** 水印距离容器左上角的偏移量 [offsetLeft, offsetTop]（px），默认 `[gapX / 2, gapY / 2]` */
  offset?: [number, number];
  /** 水印文字字体样式配置 */
  font?: WatermarkFont;
  /**
   * 是否允许嵌套弹层语义继承水印标记
   * @default true
   */
  inherit?: boolean;
  /** 被水印覆盖保护的内容 */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 尝试在 Canvas 2D 上绘制水印，不可用或导出为空时返回 null 以便降级为 SVG */
function renderCanvasWatermark(params: {
  lines: string[];
  imgElement?: HTMLImageElement | null;
  metrics: ReturnType<typeof resolveWatermarkMetrics>;
  font?: WatermarkFont;
  resolvedColor: string;
  useDefaultOpacity: boolean;
}): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  const { lines, imgElement, metrics, font, resolvedColor, useDefaultOpacity } =
    params;
  const dpr =
    typeof window !== 'undefined' && window.devicePixelRatio
      ? Math.min(window.devicePixelRatio, 3)
      : 1;

  canvas.width = metrics.tileWidth * dpr;
  canvas.height = metrics.tileHeight * dpr;

  const fontSize = resolveFontSize(font?.fontSize);
  const fontWeight = resolveFontWeight(font?.fontWeight);
  const fontStyle = resolveFontStyle(font?.fontStyle);
  const fontFamily = font?.fontFamily || 'sans-serif';
  const textAlign = font?.textAlign || 'center';
  const lineHeight = fontSize * 1.45;
  const radians = (metrics.rotate * Math.PI) / 180;

  const centers: Array<[number, number]> = [
    [metrics.tileWidth / 4, metrics.tileHeight / 4],
    [(metrics.tileWidth * 3) / 4, (metrics.tileHeight * 3) / 4],
  ];

  const drawSingleMark = (cx: number, cy: number) => {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(cx, cy);
    ctx.rotate(radians);
    ctx.globalAlpha = useDefaultOpacity ? 0.15 : 1;

    if (imgElement) {
      ctx.drawImage(
        imgElement,
        -metrics.markWidth / 2,
        -metrics.markHeight / 2,
        metrics.markWidth,
        metrics.markHeight,
      );
    } else if (lines.length > 0) {
      ctx.fillStyle = resolvedColor;
      ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'middle';
      const startY = -((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, index) => {
        ctx.fillText(line, 0, startY + index * lineHeight);
      });
    }

    ctx.restore();
  };

  try {
    centers.forEach(([cx, cy]) => drawSingleMark(cx, cy));
    const dataUrl = canvas.toDataURL('image/png');
    if (!dataUrl || dataUrl === 'data:,') {
      return null;
    }
    return dataUrl;
  } catch {
    return null;
  }
}

export const Watermark = forwardRef<HTMLDivElement, WatermarkProps>(
  (
    {
      content,
      image,
      width = 120,
      height = 64,
      rotate = -22,
      zIndex = 9,
      gap = [100, 100],
      offset,
      font,
      inherit = true,
      children,
      className,
      style,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const layerRef = useRef<HTMLDivElement | null>(null);
    const observerRef = useRef<MutationObserver | null>(null);
    const expectedCssRef = useRef<string>('');
    const isMutatingRef = useRef(false);

    const lines = useMemo(() => normalizeWatermarkLines(content), [content]);
    const hasWatermark = Boolean(image) || lines.length > 0;

    const gapX = gap[0];
    const gapY = gap[1];
    const offsetX = offset?.[0];
    const offsetY = offset?.[1];

    const metrics = useMemo(
      () =>
        resolveWatermarkMetrics({
          width,
          height,
          gap: [gapX, gapY],
          offset:
            offsetX !== undefined && offsetY !== undefined
              ? [offsetX, offsetY]
              : undefined,
          rotate,
        }),
      [width, height, gapX, gapY, offsetX, offsetY, rotate],
    );

    const fontColor = font?.color;
    const fontSize = font?.fontSize;
    const fontWeight = font?.fontWeight;
    const fontStyle = font?.fontStyle;
    const fontFamily = font?.fontFamily;
    const textAlign = font?.textAlign;

    const normalizedFont = useMemo<WatermarkFont>(
      () => ({
        color: fontColor,
        fontSize,
        fontWeight,
        fontStyle,
        fontFamily,
        textAlign,
      }),
      [fontColor, fontSize, fontWeight, fontStyle, fontFamily, textAlign],
    );

    const resolveEffectiveColor = useCallback((): {
      color: string;
      useDefaultOpacity: boolean;
    } => {
      if (fontColor) {
        return { color: fontColor, useDefaultOpacity: false };
      }
      if (typeof window !== 'undefined' && containerRef.current) {
        const computed = window.getComputedStyle(containerRef.current);
        const tokenColor = computed.getPropertyValue('--aura-text').trim();
        if (tokenColor) {
          return { color: tokenColor, useDefaultOpacity: true };
        }
        if (computed.color) {
          return { color: computed.color, useDefaultOpacity: true };
        }
      }
      return { color: 'currentColor', useDefaultOpacity: true };
    }, [fontColor]);

    // 将水印节点挂载/重建到容器内，并在变更期间暂停防篡改告警
    const mountWatermarkLayer = useCallback(
      (dataUrl: string) => {
        const container = containerRef.current;
        if (!container || typeof document === 'undefined') return;

        isMutatingRef.current = true;
        try {
          if (layerRef.current && layerRef.current.parentNode === container) {
            container.removeChild(layerRef.current);
          }

          const layer = document.createElement('div');
          const cssText = buildWatermarkLayerCssText({
            dataUrl,
            backgroundSize: metrics.tileWidth,
            zIndex,
            offsetLeft: metrics.offsetLeft,
            offsetTop: metrics.offsetTop,
          });
          expectedCssRef.current = cssText;

          layer.className = prefixCls('watermark-layer');
          layer.setAttribute('aria-hidden', 'true');
          layer.setAttribute('data-aura-watermark', 'true');
          layer.setAttribute('style', cssText);

          container.appendChild(layer);
          layerRef.current = layer;
        } finally {
          isMutatingRef.current = false;
        }
      },
      [metrics.tileWidth, metrics.offsetLeft, metrics.offsetTop, zIndex],
    );

    useEffect(() => {
      const container = containerRef.current;
      if (!container || typeof document === 'undefined') return undefined;

      if (!hasWatermark) {
        if (layerRef.current && layerRef.current.parentNode === container) {
          container.removeChild(layerRef.current);
          layerRef.current = null;
        }
        return undefined;
      }

      let cancelled = false;
      let currentDataUrl = '';

      const applyWithDataUrl = (url: string) => {
        if (cancelled) return;
        currentDataUrl = url;
        mountWatermarkLayer(url);

        if (observerRef.current) {
          observerRef.current.disconnect();
          observerRef.current = null;
        }

        if (typeof MutationObserver !== 'undefined') {
          const observer = new MutationObserver((mutations) => {
            if (isMutatingRef.current || cancelled) return;
            const currentLayer = layerRef.current;
            const needsRestore = mutations.some((mutation) => {
              if (mutation.type === 'childList') {
                return Array.from(mutation.removedNodes).some(
                  (node) => node === currentLayer,
                );
              }
              if (
                mutation.type === 'attributes' &&
                mutation.target === currentLayer
              ) {
                return true;
              }
              return false;
            });

            if (needsRestore && currentDataUrl) {
              mountWatermarkLayer(currentDataUrl);
            }
          });

          observer.observe(container, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'hidden', 'aria-hidden'],
          });
          observerRef.current = observer;
        }
      };

      const { color, useDefaultOpacity } = resolveEffectiveColor();

      const drawTextOrSvgFallback = (imgElement?: HTMLImageElement | null) => {
        const canvasUrl = renderCanvasWatermark({
          lines,
          imgElement,
          metrics,
          font: normalizedFont,
          resolvedColor: color,
          useDefaultOpacity,
        });
        const finalUrl =
          canvasUrl ??
          buildWatermarkSvgDataUri({
            lines,
            image: imgElement
              ? image
              : image && lines.length === 0
                ? image
                : undefined,
            metrics,
            font: normalizedFont,
            resolvedColor: color,
            useDefaultOpacity,
          });
        applyWithDataUrl(finalUrl);
      };

      if (image && typeof Image !== 'undefined') {
        // 先用 SVG 兜底立即渲染，图片加载完成后升级为高清 Canvas 位图
        applyWithDataUrl(
          buildWatermarkSvgDataUri({
            lines,
            image,
            metrics,
            font: normalizedFont,
            resolvedColor: color,
            useDefaultOpacity,
          }),
        );

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
          if (!cancelled) {
            drawTextOrSvgFallback(img);
          }
        };
        img.onerror = () => {
          if (!cancelled && lines.length > 0) {
            drawTextOrSvgFallback(null);
          }
        };
        img.src = image;
      } else {
        drawTextOrSvgFallback(null);
      }

      return () => {
        cancelled = true;
        if (observerRef.current) {
          observerRef.current.disconnect();
          observerRef.current = null;
        }
        if (layerRef.current && layerRef.current.parentNode === container) {
          isMutatingRef.current = true;
          container.removeChild(layerRef.current);
          layerRef.current = null;
          isMutatingRef.current = false;
        }
      };
    }, [
      hasWatermark,
      image,
      lines,
      metrics,
      normalizedFont,
      resolveEffectiveColor,
      mountWatermarkLayer,
    ]);

    const rootCls = classNames(prefixCls('watermark'), className);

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
        style={style}
        data-watermark-inherit={inherit ? 'true' : 'false'}
      >
        {children}
      </div>
    );
  },
);

Watermark.displayName = 'Watermark';
