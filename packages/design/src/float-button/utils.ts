import type { AnchoredPlacement } from '../_utils/overlay';

/** 悬浮按钮形状 */
export type FloatButtonShape = 'circle' | 'square';

/** 悬浮按钮类型 */
export type FloatButtonType = 'default' | 'primary';

/** 悬浮按钮组展开方向 */
export type FloatButtonGroupPlacement = 'top' | 'bottom' | 'left' | 'right';

/** 读取滚动容器（Window 或 HTMLElement）当前垂直滚动距离 */
export function getScrollTop(
  target: HTMLElement | Window | null | undefined,
): number {
  if (!target || typeof window === 'undefined') return 0;
  if (target === window) {
    return (
      window.pageYOffset ??
      document.documentElement.scrollTop ??
      document.body.scrollTop ??
      0
    );
  }
  return (target as HTMLElement).scrollTop ?? 0;
}

/** 设置滚动容器的垂直滚动距离 */
export function setScrollTop(
  target: HTMLElement | Window | null | undefined,
  value: number,
): void {
  if (!target || typeof window === 'undefined') return;
  const safeValue = Math.max(0, value);
  if (target === window) {
    if (typeof window.scrollTo === 'function') {
      window.scrollTo(window.scrollX ?? 0, safeValue);
    }
    if (document.documentElement) {
      document.documentElement.scrollTop = safeValue;
    }
    if (document.body) {
      document.body.scrollTop = safeValue;
    }
    return;
  }
  (target as HTMLElement).scrollTop = safeValue;
}

/** 三次缓入缓出插值函数 */
export function easeInOutCubic(
  elapsed: number,
  startValue: number,
  delta: number,
  duration: number,
): number {
  if (duration <= 0) return startValue + delta;
  const t = Math.min(1, Math.max(0, elapsed / duration));
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return startValue + delta * eased;
}

/** 检测用户系统是否偏好减少动态效果 */
export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** 根据按钮组展开方向推断 Tooltip 推荐弹出方位 */
export function getTooltipPlacementByGroup(
  placement?: FloatButtonGroupPlacement,
): AnchoredPlacement {
  if (placement === 'left' || placement === 'right') {
    return 'top';
  }
  return 'left';
}
