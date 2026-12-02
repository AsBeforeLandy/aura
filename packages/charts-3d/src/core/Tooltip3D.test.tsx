import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Tooltip3D,
  computeTooltip3DPosition,
  type Tooltip3DItem,
} from './Tooltip3D';

describe('computeTooltip3DPosition', () => {
  it('画布内部宽裕区域默认放置在锚点右上方', () => {
    const pos = computeTooltip3DPosition({
      x: 200,
      y: 220,
      bounds: { width: 640, height: 400 },
      width: 180,
      height: 80,
      offset: 12,
    });

    expect(pos.placementX).toBe('right');
    expect(pos.placementY).toBe('top');
    expect(pos.left).toBe(212);
    expect(pos.top).toBe(128);
  });

  it('靠近右边缘时自动翻转至锚点左侧且不越界', () => {
    const pos = computeTooltip3DPosition({
      x: 560,
      y: 220,
      bounds: { width: 600, height: 400 },
      width: 200,
      height: 80,
      offset: 12,
      padding: 8,
    });

    expect(pos.placementX).toBe('left');
    expect(pos.placementY).toBe('top');
    expect(pos.left).toBe(348);
    expect(pos.left + 200).toBeLessThanOrEqual(600 - 8);
  });

  it('靠近顶边缘时自动翻转至锚点下方', () => {
    const pos = computeTooltip3DPosition({
      x: 160,
      y: 24,
      bounds: { width: 600, height: 400 },
      width: 180,
      height: 90,
      offset: 10,
      padding: 8,
    });

    expect(pos.placementX).toBe('right');
    expect(pos.placementY).toBe('bottom');
    expect(pos.top).toBe(34);
  });

  it('右上角同时触碰右边界与顶边界时双轴翻转至左下方', () => {
    const pos = computeTooltip3DPosition({
      x: 580,
      y: 16,
      bounds: { width: 600, height: 360 },
      width: 200,
      height: 96,
      offset: { x: 14, y: 10 },
      padding: 8,
    });

    expect(pos.placementX).toBe('left');
    expect(pos.placementY).toBe('bottom');
    expect(pos.left).toBe(366);
    expect(pos.top).toBe(26);
  });

  it('超窄或超矮容器内收敛到合法范围且不产生负坐标', () => {
    const pos = computeTooltip3DPosition({
      x: 90,
      y: 40,
      bounds: { width: 120, height: 60 },
      width: 200,
      height: 90,
    });

    expect(pos.left).toBe(0);
    expect(pos.top).toBe(0);
  });

  it('未传 bounds 或传入非有限坐标时安全兜底不产生 NaN', () => {
    const pos = computeTooltip3DPosition({
      x: Number.NaN,
      y: Number.POSITIVE_INFINITY,
      width: -10,
      height: 0,
      offset: { x: 16, y: 8 },
    });

    expect(pos.placementX).toBe('right');
    expect(pos.placementY).toBe('top');
    expect(Number.isFinite(pos.left)).toBe(true);
    expect(Number.isFinite(pos.top)).toBe(true);
    expect(pos.left).toBe(16);
    expect(pos.top).toBe(-96);
  });
});

describe('Tooltip3D', () => {
  const sampleItems: Tooltip3DItem[] = [
    { label: '吞吐量', value: '12,480 req/s', color: '#38bdf8' },
    { label: '延迟 P99', value: '18.4 ms', color: '#fbbf24' },
    { label: '健康分', value: 98 },
  ];

  it('visible 为 false 或无任何内容时不渲染 DOM', () => {
    const { container: hiddenContainer } = render(
      <Tooltip3D visible={false} x={100} y={100} title="节点 A" />,
    );
    expect(hiddenContainer.firstChild).toBeNull();

    const { container: emptyContainer } = render(
      <Tooltip3D visible x={100} y={100} items={[]} />,
    );
    expect(emptyContainer.firstChild).toBeNull();
  });

  it('正常渲染标题、多行指标、色点及 Aura 令牌毛玻璃样式', () => {
    const { container } = render(
      <Tooltip3D
        visible
        x={180}
        y={220}
        bounds={{ width: 640, height: 420 }}
        title="华东节点 · 上海"
        items={sampleItems}
        className="custom-tip"
        style={{ letterSpacing: '0.2px' }}
      />,
    );

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.classList.contains('aura-chart3d-tooltip')).toBe(true);
    expect(tooltip.classList.contains('custom-tip')).toBe(true);
    expect(tooltip.getAttribute('data-placement-x')).toBe('right');
    expect(tooltip.getAttribute('data-placement-y')).toBe('top');

    // 验证 DOM 令牌样式与 pointer-events 透传约束
    expect(tooltip.style.pointerEvents).toBe('none');
    expect(tooltip.style.background).toContain('var(--aura-');
    expect(tooltip.style.border).toContain('var(--aura-border)');
    expect(tooltip.style.borderRadius).toBe('var(--aura-radius-md)');
    expect(tooltip.style.boxShadow).toBe('var(--aura-shadow-lg)');
    expect(tooltip.style.color).toBe('var(--aura-text)');
    expect(tooltip.style.letterSpacing).toBe('0.2px');

    expect(screen.getByText('华东节点 · 上海')).toBeDefined();
    expect(screen.getByText('吞吐量')).toBeDefined();
    expect(screen.getByText('12,480 req/s')).toBeDefined();
    expect(screen.getByText('延迟 P99')).toBeDefined();
    expect(screen.getByText('18.4 ms')).toBeDefined();
    expect(screen.getByText('健康分')).toBeDefined();
    expect(screen.getByText('98')).toBeDefined();

    // 有 2 项传入 color，渲染 2 个色点
    const dots = container.querySelectorAll('[aria-hidden="true"]');
    expect(dots).toHaveLength(2);
  });

  it('支持自定义 content 并优先于 items 展示', () => {
    render(
      <Tooltip3D
        visible
        x={40}
        y={20}
        bounds={{ width: 320, height: 240 }}
        title="自定义面板"
        items={sampleItems}
        content={<div data-testid="custom-body">自定义详情内容</div>}
      />,
    );

    expect(screen.getByText('自定义面板')).toBeDefined();
    expect(screen.getByTestId('custom-body').textContent).toBe(
      '自定义详情内容',
    );
    expect(screen.queryByText('吞吐量')).toBeNull();
  });

  it('贴近画布右上角时渲染层正确应用翻转方位属性', () => {
    render(
      <Tooltip3D
        visible
        x={490}
        y={12}
        bounds={{ width: 500, height: 320 }}
        title="边缘节点"
        items={[{ label: '值', value: 42 }]}
      />,
    );

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.getAttribute('data-placement-x')).toBe('left');
    expect(tooltip.getAttribute('data-placement-y')).toBe('bottom');
    expect(Number.parseFloat(tooltip.style.left)).toBeLessThan(490);
    expect(Number.parseFloat(tooltip.style.top)).toBeGreaterThan(12);
  });
});
