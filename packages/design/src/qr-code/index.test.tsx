import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { QRCode, generateQRMatrix } from './index';
import { encodeUtf8Bytes, qrMatrixToSvgPath } from './utils';
import { ConfigProvider, enUS } from '../index';

describe('qr-code utils', () => {
  it('should generate standard QR matrices across versions 1~10 and error levels', () => {
    const v1 = generateQRMatrix('https://a.io', 'M');
    expect(v1.length).toBe(21);
    expect(v1[0].length).toBe(21);
    // 左上角定位符外框左上角必为深色，隔离带 (7, 0) 必为浅色
    expect(v1[0][0]).toBe(true);
    expect(v1[7][0]).toBe(false);

    // 16 字节在 M 等级下自动升级到 Version 2 (25×25)
    const v2 = generateQRMatrix('https://aura.dev', 'M');
    expect(v2.length).toBe(25);

    // 中文 UTF-8 与不同纠错等级
    const zh = generateQRMatrix('你好 Aura 设计系统', 'H');
    expect(zh.length).toBeGreaterThanOrEqual(25);

    // 较长文本触发版本 7+（含 18-bit 版本信息与多校正图案）
    const longText =
      'https://aura.design/docs/components/qr-code?payload='.repeat(3);
    const v7Plus = generateQRMatrix(longText, 'Q');
    expect(v7Plus.length).toBeGreaterThanOrEqual(45);

    // 超长文本自动安全截断到版本 10（57×57）而不崩溃
    const huge = 'A'.repeat(600);
    const v10 = generateQRMatrix(huge, 'L');
    expect(v10.length).toBe(57);

    const path = qrMatrixToSvgPath(v1, 2);
    expect(path.startsWith('M')).toBe(true);
    expect(encodeUtf8Bytes('Aura 中').length).toBe(8);
  });

  it('should fallback safely on empty or invalid errorLevel', () => {
    const empty = generateQRMatrix('');
    expect(empty.length).toBe(21);
    const fallback = generateQRMatrix('abc', 'X' as 'M');
    expect(fallback.length).toBe(21);
  });
});

describe('QRCode', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render accessible SVG QRCode with optional icon and custom colors', () => {
    const { container, getByRole } = render(
      <QRCode
        value="https://aura.design"
        size={180}
        icon="https://example.com/logo.png"
        iconSize={36}
        color="#7c3aed"
        bgColor="#faf5ff"
        errorLevel="H"
        className="custom-qr"
      />,
    );

    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-qrcode')).toBe(true);
    expect(root.classList.contains('aura-qrcode-bordered')).toBe(true);
    expect(root.classList.contains('custom-qr')).toBe(true);
    expect(root.style.width).toBe('180px');

    const imgRegion = getByRole('img', { name: 'QRCode: https://aura.design' });
    expect(imgRegion.querySelector('svg path')).not.toBeNull();
    expect(imgRegion.querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/logo.png',
    );
  });

  it('should render expired, loading, scanned overlays and trigger onRefresh', () => {
    const onRefresh = vi.fn();
    const { getByText, getByRole, rerender } = render(
      <QRCode
        value="https://aura.design"
        status="expired"
        onRefresh={onRefresh}
      />,
    );

    expect(getByText('二维码已过期')).toBeDefined();
    fireEvent.click(getByRole('button', { name: '点击刷新' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    rerender(<QRCode value="https://aura.design" status="loading" />);
    expect(getByText('二维码生成中...')).toBeDefined();

    rerender(
      <ConfigProvider locale={enUS}>
        <QRCode value="https://aura.design" status="scanned" />
      </ConfigProvider>,
    );
    expect(getByText('Scanned')).toBeDefined();
  });

  it('should support custom statusRender and borderless mode', () => {
    const { container, getByText } = render(
      <QRCode
        value="https://aura.design"
        bordered={false}
        status="expired"
        statusRender={({ status }) => <div>自定义状态: {status}</div>}
      />,
    );
    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-qrcode-bordered')).toBe(false);
    expect(getByText('自定义状态: expired')).toBeDefined();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should render canvas mode and draw onto 2d context when available', () => {
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);

    const { container } = render(
      <QRCode
        value="canvas-test"
        type="canvas"
        color="#111827"
        bgColor="#ffffff"
      />,
    );
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(mockCtx.fillRect).toHaveBeenCalled();

    getCtxSpy.mockRestore();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should handle invalid size, iconSize and empty value without crashing', () => {
    const refObj = React.createRef<HTMLDivElement>();
    const { container, getByRole } = render(
      <QRCode ref={refObj} value="" size={-20} iconSize={0} />,
    );
    expect(refObj.current).not.toBeNull();
    const root = container.firstChild as HTMLDivElement;
    expect(root.style.width).toBe('160px');
    expect(getByRole('img', { name: 'QRCode' })).toBeDefined();
  });

  it('should support canvas icon drawing, getContext error fallback, fn ref and pure-JS UTF-8 fallback', () => {
    // 测试无 TextEncoder 时的纯 JS UTF-8 编码分支（ASCII / 2-byte / 3-byte / 4-byte emoji）
    const origTextEncoder = globalThis.TextEncoder;
    (
      globalThis as unknown as { TextEncoder?: typeof TextEncoder }
    ).TextEncoder = undefined;
    try {
      expect(encodeUtf8Bytes('Aé中🚀').length).toBe(10);
    } finally {
      globalThis.TextEncoder = origTextEncoder;
    }

    // Canvas + icon onload 绘制分支
    const originalImage = globalThis.Image;
    const imgInstances: Array<{ onload?: () => void; src: string }> = [];
    class MockImage {
      crossOrigin = '';
      onload?: () => void;
      src = '';
      constructor() {
        imgInstances.push(this);
      }
    }
    globalThis.Image = MockImage as unknown as typeof Image;

    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D;

    const getCtxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValueOnce(mockCtx)
      .mockImplementationOnce(() => {
        throw new Error('no canvas');
      });

    const fnRef = vi.fn();
    try {
      const { rerender, unmount } = render(
        <QRCode
          ref={fnRef}
          value="canvas-with-icon"
          type="canvas"
          icon="https://example.com/icon.png"
          bgColor="#ffffff"
        />,
      );
      expect(fnRef).toHaveBeenCalled();
      imgInstances[0]?.onload?.();
      expect(mockCtx.drawImage).toHaveBeenCalled();

      // getContext 抛错安全降级
      rerender(<QRCode value="canvas-err" type="canvas" />);
      unmount();
    } finally {
      getCtxSpy.mockRestore();
      globalThis.Image = originalImage;
    }
  });
});
