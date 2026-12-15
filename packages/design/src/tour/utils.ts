import {
  computeAnchoredPosition,
  type AnchoredPlacement,
} from '../_utils/overlay';

/** 漫游引导卡片视觉风格 */
export type TourType = 'default' | 'primary';

/** 漫游引导卡片方位 */
export type TourPlacement = AnchoredPlacement;

/** 目标元素几何边界 */
export interface TourTargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

/** 镂空高亮框几何参数 */
export interface TourHighlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
}

/** 钳制当前步骤索引到合法区间 [0, total - 1] */
export function clampStepIndex(index: number, total: number): number {
  if (total <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(total - 1, Math.max(0, Math.trunc(index)));
}

/** 解析步骤目标元素（支持回调返回或直接传 DOM 节点） */
export function resolveTargetElement(
  target?: (() => HTMLElement | null) | HTMLElement | null,
): HTMLElement | null {
  if (!target) return null;
  if (typeof target === 'function') {
    try {
      return target() ?? null;
    } catch {
      return null;
    }
  }
  return target;
}

/** 计算带安全留白的 SVG 镂空高亮区域 */
export function getHighlightRect(
  rect: TourTargetRect,
  padding = 6,
  radius = 8,
): TourHighlightRect {
  return {
    x: Math.max(0, Math.round(rect.left - padding)),
    y: Math.max(0, Math.round(rect.top - padding)),
    width: Math.max(0, Math.round(rect.width + padding * 2)),
    height: Math.max(0, Math.round(rect.height + padding * 2)),
    rx: radius,
  };
}

/** 计算引导卡片的视口固定定位坐标（无 target 时自动视口居中） */
export function computeTourCardPosition(
  targetRect: TourTargetRect | null,
  cardSize: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: TourPlacement = 'bottom',
  gap = 12,
  padding = 12,
): { top: number; left: number; actualPlacement: TourPlacement | 'center' } {
  if (!targetRect) {
    const left = Math.max(
      padding,
      Math.round((viewport.width - cardSize.width) / 2),
    );
    const top = Math.max(
      padding,
      Math.round((viewport.height - cardSize.height) / 2),
    );
    return { top, left, actualPlacement: 'center' };
  }

  return computeAnchoredPosition(
    targetRect,
    cardSize,
    viewport,
    placement,
    gap,
    padding,
  );
}
