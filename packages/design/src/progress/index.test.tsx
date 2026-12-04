import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { Progress } from './index';

describe('Progress', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render line progress with ARIA progressbar semantics', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { getByRole, getByText, container } = render(
      <Progress ref={ref} percent={45} className="custom-progress" />,
    );

    const bar = getByRole('progressbar');
    expect(ref.current).toBe(bar);
    expect(bar.classList.contains('aura-progress-line')).toBe(true);
    expect(bar.classList.contains('aura-progress-status-normal')).toBe(true);
    expect(bar.classList.contains('custom-progress')).toBe(true);
    expect(bar.getAttribute('aria-valuenow')).toBe('45');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(getByText('45%')).toBeDefined();
    const track = container.querySelector(
      '.aura-progress-track',
    ) as HTMLDivElement;
    expect(track.style.width).toBe('45%');
  });

  it('should switch to success automatically at 100% unless status is exception', () => {
    const { getByRole, rerender } = render(<Progress percent={100} />);
    expect(
      getByRole('progressbar').classList.contains(
        'aura-progress-status-success',
      ),
    ).toBe(true);

    rerender(<Progress percent={100} status="exception" />);
    expect(
      getByRole('progressbar').classList.contains(
        'aura-progress-status-exception',
      ),
    ).toBe(true);
  });

  it('should render circle and dashboard modes with custom size, strokeWidth and colors', () => {
    const { container, rerender, getByText } = render(
      <Progress
        type="circle"
        percent={75}
        size={100}
        strokeWidth={8}
        strokeColor="var(--aura-info)"
        trailColor="var(--aura-border)"
      />,
    );
    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-progress-circle')).toBe(true);
    expect(root.style.width).toBe('100px');
    expect(getByText('75%')).toBeDefined();

    rerender(
      <Progress type="dashboard" percent={60} size="sm" status="success" />,
    );
    const dashRoot = container.firstChild as HTMLDivElement;
    expect(dashRoot.classList.contains('aura-progress-dashboard')).toBe(true);
    expect(dashRoot.style.width).toBe('80px');
    expect(dashRoot.classList.contains('aura-progress-status-success')).toBe(
      true,
    );
  });

  it('should support custom format, active status and showInfo=false', () => {
    const { getByText, queryByText, container, rerender } = render(
      <Progress
        percent={30}
        status="active"
        size="sm"
        format={(p) => `${p} 天`}
      />,
    );
    expect(getByText('30 天')).toBeDefined();
    expect(
      container.querySelector('.aura-progress-status-active'),
    ).not.toBeNull();

    rerender(<Progress percent={30} showInfo={false} size={12} />);
    expect(queryByText('30%')).toBeNull();
    const rail = container.querySelector(
      '.aura-progress-rail',
    ) as HTMLDivElement;
    expect(rail.style.height).toBe('12px');
  });

  // ── 边界 ──────────────────────────────────────────
  it('should clamp percent to [0, 100] and handle circle exception icon', () => {
    const { getByRole, rerender } = render(<Progress percent={-25} />);
    expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');

    rerender(<Progress percent={180} />);
    expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    expect(
      getByRole('progressbar').classList.contains(
        'aura-progress-status-success',
      ),
    ).toBe(true);

    rerender(<Progress type="circle" percent={0} status="exception" />);
    expect(
      getByRole('progressbar').classList.contains(
        'aura-progress-status-exception',
      ),
    ).toBe(true);
  });

  // ── 异常 ──────────────────────────────────────────
  it('should fallback non-finite percent values (NaN / Infinity) to 0', () => {
    const { getByRole, rerender } = render(<Progress percent={Number.NaN} />);
    expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');

    rerender(<Progress percent={Number.POSITIVE_INFINITY} />);
    expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');

    rerender(<Progress percent={Number.NEGATIVE_INFINITY} />);
    expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
  });

  // ── steps 分段、success 多段、对象渐变 strokeColor ─────────
  it('should support steps segmented mode, success segment and gradient strokeColor', () => {
    // 分段进度
    const { container, rerender } = render(
      <Progress
        percent={60}
        steps={5}
        strokeColor={{
          from: 'var(--aura-primary-500)',
          to: 'var(--aura-info)',
        }}
      />,
    );
    const stepItems = container.querySelectorAll('.aura-progress-steps-item');
    expect(stepItems.length).toBe(5);
    const activeSteps = container.querySelectorAll(
      '.aura-progress-steps-item-active',
    );
    expect(activeSteps.length).toBe(3);

    // 多段 success + 渐变线形
    rerender(
      <Progress
        percent={70}
        success={{ percent: 30, strokeColor: 'var(--aura-success)' }}
        strokeColor={{
          from: 'var(--aura-primary-500)',
          to: 'var(--aura-info)',
        }}
      />,
    );
    const successTrack = container.querySelector(
      '.aura-progress-success-track',
    ) as HTMLElement;
    expect(successTrack).not.toBeNull();
    expect(successTrack.style.width).toBe('30%');
    const mainTrack = container.querySelector(
      '.aura-progress-track',
    ) as HTMLElement;
    expect(mainTrack.style.backgroundImage).toContain('linear-gradient');

    // 环形渐变与 success 弧段
    rerender(
      <Progress
        type="circle"
        percent={80}
        success={{ percent: 40 }}
        strokeColor={{
          from: 'var(--aura-primary-500)',
          to: 'var(--aura-info)',
        }}
      />,
    );
    expect(container.querySelector('linearGradient')).not.toBeNull();
    expect(
      container.querySelector('.aura-progress-circle-success'),
    ).not.toBeNull();
  });
});
