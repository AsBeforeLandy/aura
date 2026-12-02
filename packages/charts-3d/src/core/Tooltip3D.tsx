import React from 'react';

/** 3D 提示框单行指标项 */
export interface Tooltip3DItem {
  /** 指标标签名称 */
  label: string;
  /** 指标展示值（支持字符串、数值或自定义节点） */
  value: React.ReactNode;
  /** 可选系列指示色点（通常来自 3D 图元或系列色板） */
  color?: string;
}

/** 提示框约束边界尺寸（通常为画布或视口宽高） */
export interface Tooltip3DBounds {
  width: number;
  height: number;
}

/** 提示框相对锚点的偏移量（像素） */
export interface Tooltip3DOffset {
  x?: number;
  y?: number;
}

/** computeTooltip3DPosition 纯函数入参 */
export interface Tooltip3DPositionOptions {
  /** 锚点 X 坐标（像素） */
  x: number;
  /** 锚点 Y 坐标（像素） */
  y: number;
  /** 画布或视口边界尺寸；缺省或非正值时不做翻转与裁剪 */
  bounds?: Tooltip3DBounds;
  /** 提示框预估或实测宽度（像素）。@default 200 */
  width?: number;
  /** 提示框预估或实测高度（像素）。@default 88 */
  height?: number;
  /** 提示框与锚点之间的偏移量（像素），支持统一数值或 { x, y }。@default 12 */
  offset?: number | Tooltip3DOffset;
  /** 距边界四周的安全留白（像素）。@default 8 */
  padding?: number;
}

/** computeTooltip3DPosition 纯函数返回值 */
export interface Tooltip3DPositionResult {
  /** 最终水平定位 left（像素） */
  left: number;
  /** 最终垂直定位 top（像素） */
  top: number;
  /** 水平放置方位：默认位于锚点右侧，超出右边界时自动翻转至左侧 */
  placementX: 'right' | 'left';
  /** 垂直放置方位：默认位于锚点上方，超出顶边界时自动翻转至下方 */
  placementY: 'top' | 'bottom';
}

export interface Tooltip3DProps {
  /** 是否展示提示框 */
  visible: boolean;
  /** 锚点相对定位容器的 X 坐标（像素） */
  x: number;
  /** 锚点相对定位容器的 Y 坐标（像素） */
  y: number;
  /** 提示框顶部标题 */
  title?: React.ReactNode;
  /** 结构化多行指标列表 */
  items?: Tooltip3DItem[];
  /** 自定义主体内容；传入后替代 items 渲染 */
  content?: React.ReactNode;
  /** 容器或视口边界尺寸，用于防边缘溢出自动翻转 */
  bounds?: Tooltip3DBounds;
  /** 相对锚点的间距偏移（像素），支持统一数值或 { x, y }。@default 12 */
  offset?: number | Tooltip3DOffset;
  /** 自定义根元素类名 */
  className?: string;
  /** 自定义根元素内联样式 */
  style?: React.CSSProperties;
}

const DEFAULT_TOOLTIP_WIDTH = 200;
const DEFAULT_TOOLTIP_HEIGHT = 88;
const DEFAULT_OFFSET = 12;
const DEFAULT_PADDING = 8;

