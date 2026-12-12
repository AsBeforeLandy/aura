import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';
import { Image, ImagePreviewGroup } from './index';

describe('Image', () => {
  // ── 正常 ──────────────────────────────────────────
  it('renders image with ref forwarding and dimensions', () => {
    const ref = createRef<HTMLImageElement>();
    const onLoad = vi.fn();
    const { container } = render(
      <Image
        ref={ref}
        src="https://example.com/demo.png"
        alt="示例图"
        width={200}
        height={120}
        rootClassName="wrap-cls"
        className="img-cls"
        onLoad={onLoad}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLImageElement);
    expect(ref.current?.classList.contains('img-cls')).toBe(true);
    expect(container.querySelector('.wrap-cls')).not.toBeNull();

    fireEvent.load(ref.current as HTMLImageElement);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('opens preview modal and supports zoom, wheel, rotate, flip and ESC close', () => {
    const onVisibleChange = vi.fn();
    render(
      <Image
        src="https://example.com/thumb.png"
        alt="封面"
        preview={{
          src: 'https://example.com/hd.png',
          scaleStep: 0.5,
          minScale: 0.5,
          maxScale: 2,
          onVisibleChange,
        }}
      />,
    );

    const trigger = screen.getByRole('button', { name: '预览 封面' });
    fireEvent.click(trigger);

    expect(onVisibleChange).toHaveBeenCalledWith(true);
    const dialog = screen.getByRole('dialog', { name: '预览' });
    const previewImg = dialog.querySelector(
      '.aura-image-preview-img',
    ) as HTMLImageElement;
    expect(previewImg.getAttribute('src')).toBe('https://example.com/hd.png');

    // 放大与滚轮缩放
    fireEvent.click(screen.getByRole('button', { name: '放大' }));
    expect(previewImg.style.transform).toContain('scale3d(1.5, 1.5, 1)');

    fireEvent.wheel(dialog, { deltaY: -100 });
    expect(previewImg.style.transform).toContain('scale3d(2, 2, 1)');
    expect(
      (screen.getByRole('button', { name: '放大' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    fireEvent.wheel(dialog, { deltaY: 100 });
    expect(previewImg.style.transform).toContain('scale3d(1.5, 1.5, 1)');

    fireEvent.click(screen.getByRole('button', { name: '缩小' }));
    expect(previewImg.style.transform).toContain('scale3d(1, 1, 1)');

    // 旋转与翻转
    fireEvent.click(screen.getByRole('button', { name: '向右旋转' }));
    expect(previewImg.style.transform).toContain('rotate(90deg)');

    fireEvent.click(screen.getByRole('button', { name: '向左旋转' }));
    expect(previewImg.style.transform).toContain('rotate(0deg)');

    fireEvent.click(screen.getByRole('button', { name: '水平翻转' }));
    expect(previewImg.style.transform).toContain('scale3d(-1, 1, 1)');

    fireEvent.click(screen.getByRole('button', { name: '垂直翻转' }));
    expect(previewImg.style.transform).toContain('scale3d(-1, -1, 1)');

    // ESC 关闭
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onVisibleChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('supports controlled preview visible, custom mask, backdrop close and custom container', () => {
    const customContainer = document.createElement('div');
    document.body.appendChild(customContainer);
    const onVisibleChange = vi.fn();

    const { rerender } = render(
      <Image
        src="https://example.com/a.png"
        preview={{
          visible: true,
          mask: '查看原图',
          getContainer: () => customContainer,
          onVisibleChange,
        }}
      />,
    );

    expect(screen.getByText('查看原图')).toBeDefined();
    expect(customContainer.querySelector('[role="dialog"]')).not.toBeNull();

    // 点击遮罩触发关闭
    const mask = customContainer.querySelector(
      '.aura-image-preview-mask',
    ) as HTMLElement;
    fireEvent.click(mask);
    expect(onVisibleChange).toHaveBeenCalledWith(false);

    // 点击关闭按钮
    fireEvent.click(screen.getByRole('button', { name: '关闭预览' }));
    expect(onVisibleChange).toHaveBeenCalledTimes(2);

    rerender(
      <Image
        src="https://example.com/a.png"
        preview={{
          visible: false,
          getContainer: () => customContainer,
          onVisibleChange,
        }}
      />,
    );
    expect(customContainer.querySelector('[role="dialog"]')).toBeNull();
    customContainer.remove();
  });

  // ── 边界 ──────────────────────────────────────────
  it('shows placeholder while loading and switches to fallback on error', () => {
    const onError = vi.fn();
    const { container, queryByText } = render(
      <Image
        src="https://example.com/broken.png"
        fallback="https://example.com/fallback.png"
        placeholder={<span>加载中占位</span>}
        onError={onError}
      />,
    );

    expect(queryByText('加载中占位')).not.toBeNull();

    const img = container.querySelector('img') as HTMLImageElement;
    fireEvent.error(img);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(img.getAttribute('src')).toBe('https://example.com/fallback.png');
    expect(queryByText('加载中占位')).toBeNull();

    // 若兜底图也加载失败则进入错误占位
    fireEvent.error(img);
    expect(container.querySelector('.aura-image-fallback')).not.toBeNull();
  });

  it('disables preview when preview={false} or src is missing', () => {
    const { rerender, container } = render(
      <Image src="https://example.com/a.png" preview={false} />,
    );
    expect(container.querySelector('.aura-image-mask')).toBeNull();

    rerender(<Image alt="空图" />);
    expect(container.querySelector('.aura-image-fallback')).not.toBeNull();
    expect(container.querySelector('.aura-image-mask')).toBeNull();
  });

  // ── 异常 / PreviewGroup ───────────────────────────
  describe('Image.PreviewGroup', () => {
    it('collects child Images, opens clicked index and navigates with buttons and arrow keys', () => {
      const onChange = vi.fn();
      render(
        <Image.PreviewGroup onChange={onChange}>
          <Image src="https://example.com/1.png" alt="图1" />
          <Image src="https://example.com/2.png" alt="图2" />
          <Image src="https://example.com/3.png" alt="图3" />
        </Image.PreviewGroup>,
      );

      // 点击第 2 张图片
      fireEvent.click(screen.getByRole('button', { name: '预览 图2' }));
      expect(screen.getByText('2 / 3')).toBeDefined();
      expect(onChange).toHaveBeenCalledWith(1, 0);

      // 按钮切到下一张
      fireEvent.click(screen.getByRole('button', { name: '下一张' }));
      expect(screen.getByText('3 / 3')).toBeDefined();
      expect(
        (screen.getByRole('button', { name: '下一张' }) as HTMLButtonElement)
          .disabled,
      ).toBe(true);

      // 键盘左方向键切回上一张
      fireEvent.keyDown(document, { key: 'ArrowLeft' });
      expect(screen.getByText('2 / 3')).toBeDefined();

      // 键盘右方向键切到下一张
      fireEvent.keyDown(document, { key: 'ArrowRight' });
      expect(screen.getByText('3 / 3')).toBeDefined();

      // 按钮切到上一张
      fireEvent.click(screen.getByRole('button', { name: '上一张' }));
      expect(screen.getByText('2 / 3')).toBeDefined();

      // 点击主体空白区域关闭
      const body = document.querySelector(
        '.aura-image-preview-body',
      ) as HTMLElement;
      fireEvent.click(body);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('supports items prop and controlled current index', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <ImagePreviewGroup
          items={['https://example.com/x.png', 'https://example.com/y.png']}
          current={0}
          onChange={onChange}
          preview={{ visible: true }}
        />,
      );

      expect(screen.getByText('1 / 2')).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: '下一张' }));
      expect(onChange).toHaveBeenCalledWith(1, 0);
      // 受控模式外部未改 current，计数保持 1 / 2
      expect(screen.getByText('1 / 2')).toBeDefined();

      rerender(
        <ImagePreviewGroup
          items={['https://example.com/x.png', 'https://example.com/y.png']}
          current={1}
          onChange={onChange}
          preview={{ visible: true }}
        />,
      );
      expect(screen.getByText('2 / 2')).toBeDefined();
    });

    it('handles preview={false} and empty items gracefully without throwing', () => {
      expect(() =>
        render(
          <ImagePreviewGroup items={[]} preview={false}>
            <Image src="https://example.com/1.png" alt="禁用组图" />
          </ImagePreviewGroup>,
        ),
      ).not.toThrow();
      expect(
        screen.queryByRole('button', { name: '预览 禁用组图' }),
      ).toBeNull();
    });
  });
});
