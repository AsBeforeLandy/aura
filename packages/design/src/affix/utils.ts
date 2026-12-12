/** 元素矩形位置快照 */
export interface AffixRectLike {
  top: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

/** 固钉定位模式 */
export type AffixMode = 'top' | 'bottom';

/** 固钉状态计算结果 */
export interface AffixCalcResult {
  /** 当前是否处于固定状态 */
  affixed: boolean;
  /** 内层固定定位样式 */
  fixedStyle?: {
    position: 'fixed';
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  };
  /** 外层占位容器尺寸锁定样式（防止页面跳动） */
  placeholderStyle?: {
    width: number;
    height: number;
  };
}

/** 判断目标容器是否为 Window */
export function isAffixWindow(
  target: Window | HTMLElement | null | undefined,
): target is Window {
  return (
    typeof window !== 'undefined' &&
    target !== null &&
    target !== undefined &&
    (target === window || 'innerHeight' in target)
  );
}

/** 解析固钉方向与偏移量（两者均未传时默认 offsetTop = 0） */
export function resolveAffixOffsets(
  offsetTop?: number,
  offsetBottom?: number,
): { mode: AffixMode; offset: number } {
  if (offsetBottom !== undefined && offsetTop === undefined) {
    return { mode: 'bottom', offset: offsetBottom };
  }
  return { mode: 'top', offset: offsetTop ?? 0 };
}

/** 获取滚动容器的可视边界矩形 */
export function getAffixTargetRect(
  target: Window | HTMLElement,
): AffixRectLike {
  if (isAffixWindow(target)) {
    return {
      top: 0,
      bottom: target.innerHeight,
      left: 0,
      width: target.innerWidth,
      height: target.innerHeight,
    };
  }
  const rect = target.getBoundingClientRect();
  return {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * 纯函数计算固钉是否触发及精确的 fixed 坐标与占位宽高：
 * 同时支持 Window 与自定义局部滚动容器，以及顶部固钉与底部固钉。
 */
export function calculateAffixState(
  placeholderRect: AffixRectLike,
  targetRect: AffixRectLike,
  windowInnerHeight: number,
  offsetTop?: number,
  offsetBottom?: number,
): AffixCalcResult {
  // 未布局或隐藏元素不触发固钉
  if (placeholderRect.width <= 0 && placeholderRect.height <= 0) {
    return { affixed: false };
  }

  const { mode, offset } = resolveAffixOffsets(offsetTop, offsetBottom);
  const lockedWidth = Math.round(placeholderRect.width);
  const lockedHeight = Math.round(placeholderRect.height);
  const fixedLeft = Math.round(placeholderRect.left);

  if (mode === 'top') {
    if (placeholderRect.top - targetRect.top <= offset) {
      return {
        affixed: true,
        fixedStyle: {
          position: 'fixed',
          top: Math.round(targetRect.top + offset),
          left: fixedLeft,
          width: lockedWidth,
        },
        placeholderStyle: {
          width: lockedWidth,
          height: lockedHeight,
        },
      };
    }
    return { affixed: false };
  }

  // 底部固钉
  if (targetRect.bottom - placeholderRect.bottom <= offset) {
    return {
      affixed: true,
      fixedStyle: {
        position: 'fixed',
        bottom: Math.round(windowInnerHeight - targetRect.bottom + offset),
        left: fixedLeft,
        width: lockedWidth,
      },
      placeholderStyle: {
        width: lockedWidth,
        height: lockedHeight,
      },
    };
  }

  return { affixed: false };
}

/** 比较两次固钉计算结果是否完全一致，避免高频滚动触发无意义重渲染 */
export function isSameAffixResult(
  prev: AffixCalcResult,
  next: AffixCalcResult,
): boolean {
  if (prev.affixed !== next.affixed) return false;
  if (!prev.affixed && !next.affixed) return true;
  return (
    prev.fixedStyle?.top === next.fixedStyle?.top &&
    prev.fixedStyle?.bottom === next.fixedStyle?.bottom &&
    prev.fixedStyle?.left === next.fixedStyle?.left &&
    prev.fixedStyle?.width === next.fixedStyle?.width &&
    prev.placeholderStyle?.width === next.placeholderStyle?.width &&
    prev.placeholderStyle?.height === next.placeholderStyle?.height
  );
}
