import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React, { useState } from 'react';
import { LocaleProvider, enUS } from '../locale';
import { Drawer } from './index';

describe('Drawer', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should not render when initially closed', () => {
    const { queryByRole } = render(
      <Drawer open={false} title="侧边抽屉">
        内容
      </Drawer>,
    );
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should render with dialog semantics, default right placement, extra, footer and locale close label', () => {
    const onClose = vi.fn();
    const { getByRole, getByText } = render(
      <Drawer
        open
        title="详情抽屉"
        extra={<button type="button">保存</button>}
        footer={<div>底部操作</div>}
        onClose={onClose}
      >
        主体内容
      </Drawer>,
    );

    const dialog = getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.classList.contains('aura-drawer-right')).toBe(true);
    expect(dialog.style.width).toBe('378px');
    expect(getByText('详情抽屉')).toBeDefined();
    expect(getByText('保存')).toBeDefined();
    expect(getByText('主体内容')).toBeDefined();
    expect(getByText('底部操作')).toBeDefined();

    fireEvent.click(getByRole('button', { name: '关闭抽屉' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should consume LocaleProvider for drawer closeAriaLabel', () => {
    const { getByRole } = render(
      <LocaleProvider locale={enUS}>
        <Drawer open title="English Drawer">
          Content
        </Drawer>
      </LocaleProvider>,
    );
    expect(getByRole('button', { name: 'Close drawer' })).toBeDefined();
  });

  it('should close on mask click and Escape key', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Drawer open title="交互抽屉" onClose={onClose} getContainer={false}>
        内容
      </Drawer>,
    );

    fireEvent.click(container.querySelector('.aura-drawer-mask')!);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support top/bottom/left placements, custom size, closable=false, maskClosable=false and keyboard=false', () => {
    const onClose = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    const { container, rerender, queryByRole } = render(
      <Drawer
        ref={ref}
        open
        placement="top"
        size={240}
        closable={false}
        maskClosable={false}
        keyboard={false}
        className="custom-drawer"
        onClose={onClose}
        getContainer={false}
      >
        顶部抽屉
      </Drawer>,
    );

    expect(ref.current?.classList.contains('aura-drawer-top')).toBe(true);
    expect(ref.current?.classList.contains('custom-drawer')).toBe(true);
    expect(ref.current?.style.height).toBe('240px');
    expect(ref.current?.getAttribute('aria-label')).toBe('抽屉');
    expect(queryByRole('button', { name: '关闭抽屉' })).toBeNull();

    fireEvent.click(container.querySelector('.aura-drawer-mask')!);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    rerender(
      <Drawer open placement="left" size="50%" getContainer={false}>
        左侧抽屉
      </Drawer>,
    );
    const dialog = container.querySelector('.aura-drawer') as HTMLDivElement;
    expect(dialog.classList.contains('aura-drawer-left')).toBe(true);
    expect(dialog.style.width).toBe('50%');
  });

  it('should preserve or destroy children based on destroyOnClose', () => {
    function Counter() {
      const [n, setN] = useState(0);
      return (
        <button type="button" onClick={() => setN((v) => v + 1)}>
          数量:{n}
        </button>
      );
    }

    const { getByText, rerender, queryByText } = render(
      <Drawer open title="保活抽屉" getContainer={false}>
        <Counter />
      </Drawer>,
    );
    fireEvent.click(getByText('数量:0'));
    expect(getByText('数量:1')).toBeDefined();

    rerender(
      <Drawer open={false} title="保活抽屉" getContainer={false}>
        <Counter />
      </Drawer>,
    );
    expect(queryByText('数量:1')).not.toBeNull();

    rerender(
      <Drawer open={false} title="保活抽屉" destroyOnClose getContainer={false}>
        <Counter />
      </Drawer>,
    );
    expect(queryByText('数量:1')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should handle omitted callbacks and custom mount node safely', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => {
      const { unmount } = render(
        <Drawer open placement="bottom" getContainer={el}>
          底部内容
        </Drawer>,
      );
      expect(el.textContent).toContain('底部内容');
      fireEvent.keyDown(document, { key: 'Escape' });
      unmount();
    }).not.toThrow();
    document.body.removeChild(el);
  });

  // ── zIndex / mask=false / 嵌套 DrawerPushContext 推开 ────
  it('should support zIndex, mask=false and nested drawer push transform', () => {
    const { container, rerender } = render(
      <Drawer
        open
        title="父抽屉"
        zIndex={1200}
        mask={false}
        push={{ distance: 120 }}
        getContainer={false}
      >
        <Drawer open title="子抽屉" zIndex={1210} getContainer={false}>
          子内容
        </Drawer>
      </Drawer>,
    );

    const roots = container.querySelectorAll('.aura-drawer-root');
    expect((roots[0] as HTMLElement).style.zIndex).toBe('1200');
    expect(roots[0].classList.contains('aura-drawer-root-no-mask')).toBe(true);
    // 父抽屉无 mask，子抽屉有 mask
    expect(container.querySelectorAll('.aura-drawer-mask').length).toBe(1);

    const panels = container.querySelectorAll('.aura-drawer');
    expect((panels[0] as HTMLElement).style.transform).toBe(
      'translateX(-120px)',
    );

    // 子抽屉关闭后父抽屉恢复原位
    rerender(
      <Drawer
        open
        title="父抽屉"
        zIndex={1200}
        mask={false}
        push={{ distance: 120 }}
        getContainer={false}
      >
        <Drawer open={false} title="子抽屉" zIndex={1210} getContainer={false}>
          子内容
        </Drawer>
      </Drawer>,
    );
    expect((panels[0] as HTMLElement).style.transform).toBe('');
  });
});
