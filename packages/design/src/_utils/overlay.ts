import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** 浮层挂载容器配置：DOM 节点、返回节点的函数，或 false 表示原地渲染 */
export type OverlayContainer = HTMLElement | (() => HTMLElement) | false;

let bodyLockCount = 0;
let savedBodyOverflow = '';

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

/** 统一处理浮层 ESC 关闭与 body 滚动锁定（仅在客户端 effect 执行） */
export function useOverlayEffects(
  open: boolean,
  keyboard: boolean,
  lockScroll: boolean,
  onEscape?: (e: KeyboardEvent) => void,
) {
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!open || !keyboard) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscapeRef.current?.(e);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, keyboard]);

  useEffect(() => {
    if (!open || !lockScroll) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [open, lockScroll]);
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
