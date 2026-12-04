import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  fireEvent,
  screen,
  act,
  cleanup,
} from '@testing-library/react';
import React from 'react';
import type { AnchoredPlacement } from '../_utils/overlay';
import { Tooltip } from './index';

const CENTER_RECT: DOMRect = {
  top: 300,
  bottom: 332,
  left: 400,
  right: 480,
  width: 80,
  height: 32,
  x: 400,
  y: 300,
  toJSON: () => ({}),
};

describe('Tooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
  });

  // ===== 基础渲染 =====
  it('should render children, wrapper className and style', () => {
    const { container } = render(
      <Tooltip
        content="提示内容"
        className="custom-class"
        style={{ display: 'block' }}
      >
        <button type="button">悬停我</button>
      </Tooltip>,
    );
    expect(screen.getByText('悬停我')).toBeDefined();
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-tooltip-wrapper')).toBe(true);
    expect(wrapper.classList.contains('custom-class')).toBe(true);
    expect(wrapper.style.display).toBe('block');
  });

  // ===== Hover 触发与 aria-describedby =====
  it('should show tooltip via portal on mouseenter, bind aria-describedby, and hide on mouseleave', () => {
    render(
      <Tooltip content="提示内容">
        <button type="button">悬停我</button>
      </Tooltip>,
    );

    const button = screen.getByText('悬停我');
    expect(button.getAttribute('aria-describedby')).toBeNull();

    fireEvent.mouseEnter(button);
    const tooltip = document.body.querySelector('.aura-tooltip');
    expect(tooltip).not.toBeNull();
    expect(tooltip?.classList.contains('aura-tooltip-visible')).toBe(true);
    expect(button.getAttribute('aria-describedby')).toBe(tooltip?.id);

    // 快速移出再移入应清理 unmountTimerRef，不会在 200ms 后误卸载
    fireEvent.mouseLeave(button);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.mouseEnter(button);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();

    // 正常移出后经退场动画卸载
    fireEvent.mouseLeave(button);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
  });

  // ===== Click 触发：切换 + 点击外部 + ESC 关闭 =====
  it('should toggle on click trigger and close on outside click or Escape', () => {
    render(
      <div>
        <Tooltip content="点击提示" trigger="click">
          <button type="button">点击我</button>
        </Tooltip>
        <button type="button">外部</button>
      </div>,
    );

    const button = screen.getByText('点击我');

    fireEvent.click(button);
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();

    // 点击外部关闭
    fireEvent.mouseDown(screen.getByText('外部'));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();

    // 重新打开并按 ESC 关闭
    fireEvent.click(button);
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
  });

  // ===== Focus 触发 =====
  it('should show tooltip on focus and hide on blur', () => {
    render(
      <Tooltip content="聚焦提示" trigger="focus">
        <input placeholder="输入框" />
      </Tooltip>,
    );

    const input = screen.getByPlaceholderText('输入框');
    fireEvent.focus(input);
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();

    fireEvent.blur(input);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
  });

  // ===== 12 方位与 arrow 开关 =====
  it('should support all 12 placements and arrow=false', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      CENTER_RECT,
    );
    const placements: AnchoredPlacement[] = [
      'top',
      'bottom',
      'left',
      'right',
      'topLeft',
      'topRight',
      'bottomLeft',
      'bottomRight',
      'leftTop',
      'leftBottom',
      'rightTop',
      'rightBottom',
    ];
    placements.forEach((placement) => {
      const { unmount } = render(
        <Tooltip content="提示" placement={placement} open>
          <button type="button">按钮</button>
        </Tooltip>,
      );
      const tooltip = document.body.querySelector('.aura-tooltip');
      expect(tooltip?.classList.contains(`aura-tooltip-${placement}`)).toBe(
        true,
      );
      expect(tooltip?.querySelector('.aura-tooltip-arrow')).not.toBeNull();
      unmount();
    });

    const { unmount } = render(
      <Tooltip content="无箭头" open arrow={false}>
        <button type="button">按钮</button>
      </Tooltip>,
    );
    expect(document.body.querySelector('.aura-tooltip-arrow')).toBeNull();
    unmount();
  });

  // ===== Disabled / Empty / Delay / Controlled / forwardRef =====
  it('should support disabled, empty content, delay, mouseEnterDelay, mouseLeaveDelay', () => {
    const { rerender } = render(
      <Tooltip content="提示" disabled>
        <button type="button">禁用按钮</button>
      </Tooltip>,
    );
    fireEvent.mouseEnter(screen.getByText('禁用按钮'));
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();

    rerender(
      <Tooltip content={null}>
        <button type="button">空内容</button>
      </Tooltip>,
    );
    fireEvent.mouseEnter(screen.getByText('空内容'));
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();

    cleanup();

    render(
      <Tooltip
        content="延迟提示"
        delay={500}
        mouseEnterDelay={100}
        mouseLeaveDelay={300}
      >
        <button type="button">延迟按钮</button>
      </Tooltip>,
    );
    const btn = screen.getByText('延迟按钮');
    fireEvent.mouseEnter(btn);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();

    fireEvent.mouseLeave(btn);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(document.body.querySelector('.aura-tooltip')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.body.querySelector('.aura-tooltip')).toBeNull();
  });

  it('should support controlled open, onOpenChange, getPopupContainer=false and forwardRef', () => {
    const onOpenChange = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <Tooltip
        ref={ref}
        content="受控提示"
        open={false}
        onOpenChange={onOpenChange}
        getPopupContainer={false}
      >
        <button type="button">按钮</button>
      </Tooltip>,
    );

    expect(ref.current?.classList.contains('aura-tooltip-wrapper')).toBe(true);
    fireEvent.mouseEnter(container.querySelector('button')!);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(container.querySelector('.aura-tooltip')).toBeNull();

    rerender(
      <Tooltip
        ref={ref}
        content="受控提示"
        open
        onOpenChange={onOpenChange}
        getPopupContainer={false}
      >
        <button type="button">按钮</button>
      </Tooltip>,
    );
    expect(container.querySelector('.aura-tooltip')).not.toBeNull();

    rerender(
      <Tooltip
        ref={ref}
        content="受控提示"
        open={false}
        onOpenChange={onOpenChange}
        getPopupContainer={false}
      >
        <button type="button">按钮</button>
      </Tooltip>,
    );
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(container.querySelector('.aura-tooltip')).toBeNull();
  });
});
