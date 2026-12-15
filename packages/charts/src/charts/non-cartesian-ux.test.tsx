import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { FunnelChart } from './funnel-chart';
import { WaterfallChart } from './waterfall-chart';
import { HeatmapChart } from './heatmap-chart';
import { CandlestickChart } from './candlestick-chart';
import { TreemapChart } from './treemap-chart';
import { TreeChart } from './tree-chart';
import { SankeyChart } from './sankey-chart';
import { GraphChart } from './graph-chart';

const ZERO_RECT = {
  width: 0,
  height: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

const FULL_RECT = {
  width: 640,
  height: 360,
  top: 0,
  left: 0,
  right: 640,
  bottom: 360,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

const FUNNEL_DATA = [
  { name: '曝光', value: 1000 },
  { name: '点击', value: 600 },
  { name: '下单', value: 240 },
];

const WATERFALL_DATA = [
  { name: '期初', value: 100 },
  { name: '收入', value: 60 },
  { name: '支出', value: -30 },
  { name: '期末', value: 0, isTotal: true },
];

const HEATMAP_DATA = [
  { x: '周一', y: '上午', value: 18 },
  { x: '周二', y: '上午', value: 36 },
  { x: '周一', y: '下午', value: 24 },
  { x: '周二', y: '下午', value: 48 },
];

const CANDLE_DATA = [
  { date: 'D1', open: 10, high: 14, low: 9, close: 13, volume: 1200 },
  { date: 'D2', open: 13, high: 15, low: 11, close: 12, volume: 1500 },
];

const HIERARCHY_DATA = {
  name: '业务',
  children: [
    { name: '云服务', value: 60 },
    { name: '安全', value: 40 },
  ],
};

const SANKEY_LINKS = [
  { source: '自然流量', target: '注册', value: 120 },
  { source: '广告投放', target: '注册', value: 80 },
  { source: '注册', target: '付费', value: 90 },
];

const GRAPH_NODES = [
  { id: 'n1', name: '网关', group: 'core' },
  { id: 'n2', name: '订单', group: 'svc' },
  { id: 'n3', name: '支付', group: 'svc' },
];

const GRAPH_LINKS = [
  { source: 'n1', target: 'n2' },
  { source: 'n2', target: 'n3' },
];

describe('非直角图表：首帧防闪烁（size.width === 0）与移动端触摸交互', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('size.width === 0 且数据非空时不闪现 emptyText', () => {
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
        ZERO_RECT,
      );
    });

    it('8 个非直角图表在未完成首次尺寸测量时不显示 emptyText', () => {
      const cases: [string, React.ReactElement][] = [
        [
          'FunnelChart',
          <FunnelChart key="f" data={FUNNEL_DATA} emptyText="无数据" />,
        ],
        [
          'WaterfallChart',
          <WaterfallChart key="w" data={WATERFALL_DATA} emptyText="无数据" />,
        ],
        [
          'HeatmapChart',
          <HeatmapChart key="h" data={HEATMAP_DATA} emptyText="无数据" />,
        ],
        [
          'CandlestickChart',
          <CandlestickChart key="c" data={CANDLE_DATA} emptyText="无数据" />,
        ],
        [
          'TreemapChart',
          <TreemapChart key="tm" data={HIERARCHY_DATA} emptyText="无数据" />,
        ],
        [
          'TreeChart',
          <TreeChart key="tr" data={HIERARCHY_DATA} emptyText="无数据" />,
        ],
        [
          'SankeyChart',
          <SankeyChart key="sk" links={SANKEY_LINKS} emptyText="无数据" />,
        ],
        [
          'GraphChart',
          <GraphChart
            key="g"
            nodes={GRAPH_NODES}
            links={GRAPH_LINKS}
            emptyText="无数据"
          />,
        ],
      ];

      for (const [, element] of cases) {
        const { container, unmount } = render(element);
        expect(container.querySelector('.aura-chart__empty')).toBeNull();
        expect(container.querySelector('svg')).toBeNull();
        unmount();
      }
    });

    it('真实无数据时仍正常展示 emptyText', () => {
      const emptyCases: React.ReactElement[] = [
        <FunnelChart key="f" data={[]} emptyText="确实空" />,
        <WaterfallChart key="w" data={[]} emptyText="确实空" />,
        <HeatmapChart key="h" data={[]} emptyText="确实空" />,
        <CandlestickChart key="c" data={[]} emptyText="确实空" />,
        <TreemapChart key="tm" emptyText="确实空" />,
        <TreeChart key="tr" emptyText="确实空" />,
        <SankeyChart key="sk" links={[]} emptyText="确实空" />,
        <GraphChart key="g" nodes={[]} links={[]} emptyText="确实空" />,
      ];

      for (const element of emptyCases) {
        const { container, unmount } = render(element);
        expect(container.querySelector('.aura-chart__empty')?.textContent).toBe(
          '确实空',
        );
        unmount();
      }
    });
  });

  describe('移动端触摸 Tooltip 交互（usePlotPointer）', () => {
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
        FULL_RECT,
      );
    });

    it('Funnel / Waterfall / Heatmap / Candlestick 支持 touchstart 显示与 touchend 清除', () => {
      const checks: [
        React.ReactElement,
        { clientX: number; clientY: number },
      ][] = [
        [
          <FunnelChart key="f" data={FUNNEL_DATA} animation={false} />,
          { clientX: 320, clientY: 60 },
        ],
        [
          <WaterfallChart key="w" data={WATERFALL_DATA} animation={false} />,
          { clientX: 200, clientY: 160 },
        ],
        [
          <HeatmapChart
            key="h"
            data={HEATMAP_DATA}
            xLabels={['周一', '周二']}
            yLabels={['上午', '下午']}
            animation={false}
          />,
          { clientX: 220, clientY: 100 },
        ],
        [
          <CandlestickChart
            key="c"
            data={CANDLE_DATA}
            animation={false}
            showVolume={false}
            ma={[]}
          />,
          { clientX: 220, clientY: 120 },
        ],
      ];

      for (const [element, coords] of checks) {
        const { container, unmount } = render(element);
        const plot = container.querySelector(
          '.aura-chart__plot',
        ) as HTMLElement;
        fireEvent.touchStart(plot, { touches: [coords] });
        expect(container.querySelector('.aura-chart__tooltip')).not.toBeNull();
        fireEvent.touchEnd(plot);
        expect(container.querySelector('.aura-chart__tooltip')).toBeNull();
        unmount();
      }
    });

    it('Treemap / Tree / Sankey / Graph 支持触摸交互与收尾不崩溃', () => {
      // Treemap：整张画布覆盖满格，(200, 140) 必然命中
      const tm = render(
        <TreemapChart data={HIERARCHY_DATA} animation={false} />,
      );
      const tmPlot = tm.container.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      fireEvent.touchStart(tmPlot, {
        touches: [{ clientX: 200, clientY: 140 }],
      });
      expect(tm.container.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(tmPlot);
      expect(tm.container.querySelector('.aura-chart__tooltip')).toBeNull();
      tm.unmount();

      // Tree：读取首节点圆心坐标精准触摸命中
      const tr = render(<TreeChart data={HIERARCHY_DATA} animation={false} />);
      const trPlot = tr.container.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      const firstCircle = tr.container.querySelector('circle');
      const cx = Number(firstCircle?.getAttribute('cx') ?? 12);
      const cy = Number(firstCircle?.getAttribute('cy') ?? 180);
      fireEvent.touchStart(trPlot, { touches: [{ clientX: cx, clientY: cy }] });
      expect(tr.container.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(trPlot);
      expect(tr.container.querySelector('.aura-chart__tooltip')).toBeNull();
      tr.unmount();

      // Sankey：读取首个节点矩形坐标精准触摸命中
      const sk = render(<SankeyChart links={SANKEY_LINKS} animation={false} />);
      const skPlot = sk.container.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      const firstRect = sk.container.querySelector('rect');
      const rx = Number(firstRect?.getAttribute('x') ?? 92) + 4;
      const ry = Number(firstRect?.getAttribute('y') ?? 12) + 4;
      fireEvent.touchStart(skPlot, { touches: [{ clientX: rx, clientY: ry }] });
      expect(sk.container.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(skPlot);
      expect(sk.container.querySelector('.aura-chart__tooltip')).toBeNull();
      sk.unmount();

      // Graph：读取首个力导向节点圆心精准触摸命中
      const gr = render(
        <GraphChart
          nodes={GRAPH_NODES}
          links={GRAPH_LINKS}
          animation={false}
          iterations={40}
        />,
      );
      const grPlot = gr.container.querySelector(
        '.aura-chart__plot',
      ) as HTMLElement;
      const nodeCircle = gr.container.querySelector('circle');
      const gx = Number(nodeCircle?.getAttribute('cx') ?? 320);
      const gy = Number(nodeCircle?.getAttribute('cy') ?? 180);
      fireEvent.touchStart(grPlot, { touches: [{ clientX: gx, clientY: gy }] });
      expect(gr.container.querySelector('.aura-chart__tooltip')).not.toBeNull();
      fireEvent.touchEnd(grPlot);
      expect(gr.container.querySelector('.aura-chart__tooltip')).toBeNull();
      gr.unmount();
    });
  });
});
