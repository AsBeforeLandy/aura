import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { FloatButton, FloatButtonGroup, BackTop } from './index';
import {
  easeInOutCubic,
  getScrollTop,
  getTooltipPlacementByGroup,
  prefersReducedMotion,
  setScrollTop,
} from './utils';
import { ConfigProvider, enUS } from '../index';

describe('float-button utils', () => {
  it('should read and write scroll top on element and window', () => {
    const div = document.createElement('div');
    div.scrollTop = 320;
    expect(getScrollTop(div)).toBe(320);
    setScrollTop(div, 100);
    expect(div.scrollTop).toBe(100);
    setScrollTop(div, -50);
    expect(div.scrollTop).toBe(0);
    expect(getScrollTop(null)).toBe(0);

    const scrollToSpy = vi
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});
    setScrollTop(window, 0);
    expect(scrollToSpy).toHaveBeenCalled();
    expect(getScrollTop(window)).toBeGreaterThanOrEqual(0);
    scrollToSpy.mockRestore();
  });

  it('should compute easing and tooltip placement accurately', () => {
    expect(easeInOutCubic(0, 400, -400, 400)).toBe(400);
    expect(easeInOutCubic(200, 400, -400, 400)).toBe(200);
    expect(easeInOutCubic(400, 400, -400, 400)).toBe(0);
    expect(easeInOutCubic(10, 400, -400, 0)).toBe(0);

    expect(getTooltipPlacementByGroup('top')).toBe('left');
    expect(getTooltipPlacementByGroup('left')).toBe('top');
    expect(getTooltipPlacementByGroup('right')).toBe('top');
    expect(typeof prefersReducedMotion()).toBe('boolean');
  });
});

