import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { axe } from 'jest-axe';
import { LineChart } from './line-chart';
import { BarChart } from './bar-chart';
import { PieChart } from './pie-chart';
import { ScatterChart } from './scatter-chart';
import { RadarChart } from './radar-chart';
import { Chart } from '../components/chart';
import { ChartSyncProvider } from '../core/sync';

const RECT = {
  width: 640,
  height: 320,
  top: 0,
  left: 0,
  right: 640,
  bottom: 320,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

const MULTI_SCALE_DATA = [
  { month: '1月', orders: 1000, refunds: 10 },
  { month: '2月', orders: 2000, refunds: 20 },
  { month: '3月', orders: 1500, refunds: 15 },
];

const MULTI_SERIES = [
  { key: 'orders', name: '订单量' },
  { key: 'refunds', name: '退款量' },
];

describe('交互式图例筛选与移动端触摸 Tooltip', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      RECT,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('交互式图例筛选', () => {
    it('点击图例隐藏系列后，图表绘制、Tooltip 与 Y 轴量程均按可见系列动态重算', () => {
      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          animation={false}
        />,
      );

      const getMaxYTick = () => {
        const yLabels = Array.from(
          container.querySelectorAll('svg text[text-anchor="end"]'),
        )
          .map((node) => Number(node.textContent?.replace(/,/g, '')))
          .filter((n) => Number.isFinite(n));
        return Math.max(...yLabels);
      };

      // 初始量程应覆盖 2000
      expect(getMaxYTick()).toBeGreaterThanOrEqual(2000);

      // 隐藏量级为 2000 的「订单量」系列
      const orderBtn = screen.getByRole('button', { name: '订单量' });
      expect(orderBtn.getAttribute('aria-pressed')).toBe('true');
      fireEvent.click(orderBtn);

      expect(orderBtn.getAttribute('aria-pressed')).toBe('false');
      expect(orderBtn.className).toContain('aura-chart__legend-item--inactive');

      // Y 轴量程重算为小量级（退款量 10~20）
      expect(getMaxYTick()).toBeLessThanOrEqual(50);

      // Tooltip 仅展示可见系列「退款量」，不再出现「订单量」
      const plot = container.querySelector('.aura-chart__plot') as HTMLElement;
      fireEvent(
        plot,
        new MouseEvent('pointermove', {
          bubbles: true,
          clientX: 320,
          clientY: 120,
        }),
      );
      const tooltip = container.querySelector('.aura-chart__tooltip');
      expect(tooltip?.textContent).toContain('退款量');
      expect(tooltip?.textContent).not.toContain('订单量');
    });

    it('堆叠柱状图隐藏系列后不留悬空基线且 Y 轴按可见系列重算', () => {
      const { container } = render(
        <BarChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          stack
          series={MULTI_SERIES}
          animation={false}
        />,
      );

      const getMaxYTick = () => {
        const yLabels = Array.from(
          container.querySelectorAll('svg text[text-anchor="end"]'),
        )
          .map((node) => Number(node.textContent?.replace(/,/g, '')))
          .filter((n) => Number.isFinite(n));
        return Math.max(...yLabels);
      };

      // 堆叠总和 2020
      expect(getMaxYTick()).toBeGreaterThanOrEqual(2000);

      // 隐藏订单量后，仅剩退款量（最大 20），堆叠基线归零、Y 轴重算
      fireEvent.click(screen.getByRole('button', { name: '订单量' }));
      expect(getMaxYTick()).toBeLessThanOrEqual(50);
    });

    it('legend.selectable=false 时渲染为非交互静态图例，点击不隐藏系列', () => {
      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          legend={{ selectable: false }}
          animation={false}
        />,
      );

      expect(screen.queryByRole('button', { name: '订单量' })).toBeNull();
      const staticItems = container.querySelectorAll(
        '.aura-chart__legend-item--static',
      );
      expect(staticItems.length).toBe(2);

      // 点击静态图例不隐藏系列
      fireEvent.click(staticItems[0]);
      expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);

      // 配置式 Chart 同样支持 legend.selectable=false
      const { container: optContainer } = render(
        <Chart
          animation={false}
          option={{
            legend: { selectable: false },
            xAxis: { data: ['A', 'B'] },
            series: [{ type: 'line', name: '静态系列', data: [10, 20] }],
          }}
        />,
      );
      expect(
        optContainer.querySelectorAll('.aura-chart__legend-item--static')
          .length,
      ).toBe(1);
    });

    // 边界：全部隐藏时优雅降级显示空态且再次点击可恢复
    it('全部系列隐藏时优雅降级不崩溃，点击图例可恢复', () => {
      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          emptyText="已隐藏全部系列"
          animation={false}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: '订单量' }));
      fireEvent.click(screen.getByRole('button', { name: '退款量' }));

      expect(screen.getByText('已隐藏全部系列')).toBeTruthy();

      // 悬停不应报错也不应出现空 Tooltip
      const plot = container.querySelector('.aura-chart__plot') as HTMLElement;
      fireEvent(
        plot,
        new MouseEvent('pointermove', { bubbles: true, clientX: 320 }),
      );
      expect(container.querySelector('.aura-chart__tooltip')).toBeNull();

      // 重新点开一个系列后恢复渲染
      fireEvent.click(screen.getByRole('button', { name: '退款量' }));
      expect(container.querySelector('svg')).not.toBeNull();
    });

    it('可筛选与含隐藏态的图例满足无障碍 axe 基线', async () => {
      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          animation={false}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: '订单量' }));
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('移动端触摸 Tooltip（含 rAF 节流）', () => {
    it('touchstart 立即响应、touchmove 经 rAF 合流节流、touchend 优雅收尾', () => {
      const rafQueue: FrameRequestCallback[] = [];
      let nextId = 1;
      const cancelledIds = new Set<number>();

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
        const id = nextId++;
        rafQueue.push((ts) => {
          if (!cancelledIds.has(id)) cb(ts);
        });
        return id;
      });
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        cancelledIds.add(id);
      });

      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          animation={false}
        />,
      );

      const plot = container.querySelector('.aura-chart__plot') as HTMLElement;

      // 1. touchstart 立即响应，显示第 1 个类目（1月）
      fireEvent.touchStart(plot, {
        touches: [{ clientX: 110, clientY: 120 }],
      });
      expect(
        container.querySelector('.aura-chart__tooltip')?.textContent,
      ).toContain('1月');

      // 2. 高频连续 touchmove：同帧合并只注册一次 rAF，并落到最后一次坐标（3月）
      fireEvent.touchMove(plot, {
        touches: [{ clientX: 320, clientY: 120 }],
      });
      fireEvent.touchMove(plot, {
        touches: [{ clientX: 540, clientY: 120 }],
      });
      expect(rafQueue.length).toBe(1);

      // 执行该帧回调后切到 3月
      const frame = rafQueue.shift()!;
      act(() => {
        frame(16);
      });
      expect(
        container.querySelector('.aura-chart__tooltip')?.textContent,
      ).toContain('3月');

      // 3. touchmove 后紧接 touchend：取消未执行帧并清除 Tooltip
      fireEvent.touchMove(plot, {
        touches: [{ clientX: 110, clientY: 120 }],
      });
      fireEvent.touchEnd(plot);
      expect(container.querySelector('.aura-chart__tooltip')).toBeNull();

      // 即使外部错误触发旧帧回调，也不应重新打开 Tooltip
      act(() => {
        while (rafQueue.length) rafQueue.shift()!(32);
      });
      expect(container.querySelector('.aura-chart__tooltip')).toBeNull();
    });

    it('触摸交互支持跨图表 syncGroup 联动与同步清除', () => {
      const { container } = render(
        <ChartSyncProvider>
          <LineChart
            data={MULTI_SCALE_DATA}
            xKey="month"
            series={[{ key: 'orders', name: '订单量' }]}
            syncGroup="touch-sync"
            animation={false}
          />
          <BarChart
            data={MULTI_SCALE_DATA}
            xKey="month"
            series={[{ key: 'refunds', name: '退款量' }]}
            syncGroup="touch-sync"
            animation={false}
          />
        </ChartSyncProvider>,
      );

      const plots = container.querySelectorAll('.aura-chart__plot');
      fireEvent.touchStart(plots[0], {
        touches: [{ clientX: 320, clientY: 120 }],
      });
      expect(container.querySelectorAll('.aura-chart__tooltip').length).toBe(2);

      fireEvent.touchEnd(plots[0]);
      expect(container.querySelectorAll('.aura-chart__tooltip').length).toBe(0);
    });

    it('PieChart / ScatterChart / RadarChart 均支持触摸显示与收尾 Tooltip', () => {
      // PieChart：圆心 (320, 160)，外径约 124，点击右上方扇区 (370, 110)
      const { container: pieDom } = render(
        <PieChart
          data={[
            { name: '移动端', value: 60 },
            { name: '桌面端', value: 40 },
          ]}
          animation={false}
          label={false}
        />,
      );
      const piePlot = pieDom.querySelector('.aura-chart__plot') as HTMLElement;
      fireEvent.touchStart(piePlot, {
        touches: [{ clientX: 400, clientY: 120 }],
      });
      expect(pieDom.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(piePlot);
      expect(pieDom.querySelector('.aura-chart__tooltip')).toBeNull();

      // ScatterChart
      const { container: scatterDom } = render(
        <ScatterChart
          data={[
            { x: 10, y: 10 },
            { x: 50, y: 50 },
          ]}
          xKey="x"
          series={[{ key: 'y', name: '样本' }]}
          animation={false}
        />,
      );
      const scatterPlot = scatterDom.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      expect(() => {
        fireEvent.touchStart(scatterPlot, {
          touches: [{ clientX: 320, clientY: 160 }],
        });
        fireEvent.touchEnd(scatterPlot);
      }).not.toThrow();

      // RadarChart
      const { container: radarDom } = render(
        <RadarChart
          indicators={[
            { name: '速度', max: 100 },
            { name: '稳定', max: 100 },
            { name: '易用', max: 100 },
          ]}
          series={[{ key: 'a', name: '方案A', values: [80, 90, 70] }]}
          animation={false}
        />,
      );
      const radarPlot = radarDom.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      fireEvent.touchStart(radarPlot, {
        touches: [{ clientX: 320, clientY: 160 }],
      });
      expect(radarDom.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(radarPlot);
      expect(radarDom.querySelector('.aura-chart__tooltip')).toBeNull();
    });

    // 边界 & 异常：空 touches、tooltip=false 不崩溃
    it('空 touches 数组与关闭 tooltip 时安全忽略不崩溃', () => {
      const { container } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          animation={false}
        />,
      );
      const plot = container.querySelector('.aura-chart__plot') as HTMLElement;

      expect(() => {
        fireEvent.touchStart(plot, { touches: [] });
        fireEvent.touchMove(plot, { touches: [] });
        fireEvent.touchCancel(plot);
      }).not.toThrow();
      expect(container.querySelector('.aura-chart__tooltip')).toBeNull();

      // 关闭 tooltip 且无 syncGroup 时触摸安全忽略
      const { container: noTip } = render(
        <LineChart
          data={MULTI_SCALE_DATA}
          xKey="month"
          series={MULTI_SERIES}
          tooltip={false}
          animation={false}
        />,
      );
      const noTipPlot = noTip.querySelector('.aura-chart__plot') as HTMLElement;
      fireEvent.touchStart(noTipPlot, {
        touches: [{ clientX: 320, clientY: 120 }],
      });
      expect(noTip.querySelector('.aura-chart__tooltip')).toBeNull();
    });
  });
});
