import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { Dropdown, type DropdownMenuItem } from './index';

const menuItems: DropdownMenuItem[] = [
  { key: 'edit', label: '编辑', icon: <span data-testid="edit-icon">✎</span> },
  { key: 'copy', label: '复制' },
  { key: 'div-1', type: 'divider' },
  {
    key: 'more',
    label: '更多操作',
    children: [
      { key: 'export-csv', label: '导出 CSV' },
      { key: 'export-pdf', label: '导出 PDF' },
    ],
  },
  { key: 'delete', label: '删除', danger: true },
  { key: 'disabled', label: '禁用项', disabled: true },
];

describe('Dropdown', () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  // 基础渲染
  it('should render children and hide menu initially', () => {
    const { getByText, queryByText } = render(
      <Dropdown menu={menuItems}>
        <button type="button">更多</button>
      </Dropdown>,
    );
    expect(getByText('更多')).toBeDefined();
    expect(queryByText('编辑')).toBeNull();
  });

  // 点击触发通过 Portal 弹出菜单，支持 icon / divider / danger / disabled
  it('should show menu via portal on click trigger and render icon, divider, danger, disabled', () => {
    const { getByText, getByTestId } = render(
      <Dropdown menu={menuItems} trigger="click">
        <button type="button">更多</button>
      </Dropdown>,
    );
    fireEvent.click(getByText('更多'));
    const menu = document.body.querySelector('.aura-dropdown-menu');
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute('role')).toBe('menu');
    expect(menu?.getAttribute('aria-label')).toBe('下拉菜单');
    expect(getByTestId('edit-icon')).toBeDefined();
    expect(document.body.querySelector('[role="separator"]')).not.toBeNull();

    const deleteItem = getByText('删除').closest('.aura-dropdown-menu-item');
    expect(
      deleteItem?.classList.contains('aura-dropdown-menu-item-danger'),
    ).toBe(true);

    const disabledItem = getByText('禁用项').closest(
      '.aura-dropdown-menu-item',
    );
    expect(
      disabledItem?.classList.contains('aura-dropdown-menu-item-disabled'),
    ).toBe(true);
    expect(disabledItem?.getAttribute('aria-disabled')).toBe('true');
  });

  // P0 回归：同时传入 ref 时，点击外部必须仍能正常关闭
  it('should close on outside click even when external ref is forwarded', () => {
    vi.useFakeTimers();
    const ref = React.createRef<HTMLDivElement>();
    const onOpenChange = vi.fn();
    const { getByText } = render(
      <div>
        <Dropdown
          ref={ref}
          menu={menuItems}
          trigger="click"
          onOpenChange={onOpenChange}
        >
          <button type="button">触发</button>
        </Dropdown>
        <button type="button">外部区域</button>
      </div>,
    );

    expect(ref.current?.classList.contains('aura-dropdown')).toBe(true);
    fireEvent.click(getByText('触发'));
    expect(document.body.querySelector('.aura-dropdown-menu')).not.toBeNull();

    fireEvent.mouseDown(getByText('外部区域'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();
  });

  // 菜单项点击与多级子菜单点击
  it('should handle item click, disabled item and nested submenu click', () => {
    const onMenuClick = vi.fn();
    const { getByText } = render(
      <Dropdown menu={menuItems} trigger="click" onMenuClick={onMenuClick}>
        <button type="button">更多</button>
      </Dropdown>,
    );
    fireEvent.click(getByText('更多'));
    fireEvent.click(getByText('禁用项'));
    expect(onMenuClick).not.toHaveBeenCalled();

    // 悬停展开子菜单并点击子项
    const subTrigger = getByText('更多操作').closest(
      '.aura-dropdown-menu-item',
    )!;
    fireEvent.mouseEnter(subTrigger);
    expect(getByText('导出 CSV')).toBeDefined();
    fireEvent.click(getByText('导出 CSV'));
    expect(onMenuClick).toHaveBeenCalledWith('export-csv');
  });

  // 受控 open / onOpenChange
  it('should support controlled open and onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { getByText, rerender } = render(
      <Dropdown
        menu={menuItems}
        trigger="click"
        open={false}
        onOpenChange={onOpenChange}
      >
        <button type="button">受控</button>
      </Dropdown>,
    );
    fireEvent.click(getByText('受控'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();

    rerender(
      <Dropdown
        menu={menuItems}
        trigger="click"
        open
        onOpenChange={onOpenChange}
      >
        <button type="button">受控</button>
      </Dropdown>,
    );
    expect(document.body.querySelector('.aura-dropdown-menu')).not.toBeNull();
  });

  // 右键触发 contextMenu
  it('should open at cursor position on contextMenu trigger', () => {
    const { getByText } = render(
      <Dropdown menu={menuItems} trigger="contextMenu">
        <div>右键区域</div>
      </Dropdown>,
    );
    fireEvent.contextMenu(getByText('右键区域'), { clientX: 120, clientY: 80 });
    const menu = document.body.querySelector(
      '.aura-dropdown-menu',
    ) as HTMLElement | null;
    expect(menu).not.toBeNull();
    expect(menu?.style.left).toBe('120px');
    expect(menu?.style.top).toBe('80px');
  });

  // 键盘导航 ArrowDown / ArrowUp / Enter / Escape
  it('should support keyboard navigation with ArrowDown, ArrowUp, Enter and Escape', () => {
    vi.useFakeTimers();
    const onMenuClick = vi.fn();
    const { getByText } = render(
      <Dropdown menu={menuItems} trigger="click" onMenuClick={onMenuClick}>
        <button type="button">键盘触发</button>
      </Dropdown>,
    );
    const btn = getByText('键盘触发');
    fireEvent.keyDown(btn, { key: 'ArrowDown' });
    expect(document.body.querySelector('.aura-dropdown-menu')).not.toBeNull();

    // 再按一次移到第二项 "复制"
    fireEvent.keyDown(btn, { key: 'ArrowDown' });
    fireEvent.keyDown(btn, { key: 'Enter' });
    expect(onMenuClick).toHaveBeenCalledWith('copy');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();

    // 重新打开并按 Escape 关闭
    fireEvent.keyDown(btn, { key: 'ArrowUp' });
    expect(document.body.querySelector('.aura-dropdown-menu')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();
  });

  // hover 触发：移入弹层取消关闭 timer，卸载时清理 timer
  it('should cancel hover close timer when entering popup and clean up on unmount', () => {
    vi.useFakeTimers();
    const { getByText, unmount } = render(
      <Dropdown menu={menuItems} trigger="hover">
        <button type="button">悬停</button>
      </Dropdown>,
    );
    const btn = getByText('悬停');
    fireEvent.mouseEnter(btn);
    const menu = document.body.querySelector('.aura-dropdown-menu')!;
    expect(menu).not.toBeNull();

    // 移出触发器但在延迟内移入菜单，保持打开
    fireEvent.mouseLeave(btn);
    act(() => {
      vi.advanceTimersByTime(60);
    });
    fireEvent.mouseEnter(menu);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.body.querySelector('.aura-dropdown-menu')).not.toBeNull();

    // 移出菜单后卸载，不应报错
    fireEvent.mouseLeave(menu);
    unmount();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();
  });

  // disabled、className、style、getPopupContainer、locale、displayName
  it('should support disabled, custom style, getPopupContainer=false and i18n locale', () => {
    const { getByText, container } = render(
      <Dropdown menu={menuItems} trigger="click" disabled>
        <button type="button">禁用下拉</button>
      </Dropdown>,
    );
    fireEvent.click(getByText('禁用下拉'));
    expect(document.body.querySelector('.aura-dropdown-menu')).toBeNull();
    expect(Dropdown.displayName).toBe('Dropdown');

    const { getByText: getText2, container: c2 } = render(
      <ConfigProvider locale={enUS}>
        <Dropdown
          menu={menuItems}
          trigger="click"
          arrow
          getPopupContainer={false}
          className="custom-class"
          style={{ width: 200 }}
        >
          <button type="button">Inline Menu</button>
        </Dropdown>
      </ConfigProvider>,
    );
    const wrapper = c2.querySelector('.aura-dropdown') as HTMLElement;
    expect(wrapper.classList.contains('custom-class')).toBe(true);
    expect(wrapper.style.width).toBe('200px');

    fireEvent.click(getText2('Inline Menu'));
    const menu = c2.querySelector('[role="menu"]');
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute('aria-label')).toBe('Dropdown menu');
    expect(c2.querySelector('.aura-dropdown-arrow')).not.toBeNull();
    expect(container).toBeDefined();
  });
});
