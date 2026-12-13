import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, renderHook, waitFor } from '@testing-library/react';
import { exportChartSvg, exportChartDataUrl, downloadChart } from './export';
import { useChartExport } from '../hooks/useChartExport';
import { LineChart } from '../charts/line-chart';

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

const SAMPLE_DATA = [
  { month: '1月', orders: 120, refunds: 30 },
  { month: '2月', orders: 200, refunds: 40 },
  { month: '3月', orders: 150, refunds: 25 },
];

const SAMPLE_SERIES = [
  { key: 'orders', name: '订单量' },
  { key: 'refunds', name: '退款量' },
];

function createMockCanvasCtx() {
  return {
    scale: vi.fn(),
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    fillStyle: '',
  };
}

function mockObjectUrl(returnValue: string) {
  const hadCreate = Object.prototype.hasOwnProperty.call(
    URL,
    'createObjectURL',
  );
  const hadRevoke = Object.prototype.hasOwnProperty.call(
    URL,
    'revokeObjectURL',
  );
  const origCreate = URL.createObjectURL;
  const origRevoke = URL.revokeObjectURL;

  const createSpy = vi.fn(() => returnValue);
  const revokeSpy = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: createSpy,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revokeSpy,
  });

  return {
    createSpy,
    revokeSpy,
    restore() {
      if (hadCreate) {
        Object.defineProperty(URL, 'createObjectURL', {
          configurable: true,
          writable: true,
          value: origCreate,
        });
      } else {
        delete (URL as unknown as Record<string, unknown>).createObjectURL;
      }
      if (hadRevoke) {
        Object.defineProperty(URL, 'revokeObjectURL', {
          configurable: true,
          writable: true,
          value: origRevoke,
        });
      } else {
        delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
      }
    },
  };
}

function mockImageAutoLoad(shouldFail = false) {
  const OriginalImage = globalThis.Image;
  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private _src = '';
    get src() {
      return this._src;
    }
    set src(val: string) {
      this._src = val;
      queueMicrotask(() => {
        if (shouldFail) this.onerror?.();
        else this.onload?.();
      });
    }
  }
  globalThis.Image = MockImage as unknown as typeof Image;
  return () => {
    globalThis.Image = OriginalImage;
  };
}

