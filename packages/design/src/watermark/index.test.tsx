import { describe, it, expect, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { Watermark } from './index';
import {
  buildWatermarkLayerCssText,
  buildWatermarkSvgDataUri,
  escapeXml,
  normalizeWatermarkLines,
  resolveFontSize,
  resolveFontStyle,
  resolveFontWeight,
  resolveWatermarkMetrics,
} from './utils';

describe('watermark utils', () => {
  it('should normalize content lines and font options', () => {
    expect(normalizeWatermarkLines('Aura')).toEqual(['Aura']);
    expect(normalizeWatermarkLines(['Line 1', '', 'Line 2'])).toEqual([
      'Line 1',
      'Line 2',
    ]);
    expect(normalizeWatermarkLines(undefined)).toEqual([]);

    expect(resolveFontSize(18)).toBe(18);
    expect(resolveFontSize('20px')).toBe(20);
    expect(resolveFontSize(-5)).toBe(14);
    expect(resolveFontSize('abc')).toBe(14);

    expect(resolveFontWeight('light')).toBe(300);
    expect(resolveFontWeight('weight')).toBe(600);
    expect(resolveFontWeight(700)).toBe(700);
    expect(resolveFontWeight('normal')).toBe('normal');

    expect(resolveFontStyle('none')).toBe('normal');
    expect(resolveFontStyle('italic')).toBe('italic');
    expect(escapeXml('<a & "b" \'c\'>')).toBe(
      '&lt;a &amp; &quot;b&quot; &#39;c&#39;&gt;',
    );
  });

  it('should resolve metrics and build SVG data URI and CSS text', () => {
    const metrics = resolveWatermarkMetrics({
      width: 150,
      height: 80,
      gap: [80, 60],
      offset: [20, 10],
      rotate: -30,
    });
    expect(metrics).toMatchObject({
      markWidth: 150,
      markHeight: 80,
      gapX: 80,
      gapY: 60,
      offsetLeft: 20,
      offsetTop: 10,
      tileWidth: 460,
      tileHeight: 280,
      rotate: -30,
    });

    const svgUri = buildWatermarkSvgDataUri({
      lines: ['Aura', 'Internal'],
      metrics,
      resolvedColor: 'currentColor',
      useDefaultOpacity: true,
    });
    expect(svgUri.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(svgUri)).toContain('Aura');

    const imgUri = buildWatermarkSvgDataUri({
      lines: [],
      image: 'https://example.com/logo.png',
      metrics,
      resolvedColor: 'currentColor',
      useDefaultOpacity: false,
    });
    expect(decodeURIComponent(imgUri)).toContain('<image');

    const emptyUri = buildWatermarkSvgDataUri({
      lines: [],
      metrics,
      resolvedColor: 'currentColor',
      useDefaultOpacity: true,
    });
    expect(decodeURIComponent(emptyUri)).toContain('<svg');

    const css = buildWatermarkLayerCssText({
      dataUrl: svgUri,
      backgroundSize: 460,
      zIndex: 12,
      offsetLeft: 20,
      offsetTop: 10,
    });
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('z-index: 12');
  });
});

describe('Watermark', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render children and attach non-interactive watermark layer', () => {
    const { container, getByText } = render(
      <Watermark
        content={['Aura Design', '机密文档']}
        zIndex={15}
        className="custom-wm"
        style={{ minHeight: 200 }}
      >
        <div>业务正文</div>
      </Watermark>,
    );

    expect(getByText('业务正文')).toBeDefined();
    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-watermark')).toBe(true);
    expect(root.classList.contains('custom-wm')).toBe(true);

    const layer = root.querySelector(
      '[data-aura-watermark="true"]',
    ) as HTMLDivElement;
    expect(layer).not.toBeNull();
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.style.pointerEvents).toBe('none');
    expect(layer.style.zIndex).toBe('15');
    expect(layer.style.backgroundImage).toMatch(/data:image\/(png|svg\+xml)/);
  });

  it('should recover automatically via MutationObserver when layer is removed or mutated', async () => {
    const { container } = render(
      <Watermark content="机密防篡改">
        <div>敏感内容</div>
      </Watermark>,
    );
    const root = container.firstChild as HTMLDivElement;
    const initialLayer = root.querySelector(
      '[data-aura-watermark="true"]',
    ) as HTMLDivElement;
    expect(initialLayer).not.toBeNull();

    // 模拟外部恶意移除水印节点
    root.removeChild(initialLayer);
    await waitFor(() => {
      const restored = root.querySelector('[data-aura-watermark="true"]');
      expect(restored).not.toBeNull();
    });

    // 模拟外部恶意修改 style 隐藏水印
    const secondLayer = root.querySelector(
      '[data-aura-watermark="true"]',
    ) as HTMLDivElement;
    secondLayer.setAttribute('style', 'display: none');
    await waitFor(() => {
      const restored = root.querySelector(
        '[data-aura-watermark="true"]',
      ) as HTMLDivElement;
      expect(restored).not.toBeNull();
      expect(restored.style.pointerEvents).toBe('none');
    });
  });

  it('should use canvas 2d context when available', () => {
    const mockCtx = {
      save: vi.fn(),
      scale: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      restore: vi.fn(),
      globalAlpha: 1,
      fillStyle: '',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);
    const toDataSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,AAAA');

    const { container } = render(
      <Watermark
        content="Canvas Mode"
        font={{ color: 'rgba(124, 58, 237, 0.2)', fontSize: 16 }}
      >
        <p>正文</p>
      </Watermark>,
    );
    const layer = container.querySelector(
      '[data-aura-watermark="true"]',
    ) as HTMLDivElement;
    expect(layer.style.backgroundImage).toContain('data:image/png;base64,AAAA');

    getCtxSpy.mockRestore();
    toDataSpy.mockRestore();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should omit watermark layer when content and image are both empty', () => {
    const { container, rerender } = render(
      <Watermark content="临时水印" inherit={false}>
        <div>内容</div>
      </Watermark>,
    );
    const root = container.firstChild as HTMLDivElement;
    expect(root.getAttribute('data-watermark-inherit')).toBe('false');
    expect(root.querySelector('[data-aura-watermark="true"]')).not.toBeNull();

    rerender(
      <Watermark content="" inherit={false}>
        <div>内容</div>
      </Watermark>,
    );
    expect(root.querySelector('[data-aura-watermark="true"]')).toBeNull();
  });

  it('should support image watermark and fallback to content on image error', () => {
    const originalImage = globalThis.Image;
    const handlers: Array<{
      onload?: () => void;
      onerror?: () => void;
    }> = [];

    class MockImage {
      crossOrigin = '';
      referrerPolicy = '';
      onload?: () => void;
      onerror?: () => void;
      private _src = '';
      constructor() {
        handlers.push(this);
      }
      set src(v: string) {
        this._src = v;
      }
      get src() {
        return this._src;
      }
    }

    globalThis.Image = MockImage as unknown as typeof Image;
    // 强制走 SVG 降级路径以同时校验无 Canvas 兜底与图片加载失败回退到文字水印
    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);

    try {
      const { container } = render(
        <Watermark image="https://example.com/mark.png" content="降级文字">
          <div>内容</div>
        </Watermark>,
      );
      expect(
        container.querySelector('[data-aura-watermark="true"]'),
      ).not.toBeNull();

      // 触发 onload 路径与 onerror 降级路径
      handlers[0]?.onload?.();
      handlers[0]?.onerror?.();
      const layer = container.querySelector(
        '[data-aura-watermark="true"]',
      ) as HTMLDivElement;
      expect(decodeURIComponent(layer.style.backgroundImage)).toContain(
        '降级文字',
      );
    } finally {
      getCtxSpy.mockRestore();
      globalThis.Image = originalImage;
    }
  });

  // ── 异常 ──────────────────────────────────────────
  it('should handle invalid metrics and unmount cleanly without errors', () => {
    const refObj = React.createRef<HTMLDivElement>();
    const { unmount } = render(
      <Watermark
        ref={refObj}
        content="异常参数测试"
        width={-10}
        height={0}
        gap={[-1, Number.NaN]}
        rotate={Number.NaN}
      >
        <div>内容</div>
      </Watermark>,
    );
    expect(refObj.current).not.toBeNull();
    expect(() => unmount()).not.toThrow();
  });

  it('should support canvas image draw, toDataURL failure fallback, function ref and unrelated mutations', async () => {
    const originalImage = globalThis.Image;
    const handlers: Array<{ onload?: () => void; onerror?: () => void }> = [];
    class MockImage {
      crossOrigin = '';
      referrerPolicy = '';
      onload?: () => void;
      onerror?: () => void;
      src = '';
      constructor() {
        handlers.push(this);
      }
    }
    globalThis.Image = MockImage as unknown as typeof Image;

    const mockCtx = {
      save: vi.fn(),
      scale: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      restore: vi.fn(),
      globalAlpha: 1,
      fillStyle: '',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);
    const toDataSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValueOnce('data:image/png;base64,IMG')
      .mockReturnValueOnce('data:,')
      .mockImplementationOnce(() => {
        throw new Error('tainted canvas');
      });

    const fnRef = vi.fn();
    try {
      const { container, rerender } = render(
        <Watermark
          ref={fnRef}
          image="https://example.com/logo.png"
          style={{ ['--aura-text' as string]: '#111827' }}
        >
          <span className="child">child</span>
        </Watermark>,
      );
      expect(fnRef).toHaveBeenCalled();
      handlers[0]?.onload?.();
      expect(mockCtx.drawImage).toHaveBeenCalled();

      // 触发非水印子节点变更，不应误删重建
      const child = container.querySelector('.child') as HTMLElement;
      child.setAttribute('class', 'child updated');

      // toDataURL 返回空 data:, 时降级为 SVG
      rerender(
        <Watermark content="降级 1" offset={[10, 10]}>
          <span>child</span>
        </Watermark>,
      );
      let layer = container.querySelector(
        '[data-aura-watermark="true"]',
      ) as HTMLDivElement;
      expect(layer.style.backgroundImage).toContain('data:image/svg+xml');

      // toDataURL 抛错时降级为 SVG
      rerender(
        <Watermark content="降级 2">
          <span>child</span>
        </Watermark>,
      );
      layer = container.querySelector(
        '[data-aura-watermark="true"]',
      ) as HTMLDivElement;
      expect(layer.style.backgroundImage).toContain('data:image/svg+xml');
    } finally {
      getCtxSpy.mockRestore();
      toDataSpy.mockRestore();
      globalThis.Image = originalImage;
    }
  });
});
