import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { ChartSyncProvider, useChartSync } from '@aura-react-comp/charts';
import { useChart3DSync } from './useChart3DSync';

const LABELS = ['华北', '华东', '华南', '西南'] as const;

function Sync2DProbe({ group }: { group: string }) {
  const { synced, emit, clear } = useChartSync(group);
  return (
    <div>
      <span data-testid="2d-index">{synced?.index ?? 'none'}</span>
      <span data-testid="2d-label">{synced?.label ?? 'none'}</span>
      <button
        type="button"
        data-testid="2d-emit"
        onClick={() => emit(2, '华南')}
      >
        2d-emit
      </button>
      <button type="button" data-testid="2d-clear" onClick={() => clear()}>
        2d-clear
      </button>
    </div>
  );
}

function Sync3DProbe({
  group,
  labels = LABELS,
}: {
  group?: string;
  labels?: readonly (string | number | undefined)[];
}) {
  const sync = useChart3DSync(group);
  const matched = sync.matchIndex(labels);
  return (
    <div>
      <span data-testid="3d-index">{sync.activeIndex ?? 'none'}</span>
      <span data-testid="3d-label">{sync.activeLabel ?? 'none'}</span>
      <span data-testid="3d-matched">{matched}</span>
      <button
        type="button"
        data-testid="3d-emit"
        onClick={() => sync.emit(1, '华东')}
      >
        3d-emit
      </button>
      <button
        type="button"
        data-testid="3d-emit-index-only"
        onClick={() => sync.emit(3)}
      >
        3d-emit-index-only
      </button>
      <button type="button" data-testid="3d-clear" onClick={() => sync.clear()}>
        3d-clear
      </button>
    </div>
  );
}

describe('useChart3DSync 2D ↔ 3D 跨图联动', () => {
  it('2D 与 3D 图表在同 syncGroup 下可双向实时同步与清除', () => {
    const { getByTestId } = render(
      <ChartSyncProvider>
        <Sync2DProbe group="region-dashboard" />
        <Sync3DProbe group="region-dashboard" />
      </ChartSyncProvider>,
    );

    expect(getByTestId('3d-matched').textContent).toBe('-1');

    // 2D 广播 → 3D 实时接收并匹配索引
    fireEvent.click(getByTestId('2d-emit'));
    expect(getByTestId('3d-index').textContent).toBe('2');
    expect(getByTestId('3d-label').textContent).toBe('华南');
    expect(getByTestId('3d-matched').textContent).toBe('2');

    // 3D 广播 → 2D 实时接收；3D 清除后 2D 恢复为空
    fireEvent.click(getByTestId('3d-emit'));
    expect(getByTestId('2d-index').textContent).toBe('1');
    expect(getByTestId('2d-label').textContent).toBe('华东');

    fireEvent.click(getByTestId('3d-clear'));
    expect(getByTestId('2d-index').textContent).toBe('none');

    // 2D 清除 → 3D 恢复为空
    fireEvent.click(getByTestId('2d-clear'));
    expect(getByTestId('3d-matched').textContent).toBe('-1');
  });

  it('matchIndex 在顺序不同时优先按 activeLabel 精准对齐，找不到时安全回退', () => {
    // 3D 标签顺序与 2D 不同（'华南' 位于第 0 位）
    const reordered = ['华南', '华北', '西南', '华东'] as const;
    const { getByTestId } = render(
      <ChartSyncProvider>
        <Sync2DProbe group="reordered" />
        <Sync3DProbe group="reordered" labels={reordered} />
      </ChartSyncProvider>,
    );

    fireEvent.click(getByTestId('2d-emit'));
    // 2D 广播 index=2, label='华南'，3D 优先按 label 匹配到索引 0
    expect(getByTestId('3d-matched').textContent).toBe('0');

    // 仅传 index 时直接按索引回退
    act(() => {
      fireEvent.click(getByTestId('2d-clear'));
    });
    expect(getByTestId('3d-matched').textContent).toBe('-1');
  });

  it('未传 syncGroup 或空 labels 时安全降级不报错', () => {
    const { getByTestId } = render(
      <ChartSyncProvider>
        <Sync3DProbe labels={[]} />
      </ChartSyncProvider>,
    );

    expect(getByTestId('3d-index').textContent).toBe('none');
    expect(getByTestId('3d-matched').textContent).toBe('-1');
    fireEvent.click(getByTestId('3d-emit-index-only'));
    expect(getByTestId('3d-matched').textContent).toBe('-1');
  });
});