function toFiniteNumber(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeOffset(offset?: number | Tooltip3DOffset): {
  x: number;
  y: number;
} {
  if (typeof offset === 'number') {
    const safe = toFiniteNumber(offset, DEFAULT_OFFSET);
    return { x: safe, y: safe };
  }
  return {
    x: toFiniteNumber(offset?.x, DEFAULT_OFFSET),
    y: toFiniteNumber(offset?.y, DEFAULT_OFFSET),
  };
}

function clampToBounds(
  candidate: number,
  size: number,
  limit: number,
  padding: number,
): number {
  const maxPos = limit - size - padding;
  if (maxPos < padding) {
    // 容器尺寸小于「提示框 + 两侧留白」时，尽可能保证左侧/顶部不被裁切
    return Math.max(0, Math.min(candidate, Math.max(0, limit - size)));
  }
  return Math.min(Math.max(candidate, padding), maxPos);
}

/**
 * 计算 2D 悬浮提示框的定位坐标与翻转方向（纯函数，SSR 安全）。
 *
 * 默认策略：位于锚点右上方（不遮挡指针与 3D 目标图元）。
 * 边界保护：传入合法 bounds 后，若右侧或顶部空间不足则自动向对侧翻转，
 * 并在极端窄/矮容器内收敛到可视区域。
 */
export function computeTooltip3DPosition(
  options: Tooltip3DPositionOptions,
): Tooltip3DPositionResult {
  const x = toFiniteNumber(options.x, 0);
  const y = toFiniteNumber(options.y, 0);
  const width =
    typeof options.width === 'number' &&
    Number.isFinite(options.width) &&
    options.width > 0
      ? options.width
      : DEFAULT_TOOLTIP_WIDTH;
  const height =
    typeof options.height === 'number' &&
    Number.isFinite(options.height) &&
    options.height > 0
      ? options.height
      : DEFAULT_TOOLTIP_HEIGHT;
  const padding = Math.max(0, toFiniteNumber(options.padding, DEFAULT_PADDING));
  const { x: offsetX, y: offsetY } = normalizeOffset(options.offset);

  const hasWidthBound =
    options.bounds !== undefined &&
    Number.isFinite(options.bounds.width) &&
    options.bounds.width > 0;
  const hasHeightBound =
    options.bounds !== undefined &&
    Number.isFinite(options.bounds.height) &&
    options.bounds.height > 0;

  // 水平方向：优先放锚点右侧；超出右边界时翻转至锚点左侧
  let placementX: 'right' | 'left' = 'right';
  let left = x + offsetX;
  if (hasWidthBound && options.bounds) {
    const boundW = options.bounds.width;
    if (left + width + padding > boundW) {
      placementX = 'left';
      left = x - offsetX - width;
    }
    left = clampToBounds(left, width, boundW, padding);
  }

  // 垂直方向：优先放锚点上方；超出顶边界时翻转至锚点下方
  let placementY: 'top' | 'bottom' = 'top';
  let top = y - offsetY - height;
  if (hasHeightBound && options.bounds) {
    const boundH = options.bounds.height;
    if (top < padding) {
      placementY = 'bottom';
      top = y + offsetY;
    }
    top = clampToBounds(top, height, boundH, padding);
  }

  return {
    left,
    top,
    placementX,
    placementY,
  };
}

/** 结合标题与指标行数估算提示框尺寸，避免首次挂载前测量导致的闪跳 */
function estimateTooltipSize(
  title: React.ReactNode,
  items: Tooltip3DItem[] | undefined,
  content: React.ReactNode,
): { width: number; height: number } {
  const hasTitle = title !== undefined && title !== null && title !== '';
  const itemCount = items?.length ?? 0;
  const hasContent = content !== undefined && content !== null;

  const titleHeight = hasTitle ? 24 : 0;
  const bodyHeight = hasContent ? 44 : itemCount > 0 ? itemCount * 22 : 0;
  const height = Math.max(48, 20 + titleHeight + bodyHeight);

  return {
    width: DEFAULT_TOOLTIP_WIDTH,
    height,
  };
}

const ROOT_BASE_STYLE: React.CSSProperties = {
  position: 'absolute',
  zIndex: 20,
  minWidth: 140,
  maxWidth: 280,
  padding: 'var(--aura-spacing-2) var(--aura-spacing-3)',
  background: 'var(--aura-x-bubble-ai-bg, var(--aura-bg))',
  backdropFilter: 'var(--aura-x-glass-blur, blur(12px))',
  WebkitBackdropFilter: 'var(--aura-x-glass-blur, blur(12px))',
  border: '1px solid var(--aura-border)',
  borderRadius: 'var(--aura-radius-md)',
  boxShadow: 'var(--aura-shadow-lg)',
  color: 'var(--aura-text)',
  fontSize: 'var(--aura-font-size-xs)',
  lineHeight: 1.5,
  pointerEvents: 'none',
  userSelect: 'none',
  boxSizing: 'border-box',
};

/**
 * 统一的 3D 场景 2D HTML 毛玻璃悬浮提示框原语。
 *
 * 特性：
 * - 全部视觉属性基于 var(--aura-*) 设计令牌，自动适配亮暗双模式与多色板；
 * - 内置画布/视口边缘防溢出自动翻转（computeTooltip3DPosition）；
 * - 默认 pointer-events: none，不遮挡 Three.js 场景射线拾取与视角拖拽；
 * - SSR 安全，无 window/document 直接依赖。
 */
export function Tooltip3D({
  visible,
  x,
  y,
  title,
  items,
  content,
  bounds,
  offset,
  className,
  style,
}: Tooltip3DProps) {
  if (!visible) return null;

  const hasTitle = title !== undefined && title !== null && title !== '';
  const hasItems = Array.isArray(items) && items.length > 0;
  const hasContent = content !== undefined && content !== null;

  if (!hasTitle && !hasItems && !hasContent) return null;

  const estimated = estimateTooltipSize(title, items, content);
  const { left, top, placementX, placementY } = computeTooltip3DPosition({
    x,
    y,
    bounds,
    width: estimated.width,
    height: estimated.height,
    offset,
  });

  const mergedClassName = className
    ? `aura-chart3d-tooltip ${className}`
    : 'aura-chart3d-tooltip';

  return (
    <div
      role="tooltip"
      className={mergedClassName}
      data-placement-x={placementX}
      data-placement-y={placementY}
      style={{
        ...ROOT_BASE_STYLE,
        left,
        top,
        ...style,
      }}
    >
      {hasTitle ? (
        <div
          style={{
            color: 'var(--aura-text)',
            fontWeight: 600,
            marginBottom: hasItems || hasContent ? 'var(--aura-spacing-1)' : 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {title}
        </div>
      ) : null}

      {hasContent ? (
        <div style={{ color: 'var(--aura-text-secondary)' }}>{content}</div>
      ) : hasItems ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--aura-spacing-1)',
          }}
        >
          {items.map((item, index) => (
            <div
              key={`${item.label}-${index}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--aura-spacing-3)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--aura-spacing-1)',
                  color: 'var(--aura-text-secondary)',
                  minWidth: 0,
                }}
              >
                {item.color ? (
                  <span
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 'var(--aura-radius-full)',
                      background: item.color,
                      flex: '0 0 auto',
                    }}
                  />
                ) : null}
                <span>{item.label}</span>
              </span>
              <span
                style={{
                  color: 'var(--aura-text)',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

Tooltip3D.displayName = 'Tooltip3D';