describe('双内核高清导出（core/export & useChartExport）', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      RECT,
    );
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
      RECT,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.style.removeProperty('--aura-bg');
    document.documentElement.style.removeProperty('--aura-text');
    document.documentElement.style.removeProperty('--aura-primary-700');
    document.documentElement.removeAttribute('data-theme');
  });

  describe('exportChartSvg', () => {
    it('克隆主 SVG 并补齐 xmlns、尺寸、字体与背景矩形', () => {
      const { container } = render(
        <LineChart
          data={SAMPLE_DATA}
          xKey="month"
          series={SAMPLE_SERIES}
          animation={false}
        />,
      );

      const svgStr = exportChartSvg(container, { backgroundColor: '#ffffff' });
      expect(svgStr).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svgStr).toContain('width="600"');
      expect(svgStr).toContain('height="300"');
      expect(svgStr).toContain('font-family=');
      expect(svgStr).toContain('<rect');
      expect(svgStr).toContain('fill="#ffffff"');
    });

    it('解析属性与行内样式中的 var(--aura-*) 和 currentColor，支持 xlink:href', () => {
      document.documentElement.style.setProperty(
        '--aura-primary-700',
        '#7c3aed',
      );
      document.documentElement.style.setProperty('--aura-text', '#1f2937');
      document.documentElement.style.setProperty('--aura-bg', '#fafafa');

      const wrapper = document.createElement('div');
      wrapper.style.color = 'rgb(17, 24, 39)';
      wrapper.innerHTML = `
        <div class="aura-chart__plot">
          <svg width="240" height="120">
            <path d="M0,0L100,100" stroke="var(--aura-primary-700, #000)" fill="currentColor" style="color: var(--aura-text)" />
            <text x="10" y="20">标签</text>
            <use xlink:href="#icon" />
          </svg>
        </div>
      `;
      document.body.appendChild(wrapper);

      try {
        const svgStr = exportChartSvg(wrapper);
        expect(svgStr).toContain('#7c3aed');
        expect(svgStr).toContain('#1f2937');
        expect(svgStr).toContain('fill="#fafafa"');
        expect(svgStr).toContain('xmlns:xlink="http://www.w3.org/1999/xlink"');
        expect(svgStr).not.toContain('var(--aura-primary-700');
        expect(svgStr).not.toContain('currentColor');
      } finally {
        document.body.removeChild(wrapper);
      }
    });

    // P1 回归：嵌套括号 fallback（如 var(--x, rgba(12, 34, 56, 0.5))）不被截断
    it('支持嵌套括号的 CSS 变量 fallback（var(--x, rgba(...))）', () => {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = `
        <svg width="160" height="80">
          <rect x="0" y="0" width="80" height="40" fill="var(--aura-missing-token, rgba(12, 34, 56, 0.5))" />
        </svg>
      `;
      document.body.appendChild(wrapper);
      try {
        const svgStr = exportChartSvg(wrapper, {
          backgroundColor: 'transparent',
        });
        expect(svgStr).toContain('fill="rgba(12, 34, 56, 0.5)"');
        expect(svgStr).not.toContain('var(--aura-missing-token');
      } finally {
        document.body.removeChild(wrapper);
      }
    });

    // 边界：transparent 背景不插入背景矩形，且支持 viewBox 兜底测量
    it('backgroundColor 为 transparent 时不插入背景矩形并支持 viewBox 兜底', () => {
      vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue({
        ...RECT,
        width: 0,
        height: 0,
      });

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `<svg viewBox="0 0 320 180"><circle cx="10" cy="10" r="5" fill="#7c3aed" /></svg>`;
      document.body.appendChild(wrapper);

      try {
        const svgStr = exportChartSvg(wrapper, {
          backgroundColor: 'transparent',
        });
        expect(svgStr).toContain('width="320"');
        expect(svgStr).toContain('height="180"');
        expect(svgStr).not.toContain('<rect');
      } finally {
        document.body.removeChild(wrapper);
      }
    });

    // 异常：空容器或找不到 SVG 时抛明确错误
    it('无效容器或无 SVG 时抛出异常', () => {
      expect(() => exportChartSvg(null as unknown as HTMLElement)).toThrow(
        '未提供有效的容器元素',
      );

      const empty = document.createElement('div');
      expect(() => exportChartSvg(empty)).toThrow('未在容器中找到可导出的 SVG');
    });
  });

  describe('exportChartDataUrl', () => {
    it('format="svg" 导出 SVG 内核图表 DataURL', async () => {
      const { container } = render(
        <LineChart
          data={SAMPLE_DATA}
          xKey="month"
          series={SAMPLE_SERIES}
          animation={false}
        />,
      );

      const url = await exportChartDataUrl(container, { format: 'svg' });
      expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
      const decoded = decodeURIComponent(url.split(',')[1]);
      expect(decoded).toContain('<svg');
    });

    it('format="svg" 兼容纯 Canvas 内核（内嵌 image 标签）', async () => {
      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
        'data:image/png;base64,CANVAS_DATA',
      );

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `<div class="aura-chart__plot"><canvas width="400" height="200"></canvas></div>`;

      const url = await exportChartDataUrl(wrapper, {
        format: 'svg',
        backgroundColor: '#ffffff',
      });
      const decoded = decodeURIComponent(url.split(',')[1]);
      expect(decoded).toContain(
        '<image href="data:image/png;base64,CANVAS_DATA"',
      );
      expect(decoded).toContain('fill="#ffffff"');
    });

    it('format="png" 按 DOM 顺序合成 Canvas 与覆盖层 SVG 到离屏画布', async () => {
      const mockCtx = createMockCanvasCtx();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        mockCtx as unknown as CanvasRenderingContext2D,
      );
      const toDataUrlSpy = vi
        .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
        .mockReturnValue('data:image/png;base64,MERGED');
      const urlMock = mockObjectUrl('blob:mock-svg');
      const restoreImage = mockImageAutoLoad(false);

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `
        <div class="aura-chart__plot">
          <canvas width="600" height="300"></canvas>
          <svg width="600" height="300"><line x1="0" y1="0" x2="600" y2="300" stroke="#7c3aed" /></svg>
        </div>
      `;

      try {
        const result = await exportChartDataUrl(wrapper, {
          format: 'png',
          pixelRatio: 3,
          backgroundColor: '#f8fafc',
        });

        expect(result).toBe('data:image/png;base64,MERGED');
        expect(mockCtx.scale).toHaveBeenCalledWith(3, 3);
        expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 600, 300);
        // 依次绘制 canvas 底层 + svg 覆盖层
        expect(mockCtx.drawImage).toHaveBeenCalledTimes(2);
        expect(toDataUrlSpy).toHaveBeenCalledWith('image/png', undefined);
        expect(urlMock.createSpy).toHaveBeenCalledTimes(1);
        expect(urlMock.revokeSpy).toHaveBeenCalledWith('blob:mock-svg');
      } finally {
        urlMock.restore();
        restoreImage();
      }
    });

    it('format="jpeg" 在暗色模式下自动兜底深色实底并透传 quality', async () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      const mockCtx = createMockCanvasCtx();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        mockCtx as unknown as CanvasRenderingContext2D,
      );
      const toDataUrlSpy = vi
        .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
        .mockReturnValue('data:image/jpeg;base64,JPG');

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `<canvas width="400" height="200"></canvas>`;

      const result = await exportChartDataUrl(wrapper, {
        format: 'jpeg',
        pixelRatio: -1, // 边界：非法倍率应回退为 2
        quality: 0.8,
      });

      expect(result).toBe('data:image/jpeg;base64,JPG');
      expect(mockCtx.scale).toHaveBeenCalledWith(2, 2);
      expect(mockCtx.fillStyle).toBe('#111827');
      expect(mockCtx.fillRect).toHaveBeenCalledTimes(1);
      expect(toDataUrlSpy).toHaveBeenCalledWith('image/jpeg', 0.8);
    });

    // 异常：空容器、无图层、尺寸为 0、无 2D 上下文、图像加载失败均 reject
    it('异常场景全部返回 rejected Promise', async () => {
      await expect(
        exportChartDataUrl(null as unknown as HTMLElement),
      ).rejects.toThrow('未提供有效的容器元素');

      const empty = document.createElement('div');
      await expect(exportChartDataUrl(empty)).rejects.toThrow(
        '未在容器中找到可导出的画布或 SVG',
      );

      // 尺寸为 0
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        ...RECT,
        width: 0,
        height: 0,
      });
      const zeroCanvas = document.createElement('div');
      zeroCanvas.innerHTML = '<canvas width="0" height="0"></canvas>';
      await expect(exportChartDataUrl(zeroCanvas)).rejects.toThrow('尺寸为 0');

      // 恢复尺寸，测试 getContext 返回 null
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
        RECT,
      );
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
      const validCanvas = document.createElement('div');
      validCanvas.innerHTML = '<canvas width="200" height="100"></canvas>';
      await expect(exportChartDataUrl(validCanvas)).rejects.toThrow(
        '不支持 Canvas 2D',
      );

      // SVG 图像加载失败
      const mockCtx = createMockCanvasCtx();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        mockCtx as unknown as CanvasRenderingContext2D,
      );
      const restoreFailImage = mockImageAutoLoad(true);
      const svgBox = document.createElement('div');
      svgBox.innerHTML = '<svg width="200" height="100"></svg>';
      try {
        await expect(exportChartDataUrl(svgBox)).rejects.toThrow(
          'SVG 图像加载失败',
        );
      } finally {
        restoreFailImage();
      }
    });
  });

  describe('downloadChart', () => {
    it('触发浏览器下载、自动规范化文件名并安全释放 ObjectURL', async () => {
      const clickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {});
      const urlMock = mockObjectUrl('blob:download-chart');

      const { container } = render(
        <LineChart
          data={SAMPLE_DATA}
          xKey="month"
          series={SAMPLE_SERIES}
          animation={false}
        />,
      );

      let capturedDownload = '';
      const origAppend = document.body.appendChild.bind(document.body);
      vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
        if (node instanceof HTMLAnchorElement) {
          capturedDownload = node.download;
        }
        return origAppend(node);
      });

      vi.useFakeTimers();
      try {
        const dataUrl = await downloadChart(container, {
          format: 'svg',
          filename: '季度营收趋势',
        });

        expect(dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(
          true,
        );
        expect(capturedDownload).toBe('季度营收趋势.svg');
        expect(urlMock.createSpy).toHaveBeenCalledTimes(1);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        // 延迟至 1000ms 后释放，防止 Safari/慢磁盘下载被过早中断
        expect(urlMock.revokeSpy).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1000);
        expect(urlMock.revokeSpy).toHaveBeenCalledWith('blob:download-chart');
      } finally {
        vi.useRealTimers();
        urlMock.restore();
      }
    });

    it('已有扩展名时保留原文件名并支持 base64 PNG 下载', async () => {
      const mockCtx = createMockCanvasCtx();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        mockCtx as unknown as CanvasRenderingContext2D,
      );
      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
        'data:image/png;base64,AAECAw==',
      );
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        () => {},
      );
      const urlMock = mockObjectUrl('blob:png-file');

      const wrapper = document.createElement('div');
      wrapper.innerHTML = '<canvas width="200" height="100"></canvas>';

      let capturedDownload = '';
      const origAppend = document.body.appendChild.bind(document.body);
      vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
        if (node instanceof HTMLAnchorElement) {
          capturedDownload = node.download;
        }
        return origAppend(node);
      });

      vi.useFakeTimers();
      try {
        await downloadChart(wrapper, { format: 'png', filename: 'custom.png' });
        expect(capturedDownload).toBe('custom.png');
        vi.advanceTimersByTime(1000);
        expect(urlMock.revokeSpy).toHaveBeenCalledWith('blob:png-file');
      } finally {
        vi.useRealTimers();
        urlMock.restore();
      }
    });

    // 边界：环境无 createObjectURL 时直接回退为 DataURL 下载
    it('环境不支持 createObjectURL 时直接回退为 DataURL 下载', async () => {
      const clickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {});
      const { container } = render(
        <LineChart
          data={SAMPLE_DATA}
          xKey="month"
          series={SAMPLE_SERIES}
          animation={false}
        />,
      );

      let capturedHref = '';
      const origAppend = document.body.appendChild.bind(document.body);
      vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
        if (node instanceof HTMLAnchorElement) {
          capturedHref = node.href;
        }
        return origAppend(node);
      });

      const dataUrl = await downloadChart(container, { format: 'svg' });
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(capturedHref).toBe(dataUrl);
    });
  });

  describe('useChartExport Hook', () => {
    it('挂载容器后可调用 exportSvg / exportDataUrl / download', async () => {
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        () => {},
      );
      const urlMock = mockObjectUrl('blob:hook-dl');

      const { container } = render(
        <LineChart
          data={SAMPLE_DATA}
          xKey="month"
          series={SAMPLE_SERIES}
          animation={false}
        />,
      );

      const { result } = renderHook(() => useChartExport<HTMLDivElement>());
      (
        result.current.containerRef as { current: HTMLDivElement | null }
      ).current = container as HTMLDivElement;

      try {
        const svg = result.current.exportSvg();
        expect(svg).toContain('<svg');

        const dataUrl = await result.current.exportDataUrl({ format: 'svg' });
        expect(dataUrl).toContain('data:image/svg+xml');

        const downloaded = await result.current.download({ format: 'svg' });
        expect(downloaded).toBe(dataUrl);
        await waitFor(
          () => {
            expect(urlMock.revokeSpy).toHaveBeenCalledWith('blob:hook-dl');
          },
          { timeout: 2500 },
        );
      } finally {
        urlMock.restore();
      }
    });

    // 异常：未挂载 containerRef 时抛出友好错误
    it('未挂载 containerRef 时返回明确错误', async () => {
      const { result } = renderHook(() => useChartExport());

      expect(() => result.current.exportSvg()).toThrow('containerRef 尚未挂载');
      await expect(result.current.exportDataUrl()).rejects.toThrow(
        'containerRef 尚未挂载',
      );
      await expect(result.current.download()).rejects.toThrow(
        'containerRef 尚未挂载',
      );
    });
  });
});
