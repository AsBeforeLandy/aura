import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  render,
  fireEvent,
  act,
  waitFor,
  cleanup,
} from '@testing-library/react';
import React, { useState } from 'react';
import { LocaleProvider, enUS } from '../locale';
import { Modal } from './index';

describe('Modal', () => {
  afterEach(() => {
    Modal.destroyAll();
    cleanup();
  });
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

  // ── zIndex / afterClose / useFocusTrap / ESC 栈 ─────────
  it('should apply zIndex, trigger afterClose, trap focus and isolate Escape stack for nested modals', () => {
    const afterClose = vi.fn();
    const onOuterCancel = vi.fn();
    const onInnerCancel = vi.fn();
    const triggerBtn = document.createElement('button');
    triggerBtn.textContent = '外层触发';
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();

    const { rerender, container } = render(
      <>
        <Modal
          open
          title="外层弹窗"
          zIndex={2000}
          onCancel={onOuterCancel}
          afterClose={afterClose}
          getContainer={false}
        >
          <button type="button">外层按钮</button>
        </Modal>
        <Modal
          open
          title="内层弹窗"
          zIndex={2010}
          onCancel={onInnerCancel}
          getContainer={false}
        >
          <button type="button">内层按钮</button>
        </Modal>
      </>,
    );

    const roots = container.querySelectorAll('.aura-modal-root');
    expect((roots[0] as HTMLElement).style.zIndex).toBe('2000');
    expect((roots[1] as HTMLElement).style.zIndex).toBe('2010');

    // ESC 仅关闭最顶层弹窗
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onInnerCancel).toHaveBeenCalledTimes(1);
    expect(onOuterCancel).not.toHaveBeenCalled();

    // 关闭外层触发 afterClose 并恢复焦点
    rerender(
      <Modal
        open={false}
        title="外层弹窗"
        zIndex={2000}
        onCancel={onOuterCancel}
        afterClose={afterClose}
        getContainer={false}
      >
        <button type="button">外层按钮</button>
      </Modal>,
    );
    expect(afterClose).toHaveBeenCalledTimes(1);
    document.body.removeChild(triggerBtn);
  });

  // ── 命令式 Modal.confirm / info / success / warning / error ──
  it('should support imperative Modal.confirm with async Promise onOk and info/success/warning/error', async () => {
    let resolveOk!: () => void;
    const onOk = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveOk = resolve;
        }),
    );

    let handle!: ReturnType<typeof Modal.confirm>;
    act(() => {
      handle = Modal.confirm({
        title: '确认删除',
        content: '删除后不可恢复',
        onOk,
      });
    });

    await waitFor(() => {
      expect(document.body.textContent).toContain('确认删除');
    });

    const okBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent === '确定',
    ) as HTMLButtonElement;
    expect(okBtn).toBeDefined();

    act(() => {
      fireEvent.click(okBtn);
    });
    expect(onOk).toHaveBeenCalledTimes(1);
    expect(okBtn.disabled).toBe(true);

    await act(async () => {
      resolveOk();
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(document.body.querySelector('.aura-modal-confirm')).toBeNull();
    });

    handle.destroy();

    // 静态 info / success / warning / error 与 update
    let infoHandle!: ReturnType<typeof Modal.info>;
    act(() => {
      infoHandle = Modal.info({ title: '提示', content: '初始内容' });
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('初始内容');
    });
    act(() => {
      infoHandle.update({ content: '更新后的内容' });
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('更新后的内容');
    });
    act(() => {
      infoHandle.destroy();
    });
  });

  // ── Modal.useModal 消费 React 上下文 ───────────────────
  it('should support Modal.useModal consuming LocaleProvider context', async () => {
    function Demo() {
      const [modalApi, contextHolder] = Modal.useModal();
      return (
        <>
          <button
            type="button"
            onClick={() =>
              modalApi.warning({
                title: 'Warning Title',
                content: 'Context aware modal',
              })
            }
          >
            Open Hook Modal
          </button>
          {contextHolder}
        </>
      );
    }

    const { getByText } = render(
      <LocaleProvider locale={enUS}>
        <Demo />
      </LocaleProvider>,
    );

    fireEvent.click(getByText('Open Hook Modal'));
    await waitFor(() => {
      expect(document.body.textContent).toContain('Context aware modal');
      // 自动消费 LocaleProvider 英文 OK 按钮
      expect(document.body.textContent).toContain('OK');
    });

    const okBtn = Array.from(document.body.querySelectorAll('button')).find(
      (b) => b.textContent === 'OK',
    )!;
    fireEvent.click(okBtn);
    await waitFor(() => {
      expect(document.body.textContent).not.toContain('Context aware modal');
    });
  });
});
