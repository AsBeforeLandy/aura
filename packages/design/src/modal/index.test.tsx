import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React, { useState } from 'react';
import { LocaleProvider, enUS } from '../locale';
import { Modal } from './index';

describe('Modal', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should not render when initially closed', () => {
    const { queryByRole } = render(
      <Modal open={false} title="测试弹窗">
        内容
      </Modal>,
    );
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should render dialog with accessible semantics and default locale footer', () => {
    const onOk = vi.fn();
    const onCancel = vi.fn();
    const { getByRole, getByText } = render(
      <Modal open title="确认提交" onOk={onOk} onCancel={onCancel}>
        弹窗内容
      </Modal>,
    );

    const dialog = getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)?.textContent).toBe('确认提交');
    expect(getByText('弹窗内容')).toBeDefined();

    fireEvent.click(getByText('确定'));
    expect(onOk).toHaveBeenCalledTimes(1);

    fireEvent.click(getByText('取消'));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(getByRole('button', { name: '关闭对话框' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('should consume LocaleProvider texts and support custom okText/cancelText', () => {
    const { getByRole, getByText, rerender } = render(
      <LocaleProvider locale={enUS}>
        <Modal open title="English Modal">
          Body
        </Modal>
      </LocaleProvider>,
    );
    expect(getByText('OK')).toBeDefined();
    expect(getByText('Cancel')).toBeDefined();
    expect(getByRole('button', { name: 'Close dialog' })).toBeDefined();

    rerender(
      <LocaleProvider locale={enUS}>
        <Modal open title="English Modal" okText="Submit" cancelText="Back">
          Body
        </Modal>
      </LocaleProvider>,
    );
    expect(getByText('Submit')).toBeDefined();
    expect(getByText('Back')).toBeDefined();
  });

  it('should close on mask click and Escape key when enabled', () => {
    const onCancel = vi.fn();
    const { container } = render(
      <Modal open title="快捷键" onCancel={onCancel} getContainer={false}>
        <p>正文</p>
      </Modal>,
    );

    // 点击内容区域不触发关闭
    fireEvent.click(container.querySelector('.aura-modal')!);
    expect(onCancel).not.toHaveBeenCalled();

    // 点击遮罩包裹区触发关闭
    fireEvent.click(container.querySelector('.aura-modal-wrap')!);
    expect(onCancel).toHaveBeenCalledTimes(1);

    // ESC 键关闭
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should respect maskClosable=false, keyboard=false, closable=false, footer=null, centered, width, confirmLoading', () => {
    const onCancel = vi.fn();
    const onOk = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { container, queryByRole } = render(
      <Modal
        ref={ref}
        open
        centered
        width={640}
        closable={false}
        maskClosable={false}
        keyboard={false}
        footer={null}
        confirmLoading
        className="custom-modal"
        style={{ borderRadius: 16 }}
        onCancel={onCancel}
        onOk={onOk}
        getContainer={false}
      >
        无标题无页脚
      </Modal>,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current?.classList.contains('custom-modal')).toBe(true);
    expect(ref.current?.style.width).toBe('640px');
    expect(ref.current?.getAttribute('aria-label')).toBe('对话框');
    expect(container.querySelector('.aura-modal-wrap-centered')).not.toBeNull();
    expect(container.querySelector('.aura-modal-footer')).toBeNull();
    expect(queryByRole('button', { name: '关闭对话框' })).toBeNull();

    fireEvent.click(container.querySelector('.aura-modal-wrap')!);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('should support confirmLoading and custom footer node', () => {
    const onOk = vi.fn();
    const { getByText, rerender } = render(
      <Modal
        open
        title="提交中"
        confirmLoading
        onOk={onOk}
        getContainer={false}
      >
        内容
      </Modal>,
    );
    const okBtn = getByText('确定').closest('button')!;
    expect(okBtn.disabled).toBe(true);
    fireEvent.click(okBtn);
    expect(onOk).not.toHaveBeenCalled();

    rerender(
      <Modal
        open
        title="自定义页脚"
        footer={<span>仅展示提示</span>}
        getContainer={false}
      >
        内容
      </Modal>,
    );
    expect(getByText('仅展示提示')).toBeDefined();
  });

  it('should preserve or destroy children based on destroyOnClose', () => {
    function Counter() {
      const [count, setCount] = useState(0);
      return (
        <button type="button" onClick={() => setCount((c) => c + 1)}>
          计数:{count}
        </button>
      );
    }

    const { getByText, rerender, queryByText } = render(
      <Modal open title="保活测试" destroyOnClose={false} getContainer={false}>
        <Counter />
      </Modal>,
    );
    fireEvent.click(getByText('计数:0'));
    expect(getByText('计数:1')).toBeDefined();

    // 关闭时保留 DOM 且状态不变
    rerender(
      <Modal
        open={false}
        title="保活测试"
        destroyOnClose={false}
        getContainer={false}
      >
        <Counter />
      </Modal>,
    );
    expect(queryByText('计数:1')).not.toBeNull();

    // destroyOnClose=true 时彻底卸载
    rerender(
      <Modal open={false} title="保活测试" destroyOnClose getContainer={false}>
        <Counter />
      </Modal>,
    );
    expect(queryByText('计数:1')).toBeNull();
  });

  it('should support custom getContainer element and function', () => {
    const mountNode = document.createElement('div');
    document.body.appendChild(mountNode);
    const { unmount } = render(
      <Modal open title="自定义容器" getContainer={() => mountNode}>
        挂载到自定义节点
      </Modal>,
    );
    expect(mountNode.textContent).toContain('挂载到自定义节点');
    unmount();
    document.body.removeChild(mountNode);
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not throw when optional callbacks are omitted or non-Escape keys are pressed', () => {
    expect(() => {
      const { container } = render(
        <Modal open title="无回调" getContainer={false}>
          仅展示
        </Modal>,
      );
      fireEvent.keyDown(document, { key: 'Enter' });
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(container.querySelector('.aura-modal-wrap')!);
    }).not.toThrow();
  });
});
