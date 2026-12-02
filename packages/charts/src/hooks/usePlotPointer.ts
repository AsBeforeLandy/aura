import { useCallback, useEffect, useRef } from 'react';

export interface UsePlotPointerOptions {
  /** 命中更新回调，传入屏幕坐标 (clientX, clientY) */
  onMove: (clientX: number, clientY: number) => void;
  /** 离开 / 触摸结束清理回调 */
  onLeave: () => void;
  /** 是否禁用交互（例如空数据或关闭 tooltip） */
  disabled?: boolean;
}

/**
 * 统一处理桌面指针与移动端触摸交互：
 * - `pointermove` 跳过 `touch`（避免与触摸事件重复触发）；
 * - `touchstart` 立即响应，`touchmove` 经 `requestAnimationFrame` 按帧合流节流；
 * - `touchend` / `touchcancel` 与卸载时自动取消挂起帧并优雅收尾。
 */
export function usePlotPointer({
  onMove,
  onLeave,
  disabled = false,
}: UsePlotPointerOptions) {
  const moveRef = useRef(onMove);
  moveRef.current = onMove;
  const leaveRef = useRef(onLeave);
  leaveRef.current = onLeave;

  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ x: number; y: number } | null>(null);

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = null;
    pendingRef.current = null;
  }, []);

  useEffect(() => cancelFrame, [cancelFrame]);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || event.pointerType === 'touch') return;
      moveRef.current(event.clientX, event.clientY);
    },
    [disabled],
  );

  const onPointerLeave = useCallback(() => {
    if (disabled) return;
    leaveRef.current();
  }, [disabled]);

  const onTouchStart = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (disabled) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      cancelFrame();
      moveRef.current(touch.clientX, touch.clientY);
    },
    [disabled, cancelFrame],
  );

  const onTouchMove = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (disabled) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      pendingRef.current = { x: touch.clientX, y: touch.clientY };
      if (rafRef.current !== null) return;

      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const next = pendingRef.current;
          pendingRef.current = null;
          if (next) moveRef.current(next.x, next.y);
        });
      } else {
        const next = pendingRef.current;
        pendingRef.current = null;
        if (next) moveRef.current(next.x, next.y);
      }
    },
    [disabled],
  );

  const onTouchEnd = useCallback(() => {
    cancelFrame();
    if (disabled) return;
    leaveRef.current();
  }, [disabled, cancelFrame]);

  return {
    onPointerMove,
    onPointerLeave,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel: onTouchEnd,
  };
}
