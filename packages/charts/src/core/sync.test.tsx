import React, { useRef } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { ChartSyncProvider, useChartSync } from './sync';
import { LineChart } from '../charts/line-chart';
import { BarChart } from '../charts/bar-chart';
import { Chart } from '../components/chart';

const RECT = {
  width: 600,
  height: 300,
  top: 0,
  left: 0,
  right: 600,
  bottom: 300,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

const DATA = [
  { month: '1月', orders: 120, revenue: 3000 },
  { month: '2月', orders: 200, revenue: 5200 },
  { month: '3月', orders: 150, revenue: 4100 },
];

function pointerMove(el: Element, clientX: number, clientY = 120) {
  fireEvent(
    el,
    new MouseEvent('pointermove', {
      bubbles: true,
      clientX,
      clientY,
    }),
  );
}

function pointerLeave(el: Element) {
  fireEvent(
    el,
    new MouseEvent('pointerout', {
      bubbles: true,
      relatedTarget: document.body,
    }),
  );
}

describe('跨图表联动（ChartSyncProvider / useChartSync / syncGroup）', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      RECT,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('在 ChartSyncProvider 内，同 syncGroup 的折线图与柱状图双向联动准星和 Tooltip', () => {
    const { container } = render(
      <ChartSyncProvider>
        <div data-testid="c1">
          <LineChart
            data={DATA}
            xKey="month"
            series={[{ key: 'orders', name: '订单量' }]}
            syncGroup="sales"
            animation={false}
          />
        </div>
        <div data-testid="c2">
          <BarChart
            data={DATA}
            xKey="month"
            series={[{ key: 'revenue', name: '营收' }]}
            syncGroup="sales"
            animation={false}
          />
        </div>
      </ChartSyncProvider>,
    );

    const plots = container.querySelectorAll('.aura-chart__plot');
    expect(plots.length).toBe(2);

    // 悬停第一张图中间类目（2月）
    pointerMove(plots[0], 300);

    const tooltips = container.querySelectorAll('.aura-chart__tooltip');
    expect(tooltips.length).toBe(2);
    expect(tooltips[0].textContent).toContain('2月');
    expect(tooltips[0].textContent).toContain('200');
    expect(tooltips[1].textContent).toContain('2月');
    expect(tooltips[1].textContent).toContain('5200');

    // 第二张图同样绘制了虚线十字准星
    const chart2DashedLines = plots[1].querySelectorAll(
      'line[stroke-dasharray="3 3"]',
    );
    expect(chart2DashedLines.length).toBeGreaterThan(0);

    // 移出第一张图，两张图同步清除 Tooltip
    pointerLeave(plots[0]);
    expect(container.querySelectorAll('.aura-chart__tooltip').length).toBe(0);
  });

  it('无 ChartSyncProvider 包裹时，同名 syncGroup 也能通过模块级注册表联动，不同组互不干扰', () => {
    const { container } = render(
      <>
        <LineChart
          data={DATA}
          xKey="month"
          series={[{ key: 'orders', name: 'A图订单' }]}
          syncGroup="global-a"
          animation={false}
        />
        <BarChart
          data={DATA}
          xKey="month"
          series={[{ key: 'revenue', name: 'B图营收' }]}
          syncGroup="global-a"
          animation={false}
        />
        <LineChart
          data={DATA}
          xKey="month"
          series={[{ key: 'orders', name: 'C图隔离' }]}
          syncGroup="global-other"
          animation={false}
        />
      </>,
    );

    const plots = container.querySelectorAll('.aura-chart__plot');
    pointerMove(plots[0], 300);

    expect(plots[0].querySelector('.aura-chart__tooltip')).not.toBeNull();
    expect(plots[1].querySelector('.aura-chart__tooltip')).not.toBeNull();
    expect(plots[2].querySelector('.aura-chart__tooltip')).toBeNull();

    pointerLeave(plots[0]);
    expect(container.querySelectorAll('.aura-chart__tooltip').length).toBe(0);
  });

  it('两个 ChartSyncProvider 作用域完全隔离且不触发无关子组件重渲染', () => {
    let unrelatedRenders = 0;
    function UnrelatedChild() {
      unrelatedRenders += 1;
      const countRef = useRef(0);
      countRef.current += 1;
      return <span data-testid="unrelated">{countRef.current}</span>;
    }

    const { container } = render(
      <>
        <ChartSyncProvider>
          <UnrelatedChild />
          <LineChart
            data={DATA}
            xKey="month"
            series={[{ key: 'orders', name: '作用域1' }]}
            syncGroup="shared-name"
            animation={false}
          />
        </ChartSyncProvider>
        <ChartSyncProvider>
          <BarChart
            data={DATA}
            xKey="month"
            series={[{ key: 'revenue', name: '作用域2' }]}
            syncGroup="shared-name"
            animation={false}
          />
        </ChartSyncProvider>
      </>,
    );

    expect(unrelatedRenders).toBe(1);

    const plots = container.querySelectorAll('.aura-chart__plot');
    pointerMove(plots[0], 300);

    // 作用域 2 未被触发
    expect(plots[0].querySelector('.aura-chart__tooltip')).not.toBeNull();
    expect(plots[1].querySelector('.aura-chart__tooltip')).toBeNull();
    // 作用域 1 内的无关子组件未发生多余重渲染
    expect(unrelatedRenders).toBe(1);
  });

  it('支持按 label 对齐错位类目，以及配置式 <Chart syncGroup> 透传', () => {
    const reordered = [
      { month: '3月', revenue: 4100 },
      { month: '1月', revenue: 3000 },
      { month: '2月', revenue: 5200 },
    ];

    const { container } = render(
      <ChartSyncProvider>
        <LineChart
          data={DATA}
          xKey="month"
          series={[{ key: 'orders', name: '订单' }]}
          syncGroup="align"
          animation={false}
        />
        <Chart
          animation={false}
          syncGroup="align"
          option={{
            xAxis: { data: reordered.map((d) => d.month) },
            series: [
              {
                type: 'bar',
                name: '营收',
                data: reordered.map((d) => d.revenue),
              },
            ],
          }}
        />
      </ChartSyncProvider>,
    );

    const plots = container.querySelectorAll('.aura-chart__plot');
    pointerMove(plots[0], 300); // 命中第 1 张图的 '2月'（索引 1）

    const secondTooltip = plots[1].querySelector('.aura-chart__tooltip');
    expect(secondTooltip?.textContent).toContain('2月');
    expect(secondTooltip?.textContent).toContain('5200');
  });

  // 边界：越界索引忽略、源图表卸载时自动清除、非当前活跃源 clear 不误清
  it('越界索引优雅忽略，活跃源卸载自动清除联动，非活跃源 clear 不误清', () => {
    const controlsA: { current: ReturnType<typeof useChartSync> | null } = {
      current: null,
    };
    const controlsB: { current: ReturnType<typeof useChartSync> | null } = {
      current: null,
    };
    const syncedC: { current: ReturnType<typeof useChartSync>['synced'] } = {
      current: null,
    };

    function NodeA() {
      controlsA.current = useChartSync('edge');
      return null;
    }
    function NodeB() {
      controlsB.current = useChartSync('edge');
      return null;
    }
    function NodeC() {
      syncedC.current = useChartSync('edge').synced;
      return null;
    }

    const { rerender, container } = render(
      <ChartSyncProvider>
        <NodeA />
        <NodeB />
        <NodeC />
        <LineChart
          data={[{ month: '仅1月', orders: 10 }]}
          xKey="month"
          series={[{ key: 'orders', name: '短表' }]}
          syncGroup="edge"
          animation={false}
        />
      </ChartSyncProvider>,
    );

    // 广播越界索引 5，短表不崩溃且不展示 tooltip
    act(() => {
      controlsA.current?.emit(5, '不存在的月');
    });
    expect(syncedC.current?.index).toBe(5);
    expect(container.querySelector('.aura-chart__tooltip')).toBeNull();

    // B 接管通道后，A 调用 clear 不应清除 B 的联动态
    act(() => {
      controlsB.current?.emit(0, '仅1月');
    });
    expect(
      container.querySelector('.aura-chart__tooltip')?.textContent,
    ).toContain('仅1月');
    act(() => {
      controlsA.current?.clear();
    });
    expect(syncedC.current?.index).toBe(0);
    expect(container.querySelector('.aura-chart__tooltip')).not.toBeNull();

    // 卸载当前活跃源 B，自动广播清除
    rerender(
      <ChartSyncProvider>
        <NodeA />
        <NodeC />
        <LineChart
          data={[{ month: '仅1月', orders: 10 }]}
          xKey="month"
          series={[{ key: 'orders', name: '短表' }]}
          syncGroup="edge"
          animation={false}
        />
      </ChartSyncProvider>,
    );
    expect(syncedC.current).toBeNull();
    expect(container.querySelector('.aura-chart__tooltip')).toBeNull();
  });

  // 边界：未传 group 时为空操作，后挂载节点自动对齐当前快照
  it('未传 group 不触发订阅，后挂载节点自动对齐当前活跃快照', () => {
    const emitter: { current: ReturnType<typeof useChartSync> | null } = {
      current: null,
    };
    const noopSync: { current: ReturnType<typeof useChartSync> | null } = {
      current: null,
    };
    const lateSynced: { current: ReturnType<typeof useChartSync>['synced'] } = {
      current: null,
    };

    function Emitter() {
      emitter.current = useChartSync('late');
      noopSync.current = useChartSync();
      return null;
    }
    function LateJoiner() {
      lateSynced.current = useChartSync('late').synced;
      return null;
    }

    const { rerender } = render(
      <ChartSyncProvider>
        <Emitter />
      </ChartSyncProvider>,
    );

    act(() => {
      noopSync.current?.emit(1, 'noop');
      noopSync.current?.clear();
      emitter.current?.emit(2, '3月');
    });

    rerender(
      <ChartSyncProvider>
        <Emitter />
        <LateJoiner />
      </ChartSyncProvider>,
    );

    expect(lateSynced.current).toEqual({
      sourceId: emitter.current!.sourceId,
      index: 2,
      label: '3月',
    });
  });
});
