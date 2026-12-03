import React from 'react';
import { renderToString } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AuroraWave3D } from './AuroraWave3D';
import {
  computeAuroraWaveHeight,
  resolveAuroraPalette,
  resolveAuroraQuality,
} from '../core/aurora-wave';

describe('aurora-wave 纯函数层', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--aura-primary-500');
    document.documentElement.style.removeProperty('--aura-primary-600');
    document.documentElement.style.removeProperty('--aura-primary-300');
    document.documentElement.style.removeProperty('--aura-info');
    document.documentElement.style.removeProperty('--aura-bg');
  });

  it('resolveAuroraPalette 区分亮/暗模式的底色、默认色带与发光强度，并支持读取 CSS 令牌', () => {
    const dark = resolveAuroraPalette('dark');
    const light = resolveAuroraPalette('light');

    expect(dark.mode).toBe('dark');
    expect(light.mode).toBe('light');
    expect(dark.glowIntensity).toBeGreaterThan(light.glowIntensity);
    expect(dark.background).not.toBe(light.background);
    expect(dark.colors).toHaveLength(3);
    expect(light.colors).toHaveLength(3);

    // 注入 Aura 令牌后自动跟随主题色
    document.documentElement.style.setProperty('--aura-primary-500', '#2563eb');
    document.documentElement.style.setProperty('--aura-info', '#06b6d4');
    document.documentElement.style.setProperty('--aura-bg', '#0a0f1d');
    const themed = resolveAuroraPalette('dark');
    expect(themed.colors[0]).toBe('#2563eb');
    expect(themed.colors[1]).toBe('#06b6d4');
    expect(themed.background).toBe('#0a0f1d');
  });

  it('resolveAuroraPalette 支持自定义三色并在空串时安全回退默认色', () => {
    const custom = resolveAuroraPalette('dark', [
      '#22d3ee',
      '#a855f7',
      '#34d399',
    ]);
    expect(custom.colors).toEqual(['#22d3ee', '#a855f7', '#34d399']);

    const fallback = resolveAuroraPalette('light', ['', '   ', '#f472b6']);
    expect(fallback.colors[0]).not.toBe('');
    expect(fallback.colors[1].trim()).not.toBe('');
    expect(fallback.colors[2]).toBe('#f472b6');
  });

  it('resolveAuroraQuality 根据性能档位与硬件指标输出网格密度、DPR 与帧率因子', () => {
    const high = resolveAuroraQuality('high');
    const low = resolveAuroraQuality('low');
    const autoLowMem = resolveAuroraQuality('auto', 4, 8);
    const autoLowCore = resolveAuroraQuality('auto', 16, 4);
    const autoHigh = resolveAuroraQuality('auto', 16, 12);

    expect(high).toEqual({
      segmentsX: 96,
      segmentsZ: 48,
      dpr: [1, 2],
      frameFactor: 1,
      antialias: true,
    });
    expect(low).toEqual({
      segmentsX: 36,
      segmentsZ: 18,
      dpr: [1, 1],
      frameFactor: 0.65,
      antialias: false,
    });
    expect(autoLowMem).toEqual({
      segmentsX: 64,
      segmentsZ: 32,
      dpr: [1, 1.5],
      frameFactor: 0.85,
      antialias: true,
    });
    expect(autoLowCore).toEqual(autoLowMem);
    expect(autoHigh).toEqual(high);
  });

  it('computeAuroraWaveHeight 具备确定性、严格有界且能防御非有限输入', () => {
    const h1 = computeAuroraWaveHeight(1.5, -2.0, 0.8, 1.2, 1.15);
    const h2 = computeAuroraWaveHeight(1.5, -2.0, 0.8, 1.2, 1.15);
    expect(h1).toBe(h2);
    expect(Math.abs(h1)).toBeLessThanOrEqual(1.2);

    // 振幅为 0 时恒为 0
    expect(computeAuroraWaveHeight(3, 4, 2, 0, 1.5)).toBe(0);

    // 随时间推进产生变化
    const hLater = computeAuroraWaveHeight(1.5, -2.0, 2.4, 1.2, 1.15);
    expect(hLater).not.toBe(h1);

    // 非法数值安全回退 0
    expect(computeAuroraWaveHeight(Number.NaN, 0, 1, 1, 1)).toBe(0);
    expect(computeAuroraWaveHeight(0, Number.POSITIVE_INFINITY, 1, 1, 1)).toBe(
      0,
    );
    expect(computeAuroraWaveHeight(0, 0, 1, Number.NaN, 1)).toBe(0);
  });
});

describe('AuroraWave3D 组件渲染、无障碍与 SSR', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-mode');
    document.documentElement.removeAttribute('data-theme');
  });

  it('默认渲染容器、支持 className/style/ref 透传、children 叠加及 aria-hidden 隔离', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(
      <AuroraWave3D
        ref={ref}
        height={400}
        className="hero-aurora"
        style={{ borderRadius: 16 }}
      >
        <h1>极光丝绸首屏</h1>
        <button type="button">立即体验</button>
      </AuroraWave3D>,
    );

    const root = ref.current;
    expect(root).not.toBeNull();
    expect(root?.classList.contains('aura-aurora-wave3d')).toBe(true);
    expect(root?.classList.contains('hero-aurora')).toBe(true);
    expect(root?.style.height).toBe('400px');
    expect(root?.style.borderRadius).toBe('16px');
    expect(AuroraWave3D.displayName).toBe('AuroraWave3D');

    // 未测量到容器尺寸前不创建 canvas，展示纯 CSS 降级占位并标 aria-hidden
    expect(container.querySelector('canvas')).toBeNull();
    const fallback = container.querySelector('[data-aura-aurora-fallback]');
    expect(fallback).not.toBeNull();
    expect(fallback?.getAttribute('aria-hidden')).toBe('true');

    // 前景 children 正常可读且可交互
    expect(screen.getByRole('heading', { name: '极光丝绸首屏' })).toBeDefined();
    expect(screen.getByRole('button', { name: '立即体验' })).toBeDefined();
  });

  it('支持函数式 ref、暗色主题感知及指针微视差事件（含 interactive=false）', () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    let captured: HTMLDivElement | null = null;
    const { container, rerender, unmount } = render(
      <AuroraWave3D
        ref={(node) => {
          captured = node;
        }}
        interactive
        colors={['#38bdf8', '#a855f7', '#34d399']}
      />,
    );

    expect(captured).not.toBeNull();
    fireEvent.pointerMove(captured!, { clientX: 120, clientY: 60 });
    fireEvent.pointerLeave(captured!);

    rerender(<AuroraWave3D interactive={false} performance="low" />);
    const root = container.firstElementChild as HTMLElement;
    fireEvent.pointerMove(root, { clientX: 40, clientY: 40 });
    unmount();
  });

  it('SSR renderToString 安全输出占位与前景内容且不创建 canvas', () => {
    const html = renderToString(
      <AuroraWave3D height={320} performance="auto">
        <section>
          <h2>Aura Aurora</h2>
        </section>
      </AuroraWave3D>,
    );

    expect(html).toContain('aura-aurora-wave3d');
    expect(html).toContain('data-aura-aurora-fallback="true"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('Aura Aurora');
    expect(html).not.toContain('<canvas');
  });
});
