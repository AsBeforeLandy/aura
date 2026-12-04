import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { TabsWithSub as TabsDemo } from './index';
import { ConfigProvider } from '../config-provider';

describe('Tabs', () => {
  it('应该正确渲染 Tabs 和 TabItem', () => {
    const { getByText } = render(
      <TabsDemo defaultActiveKey="a">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          内容 A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          内容 B
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    expect(getByText('Tab A')).toBeDefined();
    expect(getByText('Tab B')).toBeDefined();
    // 默认激活第一个
    expect(getByText('内容 A')).toBeDefined();
  });

  it('点击 tab 应该切换内容，非激活面板默认保留挂载（hidden）', () => {
    const { getByText } = render(
      <TabsDemo defaultActiveKey="a">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          内容 A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          内容 B
        </TabsDemo.Tab>
      </TabsDemo>,
    );

    // 点击 Tab B
    fireEvent.click(getByText('Tab B'));
    expect(getByText('内容 B')).toBeDefined();
    // 内容 A 仍在 DOM（保留状态），但面板已隐藏不可见
    const paneA = getByText('内容 A').closest(
      '.aura-tabs-panel',
    ) as HTMLElement;
    expect(paneA.hidden).toBe(true);
  });

  it('destroyInactiveTabPane 切换后销毁非激活面板', () => {
    const { getByText, queryByText } = render(
      <TabsDemo defaultActiveKey="a" destroyInactiveTabPane>
        <TabsDemo.Tab tabKey="a" title="Tab A">
          内容 A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          内容 B
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    fireEvent.click(getByText('Tab B'));
    expect(getByText('内容 B')).toBeDefined();
    expect(queryByText('内容 A')).toBeNull();
  });

  it('保留挂载的面板应保留内部状态（表单输入）', () => {
    const { getByText, getByRole, container } = render(
      <TabsDemo defaultActiveKey="a">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          <input aria-label="输入框 A" />
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          内容 B
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    const input = getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '用户输入' } });

    // 切走再切回
    fireEvent.click(getByText('Tab B'));
    fireEvent.click(getByText('Tab A'));

    const inputBack = container.querySelector('input') as HTMLInputElement;
    expect(inputBack.value).toBe('用户输入');
  });

  it('应该触发 onChange 回调', () => {
    const onChange = vi.fn();
    const { getByText } = render(
      <TabsDemo defaultActiveKey="a" onChange={onChange}>
        <TabsDemo.Tab tabKey="a" title="Tab A">
          A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          B
        </TabsDemo.Tab>
      </TabsDemo>,
    );

    fireEvent.click(getByText('Tab B'));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('支持受控模式', () => {
    const { getByText, queryByText } = render(
      <TabsDemo activeKey="b">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          内容 A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B">
          内容 B
        </TabsDemo.Tab>
      </TabsDemo>,
    );

    // 受控模式下直接渲染 b 的内容
    expect(getByText('内容 B')).toBeDefined();
    expect(queryByText('内容 A')).toBeNull();
  });

  it('禁用的 tab 不可点击', () => {
    const onChange = vi.fn();
    const { getByText } = render(
      <TabsDemo defaultActiveKey="a" onChange={onChange}>
        <TabsDemo.Tab tabKey="a" title="Tab A">
          A
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Tab B" disabled>
          B
        </TabsDemo.Tab>
      </TabsDemo>,
    );

    fireEvent.click(getByText('Tab B'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('应该渲染不同变体的 className', () => {
    const { container } = render(
      <TabsDemo defaultActiveKey="a" variant="card">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          A
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-tabs-card')).toBe(true);
  });

  it('应该渲染不同尺寸的 className', () => {
    const { container } = render(
      <TabsDemo defaultActiveKey="a" size="lg">
        <TabsDemo.Tab tabKey="a" title="Tab A">
          A
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-tabs-lg')).toBe(true);
  });

  it('未设置 activeKey 时默认选中第一个 tab', () => {
    const { getByText } = render(
      <TabsDemo>
        <TabsDemo.Tab tabKey="x" title="Tab X">
          内容 X
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="y" title="Tab Y">
          内容 Y
        </TabsDemo.Tab>
      </TabsDemo>,
    );
    expect(getByText('内容 X')).toBeDefined();
  });

  it('pill 变体应该正确渲染', () => {
    const { container, getByText } = render(
      <TabsDemo defaultActiveKey="a" variant="pill">
        <TabsDemo.Tab tabKey="a" title="Pill A">
          PA
        </TabsDemo.Tab>
        <TabsDemo.Tab tabKey="b" title="Pill B">
          PB
        </TabsDemo.Tab>
      </TabsDemo>,
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-tabs-pill')).toBe(true);

    fireEvent.click(getByText('Pill B'));
    expect(getByText('PB')).toBeDefined();
  });

  it('应该支持 items 数据驱动、特殊字符 key 不崩溃、键盘导航与无障碍关联', () => {
    const onChange = vi.fn();
    const { getAllByRole, getByText } = render(
      <ConfigProvider size="sm">
        <TabsDemo
          centered
          tabPosition="left"
          tabBarExtraContent={{
            left: <span>左侧槽</span>,
            right: <span>右侧槽</span>,
          }}
          onChange={onChange}
          items={[
            { key: 'a"b[0]', label: '特殊键A', children: '内容A' },
            {
              key: 'disabled',
              label: '禁用键',
              children: '内容D',
              disabled: true,
            },
            { key: 'c\\d', label: '特殊键C', children: '内容C' },
          ]}
        />
      </ConfigProvider>,
    );

    expect(getByText('左侧槽')).toBeDefined();
    expect(getByText('右侧槽')).toBeDefined();

    const tabs = getAllByRole('tab');
    expect(tabs[0].getAttribute('tabindex')).toBe('0');
    expect(tabs[2].getAttribute('tabindex')).toBe('-1');

    // aria-controls 与 aria-labelledby 绑定
    const panelId = tabs[0].getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    const panel = document.getElementById(panelId!);
    expect(panel?.getAttribute('aria-labelledby')).toBe(tabs[0].id);

    // ArrowRight 跳过禁用项跳到最后一个
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('c\\d');

    // Home 跳回第一项
    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('a"b[0]');

    // End 跳到最后一项
    fireEvent.keyDown(tabs[0], { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('c\\d');
  });

  it('应该支持 type="editable-card" 与 onEdit 增删回调', () => {
    const onEdit = vi.fn();
    const { container } = render(
      <TabsDemo
        type="editable-card"
        onEdit={onEdit}
        items={[
          { key: '1', label: '标签1', children: '内容1' },
          { key: '2', label: '标签2', children: '内容2', closable: false },
        ]}
      />,
    );

    const removeBtns = container.querySelectorAll('.aura-tabs-tab-remove');
    expect(removeBtns).toHaveLength(1);
    fireEvent.click(removeBtns[0]);
    expect(onEdit).toHaveBeenCalledWith('1', 'remove');

    const addBtn = container.querySelector('.aura-tabs-nav-add')!;
    fireEvent.click(addBtn);
    expect(onEdit).toHaveBeenCalledWith(expect.anything(), 'add');
  });
});
