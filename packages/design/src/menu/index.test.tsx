import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { Menu } from './index';

const MenuDemo = Menu as unknown as React.FC<any> & {
  Item: typeof Menu.Item;
  SubMenu: typeof Menu.SubMenu;
  Group: typeof Menu.Group;
  Divider: typeof Menu.Divider;
};

describe('Menu', () => {
  // ===== 基础渲染 =====
  it('应该正确渲染 Menu 和 MenuItem', () => {
    const { getByText } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        <MenuDemo.Item itemKey="b">项目 B</MenuDemo.Item>
      </MenuDemo>,
    );
    expect(getByText('项目 A')).toBeDefined();
    expect(getByText('项目 B')).toBeDefined();
  });

  it('应该应用自定义 className 和 style', () => {
    const { container } = render(
      <MenuDemo className="custom-menu" style={{ width: 300 }}>
        <MenuDemo.Item itemKey="a">A</MenuDemo.Item>
      </MenuDemo>,
    );
    const menu = container.firstChild as HTMLElement;
    expect(menu.classList.contains('custom-menu')).toBe(true);
    expect((menu as HTMLElement).style.width).toBe('300px');
  });

  it('应该渲染为 vertical 模式（默认）', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a">A</MenuDemo.Item>
      </MenuDemo>,
    );
    const menu = container.firstChild as HTMLElement;
    expect(menu.classList.contains('aura-menu-vertical')).toBe(true);
  });

  it('应该渲染为 horizontal 模式', () => {
    const { container } = render(
      <MenuDemo mode="horizontal">
        <MenuDemo.Item itemKey="a">A</MenuDemo.Item>
      </MenuDemo>,
    );
    const menu = container.firstChild as HTMLElement;
    expect(menu.classList.contains('aura-menu-horizontal')).toBe(true);
  });

  // ===== 选中行为 =====
  it('默认选中 defaultSelectedKey', () => {
    const { container } = render(
      <MenuDemo defaultSelectedKey="a">
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        <MenuDemo.Item itemKey="b">项目 B</MenuDemo.Item>
      </MenuDemo>,
    );
    const items = container.querySelectorAll('.aura-menu-item');
    expect(items[0].classList.contains('aura-menu-item-selected')).toBe(true);
    expect(items[1].classList.contains('aura-menu-item-selected')).toBe(false);
  });

  it('点击应该触发 onSelect 回调', () => {
    const onSelect = vi.fn();
    render(
      <MenuDemo onSelect={onSelect}>
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
      </MenuDemo>,
    );
    fireEvent.click(screen.getByText('项目 A'));
    expect(onSelect).toHaveBeenCalledWith('a');
  });

  it('点击应该切换选中状态', () => {
    const { container, getByText } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        <MenuDemo.Item itemKey="b">项目 B</MenuDemo.Item>
      </MenuDemo>,
    );
    fireEvent.click(getByText('项目 B'));
    const items = container.querySelectorAll('.aura-menu-item');
    expect(items[0].classList.contains('aura-menu-item-selected')).toBe(false);
    expect(items[1].classList.contains('aura-menu-item-selected')).toBe(true);
  });

  // ===== 受控模式 =====
  it('支持受控模式', () => {
    const { container, rerender } = render(
      <MenuDemo selectedKey="a">
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        <MenuDemo.Item itemKey="b">项目 B</MenuDemo.Item>
      </MenuDemo>,
    );
    let items = container.querySelectorAll('.aura-menu-item');
    expect(items[0].classList.contains('aura-menu-item-selected')).toBe(true);

    rerender(
      <MenuDemo selectedKey="b">
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        <MenuDemo.Item itemKey="b">项目 B</MenuDemo.Item>
      </MenuDemo>,
    );
    items = container.querySelectorAll('.aura-menu-item');
    expect(items[0].classList.contains('aura-menu-item-selected')).toBe(false);
    expect(items[1].classList.contains('aura-menu-item-selected')).toBe(true);
  });

  // ===== 禁用状态 =====
  it('禁用项不可点击', () => {
    const onSelect = vi.fn();
    render(
      <MenuDemo onSelect={onSelect}>
        <MenuDemo.Item itemKey="a" disabled>
          禁用项
        </MenuDemo.Item>
      </MenuDemo>,
    );
    fireEvent.click(screen.getByText('禁用项'));
    expect(onSelect).not.toHaveBeenCalled();
  });

  // ===== SubMenu =====
  it('点击 SubMenu 标题应该展开/收起', () => {
    const { container, getByText } = render(
      <MenuDemo>
        <MenuDemo.SubMenu subKey="sub" title="子菜单">
          <MenuDemo.Item itemKey="a">子项 A</MenuDemo.Item>
        </MenuDemo.SubMenu>
      </MenuDemo>,
    );

    const submenu = container.querySelector('.aura-menu-submenu')!;
    expect(submenu.classList.contains('aura-menu-submenu-open')).toBe(false);

    fireEvent.click(getByText('子菜单'));
    expect(submenu.classList.contains('aura-menu-submenu-open')).toBe(true);
  });

  // ===== Group =====
  it('应该渲染 Group 标题', () => {
    const { getByText } = render(
      <MenuDemo>
        <MenuDemo.Group title="分组一">
          <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
        </MenuDemo.Group>
      </MenuDemo>,
    );
    expect(getByText('分组一')).toBeDefined();
    expect(getByText('项目 A')).toBeDefined();
  });

  // ===== forwardRef =====
  it('应该支持 forwardRef', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <MenuDemo ref={ref}>
        <MenuDemo.Item itemKey="a">A</MenuDemo.Item>
      </MenuDemo>,
    );
    expect(ref.current).not.toBeNull();
    expect(ref.current?.classList.contains('aura-menu')).toBe(true);
  });

  // ===== displayName =====
  it('应该有正确的 displayName', () => {
    expect(Menu.displayName).toBe('Menu');
    expect(Menu.Item.displayName).toBe('Menu.Item');
    expect(Menu.SubMenu.displayName).toBe('Menu.SubMenu');
    expect(Menu.Group.displayName).toBe('Menu.Group');
  });

  // ===== aria 属性 =====
  it('应该有正确的 aria 属性', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a">项目 A</MenuDemo.Item>
      </MenuDemo>,
    );
    const menu = container.firstChild as HTMLElement;
    expect(menu.getAttribute('role')).toBe('menu');

    const item = container.querySelector('.aura-menu-item')!;
    expect(item.getAttribute('role')).toBe('menuitem');
  });

  it('禁用项应该有 aria-disabled', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a" disabled>
          禁用项
        </MenuDemo.Item>
      </MenuDemo>,
    );
    const item = container.querySelector('.aura-menu-item')!;
    expect(item.getAttribute('aria-disabled')).toBe('true');
  });

  // ===== SubMenu.subKey =====
  it('SubMenu 的 subKey 应生成确定性面板 id，并在展开时通过 aria-controls 关联', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.SubMenu subKey="org" title="组织架构">
          <MenuDemo.Item itemKey="a">研发部</MenuDemo.Item>
        </MenuDemo.SubMenu>
      </MenuDemo>,
    );

    const submenu = container.querySelector('.aura-menu-submenu')!;
    expect(submenu.getAttribute('data-sub-key')).toBe('org');

    const title = container.querySelector('.aura-menu-submenu-title')!;
    // 未展开时不应暴露 aria-controls
    expect(title.getAttribute('aria-controls')).toBe(null);

    fireEvent.click(title);
    expect(title.getAttribute('aria-controls')).toBe(
      'aura-menu-submenu-panel-org',
    );
    expect(
      container.querySelector('#aura-menu-submenu-panel-org'),
    ).not.toBeNull();
  });

  // ===== collapsible =====
  it('collapsible 时渲染折叠开关，点击后进入折叠态', () => {
    const { container } = render(
      <MenuDemo collapsible>
        <MenuDemo.Item itemKey="a">首页</MenuDemo.Item>
      </MenuDemo>,
    );

    const trigger = container.querySelector('.aura-menu-collapse-trigger')!;
    expect(trigger).not.toBeNull();
    expect(trigger.getAttribute('aria-label')).toBe('折叠菜单');

    fireEvent.click(trigger);

    const menu = container.querySelector('.aura-menu')!;
    expect(menu.classList.contains('aura-menu-collapsed')).toBe(true);
    expect(trigger.getAttribute('aria-label')).toBe('展开菜单');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('再次点击折叠开关应恢复展开态', () => {
    const { container } = render(
      <MenuDemo collapsible>
        <MenuDemo.Item itemKey="a">首页</MenuDemo.Item>
      </MenuDemo>,
    );
    const trigger = container.querySelector('.aura-menu-collapse-trigger')!;
    const menu = container.querySelector('.aura-menu')!;

    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(menu.classList.contains('aura-menu-collapsed')).toBe(false);
  });

  it('horizontal 模式下不渲染折叠开关', () => {
    const { container } = render(
      <MenuDemo mode="horizontal" collapsible>
        <MenuDemo.Item itemKey="a">首页</MenuDemo.Item>
      </MenuDemo>,
    );
    expect(container.querySelector('.aura-menu-collapse-trigger')).toBeNull();
  });

  // ===== openKeys / onOpenChange =====
  it('defaultOpenKeys 应非受控展开子菜单面板', () => {
    const { container } = render(
      <MenuDemo defaultOpenKeys={['org']}>
        <MenuDemo.SubMenu subKey="org" title="组织架构">
          <MenuDemo.Item itemKey="a">研发部</MenuDemo.Item>
        </MenuDemo.SubMenu>
      </MenuDemo>,
    );
    expect(
      container.querySelector('#aura-menu-submenu-panel-org'),
    ).not.toBeNull();
    expect(
      container
        .querySelector('.aura-menu-submenu')
        ?.classList.contains('aura-menu-submenu-open'),
    ).toBe(true);
  });

  it('openKeys 受控时点击标题只回调 onOpenChange，不改内部状态', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <MenuDemo openKeys={[]} onOpenChange={onOpenChange}>
        <MenuDemo.SubMenu subKey="org" title="组织架构">
          <MenuDemo.Item itemKey="a">研发部</MenuDemo.Item>
        </MenuDemo.SubMenu>
      </MenuDemo>,
    );
    const title = container.querySelector('.aura-menu-submenu-title')!;

    fireEvent.click(title);
    expect(onOpenChange).toHaveBeenCalledWith(['org']);
    // 受控值未更新前不展开：无 aria-controls 关联、无 open 类
    expect(title.getAttribute('aria-controls')).toBe(null);
    expect(
      container
        .querySelector('.aura-menu-submenu')
        ?.classList.contains('aura-menu-submenu-open'),
    ).toBe(false);
  });

  // ===== onClick keyPath =====
  it('onClick 应携带完整路径 keyPath（叶子在前）', () => {
    const onClick = vi.fn();
    render(
      <MenuDemo defaultOpenKeys={['org']} onClick={onClick}>
        <MenuDemo.Item itemKey="home">首页</MenuDemo.Item>
        <MenuDemo.SubMenu subKey="org" title="组织架构">
          <MenuDemo.Item itemKey="dev">研发部</MenuDemo.Item>
        </MenuDemo.SubMenu>
      </MenuDemo>,
    );

    fireEvent.click(screen.getByText('首页'));
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'home', keyPath: ['home'] }),
    );

    fireEvent.click(screen.getByText('研发部'));
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'dev', keyPath: ['dev', 'org'] }),
    );
  });

  // ===== danger / Divider =====
  it('danger 项应带危险样式类', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="del" danger>
          删除项目
        </MenuDemo.Item>
      </MenuDemo>,
    );
    expect(
      container
        .querySelector('.aura-menu-item')
        ?.classList.contains('aura-menu-item-danger'),
    ).toBe(true);
  });

  it('Menu.Divider 应渲染分隔线', () => {
    const { container } = render(
      <MenuDemo>
        <MenuDemo.Item itemKey="a">首页</MenuDemo.Item>
        <MenuDemo.Divider />
        <MenuDemo.Item itemKey="b">设置</MenuDemo.Item>
      </MenuDemo>,
    );
    const divider = container.querySelector('.aura-menu-divider');
    expect(divider).not.toBeNull();
    expect(divider?.getAttribute('role')).toBe('separator');
  });

  // ===== P0：inline 模式点击外部不误收起，horizontal 模式点击外部收起 =====
  it('inline 模式点击外部不应误收起已展开的子菜单，horizontal 模式应自动收起', () => {
    const { container, getByText } = render(
      <div>
        <Menu mode="inline" defaultOpenKeys={['sub']}>
          <Menu.SubMenu subKey="sub" title="导航分组">
            <Menu.Item itemKey="a">子项 A</Menu.Item>
          </Menu.SubMenu>
        </Menu>
        <button type="button">外部区域</button>
      </div>,
    );
    fireEvent.mouseDown(getByText('外部区域'));
    expect(
      container
        .querySelector('.aura-menu-submenu')
        ?.classList.contains('aura-menu-submenu-open'),
    ).toBe(true);

    const { container: hContainer, getByText: hGetByText } = render(
      <div>
        <Menu mode="horizontal" defaultOpenKeys={['hsub']}>
          <Menu.SubMenu subKey="hsub" title="横向子菜单">
            <Menu.Item itemKey="ha">横向子项</Menu.Item>
          </Menu.SubMenu>
        </Menu>
        <button type="button">横向外部</button>
      </div>,
    );
    fireEvent.mouseDown(hGetByText('横向外部'));
    expect(
      hContainer
        .querySelector('.aura-menu-submenu')
        ?.classList.contains('aura-menu-submenu-open'),
    ).toBe(false);
  });

  // ===== 多层嵌套选中态冒泡高亮 =====
  it('多层嵌套 SubMenu 选中叶子节点时外层 SubMenu 标题也应高亮', () => {
    const { container } = render(
      <Menu
        mode="inline"
        selectedKey="leaf"
        defaultOpenKeys={['level1', 'level2']}
      >
        <Menu.SubMenu subKey="level1" title="一级菜单">
          <Menu.SubMenu subKey="level2" title="二级菜单">
            <Menu.Item itemKey="leaf">三级叶子</Menu.Item>
          </Menu.SubMenu>
        </Menu.SubMenu>
      </Menu>,
    );
    const titles = container.querySelectorAll('.aura-menu-submenu-title');
    expect(
      titles[0].classList.contains('aura-menu-submenu-title-selected'),
    ).toBe(true);
    expect(
      titles[1].classList.contains('aura-menu-submenu-title-selected'),
    ).toBe(true);
  });

  // ===== items 数据驱动、受控 inlineCollapsed/onCollapse、键盘方向键导航与国际化 =====
  it('支持 items 数据驱动、受控 inlineCollapsed/onCollapse、键盘导航及 useLocale().menu', () => {
    const onCollapse = vi.fn();
    const onSelect = vi.fn();
    const { container, getByText } = render(
      <ConfigProvider locale={enUS}>
        <Menu
          mode="inline"
          collapsible
          inlineCollapsed
          onCollapse={onCollapse}
          onSelect={onSelect}
          items={[
            { key: 'home', label: 'Home' },
            { key: 'sep', type: 'divider' },
            {
              key: 'grp',
              type: 'group',
              label: 'Group',
              children: [{ key: 'settings', label: 'Settings' }],
            },
          ]}
        />
      </ConfigProvider>,
    );

    const menuEl = container.querySelector('.aura-menu')!;
    expect(menuEl.classList.contains('aura-menu-collapsed')).toBe(true);
    const trigger = container.querySelector('.aura-menu-collapse-trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('Expand menu');
    fireEvent.click(trigger);
    expect(onCollapse).toHaveBeenCalledWith(false);

    // 键盘方向键导航
    const homeItem = getByText('Home').closest(
      '[role="menuitem"]',
    ) as HTMLElement;
    const settingsItem = getByText('Settings').closest(
      '[role="menuitem"]',
    ) as HTMLElement;
    homeItem.focus();
    fireEvent.keyDown(menuEl, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(settingsItem);
    fireEvent.keyDown(menuEl, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(homeItem);
  });
});
