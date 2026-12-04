import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { Popover, type PopoverPlacement } from './index';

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

describe('Popover', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
  });

  // ── 正常 ──────────────────────────────────────────
  it('should toggle on click, associate aria-controls/aria-expanded, and close on outside click or Escape', () => {
    const onOpenChange = vi.fn();
    const childClick = vi.fn();
    const { getByRole, queryByRole, getByText } = render(
      <div>
        <Popover
          title="卡片标题"
          content="卡片详情内容"
          onOpenChange={onOpenChange}
        >
          <button type="button" onClick={childClick}>
            点击触发
          </button>
        </Popover>
        <button type="button">外部区域</button>
      </div>,
    );

    const trigger = getByRole('button', { name: '点击触发' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(queryByRole('dialog')).toBeNull();

    // 打开（渲染在 Portal 中）
    fireEvent.click(trigger);
    expect(childClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const dialog = getByRole('dialog');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(getByText('卡片标题')).toBeDefined();
    expect(getByText('卡片详情内容')).toBeDefined();

    // 点击外部关闭
    fireEvent.mouseDown(getByRole('button', { name: '外部区域' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(queryByRole('dialog')).toBeNull();

    // 再次打开并按 ESC 关闭
    fireEvent.click(trigger);
    expect(queryByRole('dialog')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support hover with mouseEnterDelay/mouseLeaveDelay and focus triggers', () => {
    vi.useFakeTimers();
    const { container, queryByRole, getByRole, rerender } = render(
      <Popover
        trigger="hover"
        mouseEnterDelay={50}
        mouseLeaveDelay={100}
        content="悬停内容"
      >
        <button type="button">悬停</button>
      </Popover>,
    );

    const wrapper = container.firstChild as HTMLDivElement;
    fireEvent.mouseEnter(wrapper);
    expect(queryByRole('dialog')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(50);
    });
    const dialog = queryByRole('dialog');
    expect(dialog).not.toBeNull();

    // 移出触发器后在延迟内移入弹层，不应关闭
    fireEvent.mouseLeave(wrapper);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    fireEvent.mouseEnter(dialog!);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(queryByRole('dialog')).not.toBeNull();

    // 移出弹层超过 mouseLeaveDelay 后关闭
    fireEvent.mouseLeave(dialog!);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(queryByRole('dialog')).toBeNull();

    const childFocus = vi.fn();
    rerender(
      <Popover trigger="focus" content="聚焦内容">
        <button type="button" onFocus={childFocus}>
          聚焦
        </button>
      </Popover>,
    );
    const btn = getByRole('button', { name: '聚焦' });
    fireEvent.focus(btn);
    expect(childFocus).toHaveBeenCalledTimes(1);
    expect(queryByRole('dialog')).not.toBeNull();
    fireEvent.blur(wrapper, { relatedTarget: null });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support controlled open mode and defaultOpen', () => {
    const onOpenChange = vi.fn();
    const { getByRole, queryByRole, rerender } = render(
      <Popover open={false} content="受控内容" onOpenChange={onOpenChange}>
        <button type="button">触发</button>
      </Popover>,
    );

    fireEvent.click(getByRole('button', { name: '触发' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(queryByRole('dialog')).toBeNull();

    rerender(
      <Popover open content="受控内容" onOpenChange={onOpenChange}>
        <button type="button">触发</button>
      </Popover>,
    );
    expect(queryByRole('dialog')).not.toBeNull();

    const { queryByText } = render(
      <Popover defaultOpen content="默认展开内容">
        <button type="button">另一个</button>
      </Popover>,
    );
    expect(queryByText('默认展开内容')).not.toBeNull();
  });

  // ── 12 方位 + 国际化默认标题 + 自定义容器 ─────────────────────────────────
  it('should support all 12 placements, locale defaultTitle and getPopupContainer', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      CENTER_RECT,
    );
    const placements: PopoverPlacement[] = [
      'top',
      'topLeft',
      'topRight',
      'bottom',
      'bottomLeft',
      'bottomRight',
      'left',
      'leftTop',
      'leftBottom',
      'right',
      'rightTop',
      'rightBottom',
    ];

    placements.forEach((p) => {
      const { getByRole, unmount } = render(
        <Popover open placement={p} content="内容">
          <button type="button">方位</button>
        </Popover>,
      );
      const dialog = getByRole('dialog');
      expect(dialog.classList.contains(`aura-popover-${p}`)).toBe(true);
      expect(dialog.getAttribute('data-placement')).toBe(p);
      unmount();
    });

    // 无标题时接入 locale.popover.defaultTitle
    const { getByRole, container } = render(
      <ConfigProvider locale={enUS}>
        <Popover open content="English content" getPopupContainer={false}>
          <button type="button">Trigger</button>
        </Popover>
      </ConfigProvider>,
    );
    const dialog = getByRole('dialog');
    expect(dialog.getAttribute('aria-label')).toBe('Popover');
    expect(container.querySelector('.aura-popover')).not.toBeNull();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support disabled, arrow=false, ref forwarding and className', () => {
    const onOpenChange = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { getByRole, queryByRole, rerender } = render(
      <Popover
        ref={ref}
        disabled
        content="禁用内容"
        onOpenChange={onOpenChange}
        className="custom-pop"
      >
        <button type="button">禁用按钮</button>
      </Popover>,
    );

    fireEvent.click(getByRole('button', { name: '禁用按钮' }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(queryByRole('dialog')).toBeNull();
    expect(ref.current?.classList.contains('custom-pop')).toBe(true);

    rerender(
      <Popover
        ref={ref}
        open
        placement="bottom"
        arrow={false}
        content="无箭头内容"
      >
        <button type="button">按钮</button>
      </Popover>,
    );
    const dialog = getByRole('dialog');
    expect(dialog.classList.contains('aura-popover-bottom')).toBe(true);
    expect(document.body.querySelector('.aura-popover-arrow')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not render empty dialog when both title and content are absent', () => {
    const { queryByRole } = render(
      <Popover open>
        <button type="button">空内容</button>
      </Popover>,
    );
    expect(queryByRole('dialog')).toBeNull();
  });
});