describe('FloatButton', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render button with description, type, shape, tooltip and badge', () => {
    const handleClick = vi.fn();
    const { getByRole, getByText } = render(
      <FloatButton
        type="primary"
        shape="square"
        description="帮助"
        tooltip="查看帮助文档"
        badge={{ count: 5 }}
        onClick={handleClick}
        className="custom-fb"
      />,
    );

    const btn = getByRole('button');
    expect(btn.classList.contains('aura-float-btn-primary')).toBe(true);
    expect(btn.classList.contains('aura-float-btn-square')).toBe(true);
    expect(btn.classList.contains('custom-fb')).toBe(true);
    expect(getByText('帮助')).toBeDefined();
    expect(getByText('5')).toBeDefined();

    fireEvent.click(btn);
    expect(handleClick).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(btn);
    expect(getByText('查看帮助文档')).toBeDefined();
  });

  it('should render anchor element when href is provided', () => {
    const { getByRole } = render(
      <FloatButton
        href="https://example.com"
        target="_blank"
        tooltip="外链文档"
      />,
    );
    const link = getByRole('link', { name: '外链文档' }) as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('should support FloatButton.Group click & hover trigger and shape inheritance', () => {
    vi.useFakeTimers();
    const handleOpenChange = vi.fn();
    const { getByRole, queryByText, getByText, rerender } = render(
      <FloatButton.Group
        trigger="click"
        shape="square"
        placement="top"
        onOpenChange={handleOpenChange}
      >
        <FloatButton description="客服" />
        <FloatButton description="反馈" />
      </FloatButton.Group>,
    );

    expect(queryByText('客服')).toBeNull();
    const triggerBtn = getByRole('button', { name: '展开悬浮按钮组' });
    fireEvent.click(triggerBtn);
    expect(handleOpenChange).toHaveBeenCalledWith(true);
    expect(getByText('客服')).toBeDefined();

    // 子按钮自动继承 square 形状
    const childBtn = getByText('客服').closest('button') as HTMLButtonElement;
    expect(childBtn.classList.contains('aura-float-btn-square')).toBe(true);

    // 再次点击折叠
    fireEvent.click(getByRole('button', { name: '收起悬浮按钮组' }));
    expect(queryByText('客服')).toBeNull();

    // 切换 hover 模式
    rerender(
      <ConfigProvider locale={enUS}>
        <FloatButtonGroup trigger="hover" placement="left">
          <FloatButton description="Docs" />
        </FloatButtonGroup>
      </ConfigProvider>,
    );

    const groupEl = getByRole('group');
    fireEvent.mouseEnter(groupEl);
    expect(getByText('Docs')).toBeDefined();
    fireEvent.mouseLeave(groupEl);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(queryByText('Docs')).toBeNull();
    vi.useRealTimers();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should show BackTop only when scrollTop reaches visibilityHeight and scroll back smoothly', () => {
    const scrollBox = document.createElement('div');
    scrollBox.scrollTop = 100;
    const handleClick = vi.fn();

    const rafCallbacks: FrameRequestCallback[] = [];
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
    const cancelSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const { queryByRole, getByRole, unmount } = render(
      <FloatButton.BackTop
        visibilityHeight={200}
        target={() => scrollBox}
        duration={300}
        onClick={handleClick}
      />,
    );

    expect(queryByRole('button', { name: '返回顶部' })).toBeNull();

    scrollBox.scrollTop = 450;
    fireEvent.scroll(scrollBox);
    act(() => {
      while (rafCallbacks.length > 0) {
        rafCallbacks.shift()?.(performance.now());
      }
    });

    const backTopBtn = getByRole('button', { name: '返回顶部' });
    fireEvent.click(backTopBtn);
    expect(handleClick).toHaveBeenCalledTimes(1);

    // 推进平滑滚动帧直至到顶
    act(() => {
      const now = performance.now();
      let step = 0;
      while (rafCallbacks.length > 0 && step < 10) {
        step += 1;
        rafCallbacks.shift()?.(now + step * 160);
      }
    });
    expect(scrollBox.scrollTop).toBe(0);

    unmount();
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
  });

  it('should jump immediately when duration is 0 or reduced motion is preferred', () => {
    const scrollBox = document.createElement('div');
    scrollBox.scrollTop = 500;
    const { getByRole } = render(
      <BackTop visibilityHeight={100} target={() => scrollBox} duration={0} />,
    );
    fireEvent.click(getByRole('button', { name: '返回顶部' }));
    expect(scrollBox.scrollTop).toBe(0);
  });

  // ── 异常 ──────────────────────────────────────────
  it('should render static group without trigger and handle empty children safely', () => {
    const { container } = render(
      <FloatButton.Group shape="circle" placement="right">
        {null}
      </FloatButton.Group>,
    );
    expect(
      container.querySelector('.aura-float-btn-group-right'),
    ).not.toBeNull();
  });

  it('should support controlled Group, custom closeIcon, badge inside group, reduced motion and default window BackTop', () => {
    const onOpenChange = vi.fn();
    const { getByRole, getByText, queryByText } = render(
      <FloatButton.Group
        trigger="click"
        open
        closeIcon={<span>X</span>}
        tooltip="展开菜单"
        onOpenChange={onOpenChange}
      >
        <FloatButton description="消息" badge={{ dot: true }} />
      </FloatButton.Group>,
    );
    expect(getByText('X')).toBeDefined();
    expect(getByText('消息')).toBeDefined();
    fireEvent.click(getByRole('button', { name: '收起悬浮按钮组' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(queryByText('消息')).not.toBeNull();

    // 默认 window target + reduced motion 路径 + 卸载清理
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    const scrollToSpy = vi
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});

    const box = document.createElement('div');
    box.scrollTop = 300;
    const { getByRole: getByRole2, unmount } = render(
      <BackTop visibilityHeight={0} target={() => box} duration={300} />,
    );
    fireEvent.click(getByRole2('button', { name: '返回顶部' }));
    expect(box.scrollTop).toBe(0);
    unmount();

    // 默认不传 target（使用 window）并测试 rAF 未消费时卸载取消
    const { unmount: unmountWin } = render(<BackTop visibilityHeight={0} />);
    fireEvent.scroll(window);
    fireEvent.scroll(window);
    unmountWin();

    // 测试平滑滚动动画中途二次点击取消上一帧 rAF，以及卸载时取消进行中的动画 rAF
    matchMediaSpy.mockReturnValue({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 77);
    const cancelSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const box2 = document.createElement('div');
    box2.scrollTop = 500;
    const { getByRole: getByRole3, unmount: unmountAnim } = render(
      <BackTop visibilityHeight={0} target={() => box2} duration={400} />,
    );
    const btn3 = getByRole3('button', { name: '返回顶部' });
    fireEvent.click(btn3);
    fireEvent.click(btn3);
    expect(cancelSpy).toHaveBeenCalledWith(77);
    unmountAnim();
    expect(cancelSpy).toHaveBeenCalledTimes(2);

    // 验证无 matchMedia 环境时 prefersReducedMotion 安全返回 false
    const origMatchMedia = window.matchMedia;
    (
      window as unknown as { matchMedia?: typeof window.matchMedia }
    ).matchMedia = undefined;
    expect(prefersReducedMotion()).toBe(false);
    window.matchMedia = origMatchMedia;

    rafSpy.mockRestore();
    cancelSpy.mockRestore();
    matchMediaSpy.mockRestore();
    scrollToSpy.mockRestore();
  });
});
