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
import { Popconfirm } from './index';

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

describe('Popconfirm', () => {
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
      <Popconfirm
        title="确认删除？"
        className="custom-class"
        style={{ display: 'block' }}
      >
        <button type="button">删除</button>
      </Popconfirm>,
    );
    expect(screen.getByText('删除')).toBeDefined();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-popconfirm-wrapper')).toBe(true);
    expect(wrapper.classList.contains('custom-class')).toBe(true);
    expect(wrapper.style.display).toBe('block');
  });

  // ===== 点击弹出气泡（Portal）、按钮 type="button" =====
  it('should show popconfirm in portal on click with type="button" action buttons', () => {
    render(
      <Popconfirm title="确认操作？" description="此操作不可撤销">
        <button type="button">点击</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByText('点击'));
    const pop = document.body.querySelector('.aura-popconfirm');
    expect(pop).not.toBeNull();
    expect(pop?.classList.contains('aura-popconfirm-visible')).toBe(true);
    expect(screen.getByText('确认操作？')).toBeDefined();
    expect(screen.getByText('此操作不可撤销')).toBeDefined();

    const okBtn = screen.getByRole('button', { name: '确定' });
    const cancelBtn = screen.getByRole('button', { name: '取消' });
    expect(okBtn.getAttribute('type')).toBe('button');
    expect(cancelBtn.getAttribute('type')).toBe('button');
  });

  // ===== 确认/取消回调与自定义按钮文字 =====
  it('should call onConfirm / onCancel and support custom okText / cancelText', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <Popconfirm
        title="确认？"
        okText="Yes"
        cancelText="No"
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        <button type="button">操作</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByText('操作'));
    fireEvent.click(screen.getByText('Yes'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-popconfirm')).toBeNull();

    fireEvent.click(screen.getByText('操作'));
    fireEvent.click(screen.getByText('No'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  // ===== 异步 Promise onConfirm 自动 loading =====
  it('should show loading state for async onConfirm and close after resolve', async () => {
    vi.useRealTimers();
    let resolveFn!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveFn = resolve;
        }),
    );

    render(
      <Popconfirm title="异步提交？" onConfirm={onConfirm}>
        <button type="button">提交</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByText('提交'));
    const okBtn = screen.getByRole('button', {
      name: '确定',
    }) as HTMLButtonElement;
    fireEvent.click(okBtn);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(okBtn.disabled).toBe(true);
    expect(okBtn.getAttribute('aria-busy')).toBe('true');
    // 异步未结束前仍打开
    expect(
      document.body.querySelector('.aura-popconfirm-visible'),
    ).not.toBeNull();

    await act(async () => {
      resolveFn();
      await Promise.resolve();
    });

    expect(document.body.querySelector('.aura-popconfirm-visible')).toBeNull();
  });

  it('should reset loading and stay open when async onConfirm rejects', async () => {
    vi.useRealTimers();
    let rejectFn!: (err: Error) => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectFn = reject;
        }),
    );

    render(
      <Popconfirm title="可能失败？" onConfirm={onConfirm}>
        <button type="button">执行</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByText('执行'));
    const okBtn = screen.getByRole('button', {
      name: '确定',
    }) as HTMLButtonElement;
    fireEvent.click(okBtn);
    expect(okBtn.disabled).toBe(true);

    await act(async () => {
      rejectFn(new Error('network error'));
      await Promise.resolve();
    });

    expect(okBtn.disabled).toBe(false);
    expect(
      document.body.querySelector('.aura-popconfirm-visible'),
    ).not.toBeNull();
  });

  // ===== 受控 open / onOpenChange 与 ESC 关闭 =====
  it('should support controlled open/onOpenChange and Escape closing', () => {
    const onOpenChange = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <Popconfirm
        title="受控确认"
        open={false}
        onOpenChange={onOpenChange}
        onCancel={onCancel}
      >
        <button type="button">触发</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByText('触发'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelector('.aura-popconfirm')).toBeNull();

    rerender(
      <Popconfirm
        title="受控确认"
        open
        onOpenChange={onOpenChange}
        onCancel={onCancel}
      >
        <button type="button">触发</button>
      </Popconfirm>,
    );
    expect(document.body.querySelector('.aura-popconfirm')).not.toBeNull();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  // ===== 变体样式 & 12 方位 =====
  it('should apply variant className and support 12 placements', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      CENTER_RECT,
    );
    const placements: AnchoredPlacement[] = [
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
    placements.forEach((placement) => {
      const { unmount } = render(
        <Popconfirm title="确认？" variant="warning" placement={placement}>
          <button type="button">按钮</button>
        </Popconfirm>,
      );
      fireEvent.click(screen.getByText('按钮'));
      const pop = document.body.querySelector('.aura-popconfirm');
      expect(pop?.classList.contains(`aura-popconfirm-${placement}`)).toBe(
        true,
      );
      expect(pop?.classList.contains('aura-popconfirm-warning')).toBe(true);
      unmount();
    });
  });

  // ===== 禁用、点击外部关闭、forwardRef =====
  it('should respect disabled, close on outside click and forward ref', () => {
    const onCancel = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { rerender } = render(
      <div>
        <div data-testid="outside">外部区域</div>
        <Popconfirm title="确认？" disabled ref={ref} onCancel={onCancel}>
          <button type="button">操作</button>
        </Popconfirm>
      </div>,
    );

    expect(ref.current?.classList.contains('aura-popconfirm-wrapper')).toBe(
      true,
    );
    fireEvent.click(screen.getByText('操作'));
    expect(document.body.querySelector('.aura-popconfirm')).toBeNull();

    rerender(
      <div>
        <div data-testid="outside">外部区域</div>
        <Popconfirm title="确认？" ref={ref} onCancel={onCancel}>
          <button type="button">操作</button>
        </Popconfirm>
      </div>,
    );

    fireEvent.click(screen.getByText('操作'));
    expect(document.body.querySelector('.aura-popconfirm')).not.toBeNull();
    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(document.body.querySelector('.aura-popconfirm')).toBeNull();
  });
});
