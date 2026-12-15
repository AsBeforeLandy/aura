import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { TokenUsage, computeTokenMetrics, formatTokenCount } from './index';
import { formatCostUsd } from './utils';

describe('TokenUsage utils', () => {
  it('正常：formatTokenCount 与 formatCostUsd 覆盖常见量级', () => {
    expect(formatTokenCount(0)).toBe('0');
    expect(formatTokenCount(-10)).toBe('0');
    expect(formatTokenCount(Number.NaN)).toBe('0');
    expect(formatTokenCount(512)).toBe('512');
    expect(formatTokenCount(1000)).toBe('1k');
    expect(formatTokenCount(12500)).toBe('12.5k');
    expect(formatTokenCount(128000)).toBe('128k');
    expect(formatTokenCount(1_250_000)).toBe('1.25M');

    expect(formatCostUsd(undefined)).toBeNull();
    expect(formatCostUsd(-0.5)).toBeNull();
    expect(formatCostUsd(0)).toBe('$0.00');
    expect(formatCostUsd(0.0142)).toBe('$0.0142');
    expect(formatCostUsd(2.5)).toBe('$2.50');
  });

  it('正常与边界：computeTokenMetrics 计算三档水位、溢出与非法阈值回退', () => {
    const normal = computeTokenMetrics({
      inputTokens: 20_000,
      cachedTokens: 10_000,
      outputTokens: 6_000,
      reasoningTokens: 4_000,
      maxTokens: 100_000,
    });
    expect(normal.totalTokens).toBe(40_000);
    expect(normal.percent).toBe(40);
    expect(normal.level).toBe('normal');
    expect(normal.segments).toEqual({
      input: 20,
      cached: 10,
      output: 6,
      reasoning: 4,
    });

    const warning = computeTokenMetrics({
      inputTokens: 80_000,
      maxTokens: 100_000,
    });
    expect(warning.level).toBe('warning');

    const danger = computeTokenMetrics({
      inputTokens: 150_000,
      maxTokens: 100_000,
    });
    expect(danger.level).toBe('danger');
    expect(danger.percent).toBe(100);
    expect(danger.rawPercent).toBe(150);
    expect(danger.segments.input).toBe(100);

    // 零用量与非法 maxTokens 回退 128000
    const zero = computeTokenMetrics({
      inputTokens: -100,
      maxTokens: 0,
      warningThreshold: Number.NaN,
      dangerThreshold: 1.5,
    });
    expect(zero.maxTokens).toBe(128_000);
    expect(zero.totalTokens).toBe(0);
    expect(zero.segments).toEqual({
      input: 0,
      cached: 0,
      output: 0,
      reasoning: 0,
    });
  });
});

describe('TokenUsage', () => {
  // ── 正常 ──────────────────────────────────────────
  it('正常：标准模式渲染多段进度条、图例、费用估算与无障碍属性', () => {
    const { container } = render(
      <TokenUsage
        inputTokens={24_000}
        cachedTokens={12_000}
        outputTokens={6_400}
        reasoningTokens={3_200}
        maxTokens={128_000}
        costUsd={0.0142}
      />,
    );

    const bar = screen.getByRole('progressbar', { name: '上下文 Token 用量' });
    expect(bar.getAttribute('aria-valuenow')).toBe('45600');
    expect(bar.getAttribute('aria-valuemax')).toBe('128000');
    expect(screen.getByText('正常')).toBeDefined();
    expect(screen.getByText('$0.0142')).toBeDefined();
    expect(screen.getByText('输入')).toBeDefined();
    expect(screen.getByText('缓存')).toBeDefined();
    expect(screen.getByText('输出')).toBeDefined();
    expect(screen.getByText('推理')).toBeDefined();
    expect(
      container.querySelector('.aura-x-token-usage-seg--cached'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-x-token-usage-seg--reasoning'),
    ).not.toBeNull();
  });

  it('正常：高水位展示告警态并触发 onCompact 回调', () => {
    const onCompact = vi.fn();
    const { container, rerender } = render(
      <TokenUsage
        inputTokens={96_000}
        outputTokens={4_000}
        maxTokens={128_000}
        onCompact={onCompact}
      />,
    );

    expect(
      container.querySelector('.aura-x-token-usage--warning'),
    ).not.toBeNull();
    expect(screen.getByText('接近上限')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: '压缩上下文' }));
    expect(onCompact).toHaveBeenCalledTimes(1);

    rerender(
      <TokenUsage
        inputTokens={120_000}
        maxTokens={128_000}
        onCompact={onCompact}
        compactLabel="立即释放"
      />,
    );
    expect(
      container.querySelector('.aura-x-token-usage--danger'),
    ).not.toBeNull();
    expect(screen.getByText('即将溢出')).toBeDefined();
    expect(screen.getByRole('button', { name: '立即释放' })).toBeDefined();
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：紧凑胶囊模式与关闭 showBreakdown 渲染单色水位条', () => {
    const onCompact = vi.fn();
    const { container, rerender } = render(
      <TokenUsage
        inputTokens={102_400}
        maxTokens={128_000}
        costUsd={0.052}
        compact
        onCompact={onCompact}
      />,
    );

    expect(
      container.querySelector('.aura-x-token-usage--compact'),
    ).not.toBeNull();
    expect(screen.getByText('102.4k / 128k')).toBeDefined();
    expect(screen.getByText('80%')).toBeDefined();
    expect(screen.getByText('$0.0520')).toBeDefined();

    rerender(
      <TokenUsage
        inputTokens={40_000}
        maxTokens={128_000}
        showBreakdown={false}
      />,
    );
    expect(container.querySelector('.aura-x-token-usage-legend')).toBeNull();
    expect(
      container.querySelector('.aura-x-token-usage-seg--level-normal'),
    ).not.toBeNull();
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：标准模式与紧凑模式均无 axe 违规', async () => {
    const { container: cardContainer } = render(
      <TokenUsage
        inputTokens={96_000}
        cachedTokens={12_000}
        outputTokens={8_000}
        reasoningTokens={4_000}
        maxTokens={128_000}
        costUsd={0.0328}
        onCompact={() => {}}
      />,
    );
    expect(await axe(cardContainer)).toHaveNoViolations();

    const { container: compactContainer } = render(
      <TokenUsage
        inputTokens={118_000}
        maxTokens={128_000}
        compact
        onCompact={() => {}}
      />,
    );
    expect(await axe(compactContainer)).toHaveNoViolations();
  });
});
