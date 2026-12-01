import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { Popover } from './index';

describe('Popover', () => {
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

    // 打开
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

  it('should support hover and focus triggers', () => {
    const { container, queryByRole, getByRole, rerender } = render(
      <Popover trigger="hover" content="悬停内容">
        <button type="button">悬停</button>
      </Popover>,
    );

    const wrapper = container.firstChild as HTMLDivElement;
    fireEvent.mouseEnter(wrapper);
    expect(queryByRole('dialog')).not.toBeNull();
    fireEvent.mouseLeave(wrapper);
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
    // 受控模式自身不改内部状态
    expect(queryByRole('dialog')).toBeNull();

    rerender(
      <Popover open content="受控内容" onOpenChange={onOpenChange}>
        <button type="button">触发</button>
      </Popover>,
    );
    expect(queryByRole('dialog')).not.toBeNull();

    // defaultOpen 非受控默认展开
    const { queryByText } = render(
      <Popover defaultOpen content="默认展开内容">
        <button type="button">另一个</button>
      </Popover>,
    );
    expect(queryByText('默认展开内容')).not.toBeNull();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support disabled, arrow=false, placements, ref forwarding and className', () => {
    const onOpenChange = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { getByRole, queryByRole, container, rerender } = render(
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
    expect(container.querySelector('.aura-popover-arrow')).toBeNull();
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
