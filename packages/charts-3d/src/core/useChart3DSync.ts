import { useCallback, useMemo } from 'react';
import { useChartSync, type ChartSyncPayload } from '@aura-react-comp/charts';

/** 3D 图表跨图联动 Hook 返回值 */
export interface UseChart3DSyncResult {
  /** 当前 3D 图表唯一源标识 */
  sourceId: string;
  /** 来自同组其他 2D / 3D 图表的原始联动载荷；无联动或已清除时为 null */
  synced: ChartSyncPayload | null;
  /** 来自外部同组的高亮索引；未激活时为 null */
  activeIndex: number | null;
  /** 来自外部同组的高亮类目标签 */
  activeLabel: string | number | undefined;
  /** 向同组广播高亮索引与标签 */
  emit: (index: number | null, label?: string | number) => void;
  /** 清除当前 3D 图表发出的联动高亮 */
  clear: () => void;
  /**
   * 按外部联动载荷对齐目标项索引（找不到时返回 `-1`）。
   * 优先匹配 `activeLabel`，其次回退到有效范围内的 `activeIndex`。
   */
  matchIndex: (labels: readonly (string | number | undefined)[]) => number;
}

/**
 * 3D 图表跨图联动 Hook。
 *
 * 直接复用 `@aura-react-comp/charts` 的 `useChartSync`，零额外依赖实现
 * 2D ↔ 3D 与 3D ↔ 3D 在同一 `ChartSyncProvider` / `syncGroup` 下的实时双向联动。
 */
export function useChart3DSync(syncGroup?: string): UseChart3DSyncResult {
  const { sourceId, synced, emit, clear } = useChartSync(syncGroup);

  const activeIndex = synced?.index ?? null;
  const activeLabel = synced?.label;

  const matchIndex = useCallback(
    (labels: readonly (string | number | undefined)[]): number => {
      if (activeIndex === null || labels.length === 0) return -1;
      if (activeLabel !== undefined) {
        const target = String(activeLabel);
        if (
          activeIndex >= 0 &&
          activeIndex < labels.length &&
          labels[activeIndex] !== undefined &&
          String(labels[activeIndex]) === target
        ) {
          return activeIndex;
        }
        const byLabel = labels.findIndex(
          (item) => item !== undefined && String(item) === target,
        );
        if (byLabel !== -1) return byLabel;
      }
      return activeIndex >= 0 && activeIndex < labels.length ? activeIndex : -1;
    },
    [activeIndex, activeLabel],
  );

  return useMemo(
    () => ({
      sourceId,
      synced,
      activeIndex,
      activeLabel,
      emit,
      clear,
      matchIndex,
    }),
    [sourceId, synced, activeIndex, activeLabel, emit, clear, matchIndex],
  );
}
