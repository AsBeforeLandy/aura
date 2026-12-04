import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

/** 浮层挂载容器配置：DOM 节点、返回节点的函数，或 false 表示原地渲染 */
export type OverlayContainer = HTMLElement | (() => HTMLElement) | false;

/** 12 方位锚点弹层位置 */
export type AnchoredPlacement =
  | 'top'
  | 'topLeft'
  | 'topRight'
  | 'bottom'
  | 'bottomLeft'
  | 'bottomRight'
  | 'left'
  | 'leftTop'
  | 'leftBottom'
  | 'right'
  | 'rightTop'
  | 'rightBottom';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

let bodyLockCount = 0;
let savedBodyOverflow = '';

/** 嵌套弹窗 ESC 栈：确保每次按 Escape 仅关闭最顶层弹窗 */
const escapeStack: Array<(e: KeyboardEvent) => void> = [];
let escapeListenerAttached = false;

function handleGlobalEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || escapeStack.length === 0) return;
  const topHandler = escapeStack[escapeStack.length - 1];
  topHandler(e);
}

function registerEscapeHandler(handler: (e: KeyboardEvent) => void) {
  if (typeof document === 'undefined') return () => {};
  escapeStack.push(handler);
  if (!escapeListenerAttached) {
    document.addEventListener('keydown', handleGlobalEscape);
    escapeListenerAttached = true;
  }
  return () => {
    const idx = escapeStack.lastIndexOf(handler);
    if (idx !== -1) escapeStack.splice(idx, 1);
    if (escapeStack.length === 0 && escapeListenerAttached) {
      document.removeEventListener('keydown', handleGlobalEscape);
      escapeListenerAttached = false;
    }
  };
}

/** 锁定 body 滚动（支持嵌套弹窗引用计数，SSR 安全） */
function lockBodyScroll() {
  if (typeof document === 'undefined') return;
  if (bodyLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  bodyLockCount += 1;
}

/** 释放 body 滚动锁定 */
function unlockBodyScroll() {
  if (typeof document === 'undefined') return;
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) {
    document.body.style.overflow = savedBodyOverflow;
  }
}

