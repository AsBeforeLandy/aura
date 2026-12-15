import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe } from 'jest-axe';
import { KpiCard } from './index';

describe('KpiCard', () => {
  it('渲染标题、千分位数值、前后缀、单位与扩展区', () => {
    render(
      <KpiCard
        title="实时成交额"
        value={128540}
        prefix="¥"
        suffix=".00"
        unit="元"
        extra={<span>实时</span>}
      />,
    );

    expect(screen.getByText('实时成交额')).toBeTruthy();
    expect(screen.getByText('128,540')).toBeTruthy();
    expect(screen.getByText('¥')).toBeTruthy();
    expect(screen.getByText('.00')).toBeTruthy();
    expect(screen.getByText('元')).toBeTruthy();
    expect(screen.getByText('实时')).toBeTruthy();
  });

  it('缺省 trend 时按 delta 正负自动推导上升 / 下降 / 持平，并支持显式覆盖', () => {
    const { container, rerender } = render(
      <KpiCard title="订单量" value={320} delta={12.5} deltaLabel="较昨日" />,
    );
    expect(container.querySelector('.aura-kpi-card__delta--up')).not.toBeNull();
    expect(screen.getByText('+12.5')).toBeTruthy();
    expect(screen.getByText('较昨日')).toBeTruthy();

    rerender(<KpiCard title="订单量" value={320} delta="-4.2%" />);
    expect(
      container.querySelector('.aura-kpi-card__delta--down'),
    ).not.toBeNull();

    rerender(<KpiCard title="订单量" value={320} delta={0} />);
    expect(
      container.querySelector('.aura-kpi-card__delta--flat'),
    ).not.toBeNull();

    // 显式指定 trend 覆盖自动推导
    rerender(<KpiCard title="错误率" value="0.2%" delta="-0.1%" trend="up" />);
    expect(container.querySelector('.aura-kpi-card__delta--up')).not.toBeNull();
  });

  it('渲染纯 SVG 迷你趋势图（area / line / bar）且无 NaN 路径', () => {
    const series = [10, 24, 18, 32, 40];
    const { container, rerender } = render(
      <KpiCard title="趋势" value={40} sparkline={series} />,
    );
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(container.querySelector('linearGradient')).not.toBeNull();
    expect(container.querySelectorAll('path')).toHaveLength(2);
    container.querySelectorAll('path').forEach((p) => {
      expect(p.getAttribute('d') ?? '').not.toContain('NaN');
    });

    rerender(
      <KpiCard
        title="趋势"
        value={40}
        sparkline={series}
        sparklineType="line"
      />,
    );
    expect(container.querySelector('linearGradient')).toBeNull();
    expect(container.querySelectorAll('path')).toHaveLength(1);

    rerender(
      <KpiCard
        title="趋势"
        value={40}
        sparkline={series}
        sparklineType="bar"
      />,
    );
    expect(container.querySelectorAll('rect')).toHaveLength(series.length);
  });

  it('支持进度条裁剪（0~100）、状态样式、选中态与键盘交互', () => {
    const onClick = vi.fn();
    const { container, rerender } = render(
      <KpiCard
        title="SLA 达成率"
        value="99.9%"
        progress={128}
        status="success"
        active
        onClick={onClick}
      />,
    );

    const card = screen.getByRole('button', { name: 'SLA 达成率' });
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(card.className).toContain('aura-kpi-card--success');
    expect(card.className).toContain('aura-kpi-card--active');

    const progressbar = screen.getByRole('progressbar');
    expect(progressbar.getAttribute('aria-valuenow')).toBe('100');

    // 使用原生 <button> 自动提供 Enter / Space 键盘激活与完整无障碍语义
    expect(card.tagName).toBe('BUTTON');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<KpiCard title="负值裁剪" value={0} progress={-15} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(
      '0',
    );
    expect(container.querySelector('button')).toBeNull();
  });

  it('loading 态渲染骨架占位并设置 aria-busy', () => {
    const { container } = render(<KpiCard title="加载中" value={0} loading />);
    const root = container.querySelector('[data-aura-kpi-card]');
    expect(root?.getAttribute('aria-busy')).toBe('true');
    expect(
      container.querySelectorAll('.aura-kpi-card__skeleton-line').length,
    ).toBe(3);
  });

  it('通过 axe 无障碍检查', async () => {
    const { container } = render(
      <KpiCard
        title="月度营收"
        value={560000}
        prefix="¥"
        delta="+8.6%"
        deltaLabel="同比"
        sparkline={[12, 18, 22, 28]}
        progress={76}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