/** 统一处理浮层 ESC 栈隔离关闭与 body 滚动锁定（仅在客户端 effect 执行） */
export function useOverlayEffects(
  open: boolean,
  keyboard: boolean,
  lockScroll: boolean,
  onEscape?: (e: KeyboardEvent) => void,
) {
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!open || !keyboard) return undefined;
    const handler = (e: KeyboardEvent) => {
      onEscapeRef.current?.(e);
    };
    return registerEscapeHandler(handler);
  }, [open, keyboard]);

  useEffect(() => {
    if (!open || !lockScroll) return undefined;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [open, lockScroll]);
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 弹窗/抽屉焦点陷阱：打开时记录触发元素并将焦点移入容器，Tab/Shift+Tab 在内部循环，
 * 关闭时将焦点自动还原至触发元素。
 */
export function useFocusTrap(
  open: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prevActive = document.activeElement as HTMLElement | null;
    const container = containerRef.current;

    if (container && !container.contains(prevActive)) {
      const firstFocusable =
        container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      if (firstFocusable) {
        firstFocusable.focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !containerRef.current) return;
      const focusables = Array.from(
        containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (
          document.activeElement === first ||
          !containerRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !containerRef.current.contains(document.activeElement)
      ) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (prevActive && typeof prevActive.focus === 'function') {
        prevActive.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef]);
}

/** 12 方位锚点定位纯函数（自动翻转 flip + 视口边缘安全钳制 shift） */
export function computeAnchoredPosition(
  triggerRect: Pick<
    DOMRect,
    'left' | 'right' | 'top' | 'bottom' | 'width' | 'height'
  >,
  popupSize: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: AnchoredPlacement = 'bottomLeft',
  gap = 6,
  padding = 8,
): { top: number; left: number; actualPlacement: AnchoredPlacement } {
  const { width: popW, height: popH } = popupSize;
  const { width: viewW, height: viewH } = viewport;

  const calc = (p: AnchoredPlacement): { top: number; left: number } => {
    switch (p) {
      case 'top':
        return {
          top: triggerRect.top - popH - gap,
          left: triggerRect.left + (triggerRect.width - popW) / 2,
        };
      case 'topLeft':
        return { top: triggerRect.top - popH - gap, left: triggerRect.left };
      case 'topRight':
        return {
          top: triggerRect.top - popH - gap,
          left: triggerRect.right - popW,
        };
      case 'bottom':
        return {
          top: triggerRect.bottom + gap,
          left: triggerRect.left + (triggerRect.width - popW) / 2,
        };
      case 'bottomLeft':
        return { top: triggerRect.bottom + gap, left: triggerRect.left };
      case 'bottomRight':
        return {
          top: triggerRect.bottom + gap,
          left: triggerRect.right - popW,
        };
      case 'left':
        return {
          top: triggerRect.top + (triggerRect.height - popH) / 2,
          left: triggerRect.left - popW - gap,
        };
      case 'leftTop':
        return { top: triggerRect.top, left: triggerRect.left - popW - gap };
      case 'leftBottom':
        return {
          top: triggerRect.bottom - popH,
          left: triggerRect.left - popW - gap,
        };
      case 'right':
        return {
          top: triggerRect.top + (triggerRect.height - popH) / 2,
          left: triggerRect.right + gap,
        };
      case 'rightTop':
        return { top: triggerRect.top, left: triggerRect.right + gap };
      case 'rightBottom':
        return {
          top: triggerRect.bottom - popH,
          left: triggerRect.right + gap,
        };
    }
  };

  let actualPlacement = placement;
  let pos = calc(placement);

  // 垂直翻转（bottom <-> top）
  if (
    placement.startsWith('bottom') &&
    pos.top + popH > viewH - padding &&
    triggerRect.top - popH - gap >= padding
  ) {
    actualPlacement = placement.replace('bottom', 'top') as AnchoredPlacement;
    pos = calc(actualPlacement);
  } else if (
    placement.startsWith('top') &&
    pos.top < padding &&
    triggerRect.bottom + popH + gap <= viewH - padding
  ) {
    actualPlacement = placement.replace('top', 'bottom') as AnchoredPlacement;
    pos = calc(actualPlacement);
  }

  // 水平翻转（left <-> right）
  if (
    placement.startsWith('left') &&
    pos.left < padding &&
    triggerRect.right + popW + gap <= viewW - padding
  ) {
    actualPlacement = placement.replace('left', 'right') as AnchoredPlacement;
    pos = calc(actualPlacement);
  } else if (
    placement.startsWith('right') &&
    pos.left + popW > viewW - padding &&
    triggerRect.left - popW - gap >= padding
  ) {
    actualPlacement = placement.replace('right', 'left') as AnchoredPlacement;
    pos = calc(actualPlacement);
  }

  // 视口安全钳制，绝不越界裁切
  const maxLeft = Math.max(padding, viewW - popW - padding);
  const maxTop = Math.max(padding, viewH - popH - padding);
  const left = Math.round(Math.max(padding, Math.min(pos.left, maxLeft)));
  const top = Math.round(Math.max(padding, Math.min(pos.top, maxTop)));

  return { top, left, actualPlacement };
}

export interface UseAnchoredOverlayOptions {
  open: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  popupRef: React.RefObject<HTMLElement | null>;
  placement?: AnchoredPlacement;
  gap?: number;
  matchTriggerWidth?: boolean;
}

export interface UseAnchoredOverlayResult {
  style: React.CSSProperties;
  actualPlacement: AnchoredPlacement;
  updatePosition: () => void;
}

/**
 * 通用锚点弹层动态定位 Hook（配合 renderOverlayPortal 使用）：
 * 自动测算 fixed 视口坐标，支持 12 方位翻转与边缘钳制，并监听 scroll(capture) / resize 按帧同步。
 */
export function useAnchoredOverlay({
  open,
  triggerRef,
  popupRef,
  placement = 'bottomLeft',
  gap = 6,
  matchTriggerWidth = false,
}: UseAnchoredOverlayOptions): UseAnchoredOverlayResult {
  const [state, setState] = useState<{
    top: number;
    left: number;
    minWidth?: number;
    actualPlacement: AnchoredPlacement;
  }>({
    top: -9999,
    left: -9999,
    minWidth: undefined,
    actualPlacement: placement,
  });

  const rafRef = useRef<number | null>(null);

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const triggerEl = triggerRef.current;
    const popupEl = popupRef.current;
    if (!triggerEl || !popupEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const popupRect = popupEl.getBoundingClientRect();
    const popW = matchTriggerWidth
      ? Math.max(popupRect.width, triggerRect.width)
      : popupRect.width || 160;
    const popH = popupRect.height || 120;

    const next = computeAnchoredPosition(
      triggerRect,
      { width: popW, height: popH },
      { width: window.innerWidth, height: window.innerHeight },
      placement,
      gap,
    );

    setState({
      top: next.top,
      left: next.left,
      minWidth: matchTriggerWidth ? Math.round(triggerRect.width) : undefined,
      actualPlacement: next.actualPlacement,
    });
  }, [triggerRef, popupRef, placement, gap, matchTriggerWidth]);

  useIsomorphicLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    updatePosition();

    const scheduleUpdate = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updatePosition();
      });
    };

    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('scroll', scheduleUpdate, true);
    return () => {
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open, updatePosition]);

  const style: React.CSSProperties = {
    position: 'fixed',
    top: state.top,
    left: state.left,
    ...(state.minWidth !== undefined
      ? { minWidth: state.minWidth }
      : undefined),
  };

  return { style, actualPlacement: state.actualPlacement, updatePosition };
}

/** 解析浮层挂载目标并执行 SSR 安全的 Portal 渲染 */
export function renderOverlayPortal(
  node: React.ReactNode,
  getContainer?: OverlayContainer,
): React.ReactNode {
  if (getContainer === false) {
    return node;
  }
  if (typeof document === 'undefined') {
    return null;
  }
  const container =
    typeof getContainer === 'function'
      ? (getContainer() ?? document.body)
      : (getContainer ?? document.body);
  return createPortal(node, container);
}
