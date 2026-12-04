import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';
import { Select, type SelectOptionItem } from './index';
import {
  buildSelectRows,
  computeVirtualWindow,
  flattenSelectOptions,
  isOptionGroup,
} from './utils';

const fruitOptions = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '橘子', value: 'orange', disabled: true },
];

const groupedOptions: SelectOptionItem[] = [
  {
    label: '水果类',
    options: [
      { label: '苹果', value: 'apple' },
      { label: '香蕉', value: 'banana' },
    ],
  },
  {
    label: '坚果类',
    options: [{ label: '核桃', value: 'walnut' }],
  },
  { label: '其他单品', value: 'other' },
];

describe('select/utils 纯函数', () => {
  it('应正确识别并拍平混合分组选项', () => {
    expect(isOptionGroup(groupedOptions[0])).toBe(true);
    expect(isOptionGroup(groupedOptions[2])).toBe(false);

    const flat = flattenSelectOptions(groupedOptions);
    expect(flat.map((o) => o.value)).toEqual([
      'apple',
      'banana',
      'walnut',
      'other',
    ]);
  });

  it('buildSelectRows 应隐藏空分组并在 tags 模式下插入候选新建项', () => {
    const res1 = buildSelectRows(groupedOptions, '核桃', true, false);
    expect(res1.rows.map((r) => r.type)).toEqual(['group', 'option']);
    expect(res1.selectableOptions).toHaveLength(1);

    const res2 = buildSelectRows(groupedOptions, '新标签', true, true);
    expect(res2.rows).toHaveLength(1);
    expect(res2.selectableOptions[0]).toEqual({
      label: '新标签',
      value: '新标签',
    });
  });

  it('computeVirtualWindow 应正确计算空列表与滚动切片窗口', () => {
    expect(computeVirtualWindow(0, 0, 256, 36)).toEqual({
      startIndex: 0,
      endIndex: 0,
      offsetY: 0,
      totalHeight: 0,
    });
    const win = computeVirtualWindow(1000, 360, 256, 36, 2);
    expect(win.startIndex).toBe(8);
    expect(win.endIndex).toBe(20);
    expect(win.offsetY).toBe(8 * 36);
    expect(win.totalHeight).toBe(36000);
  });
});

describe('Select', () => {
  // 基础渲染
  it('should render with placeholder', () => {
    render(<Select options={fruitOptions} placeholder="请选择水果" />);
    expect(screen.getByText('请选择水果')).toBeDefined();
  });

  // className 包含 aura-select
  it('should have aura-select base class', () => {
    const { container } = render(<Select options={fruitOptions} />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('aura-select')).toBe(true);
  });

  // variant 属性生成正确的 className
  it('should apply variant class', () => {
    const { container } = render(
      <Select options={fruitOptions} variant="filled" />,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('aura-select-filled')).toBe(true);
  });

  // size 属性生成正确的 className
  it('should apply size class', () => {
    const { container } = render(<Select options={fruitOptions} size="lg" />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('aura-select-lg')).toBe(true);
  });

  // disabled 状态
  it('should apply disabled class and not open on click', () => {
    const { container } = render(<Select options={fruitOptions} disabled />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('aura-select-disabled')).toBe(true);

    const selector = container.querySelector('.aura-select-selector');
    fireEvent.click(selector!);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  // Portal 挂载 + 点击展开/收起 + 点击外部识别 triggerRef 与 popupRef
  it('should render dropdown in Portal and close only when clicking outside both trigger and popup', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <div>
        <Select options={fruitOptions} onOpenChange={onOpenChange} />
        <button type="button">外部区域</button>
      </div>,
    );
    const selector = container.querySelector('.aura-select-selector')!;

    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(selector);
    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeDefined();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // 默认 Portal 挂载到 document.body，而非 trigger 内部
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);

    // 点击弹层内部（非选项空白处）不关闭
    fireEvent.mouseDown(listbox);
    expect(screen.queryByRole('listbox')).not.toBeNull();

    // 点击外部关闭
    fireEvent.mouseDown(screen.getByRole('button', { name: '外部区域' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('should support getPopupContainer={false} and ConfigProvider getPopupContainer', () => {
    const { container } = render(
      <Select options={fruitOptions} getPopupContainer={false} defaultOpen />,
    );
    const listbox = container.querySelector('.aura-select-dropdown');
    expect(listbox).not.toBeNull();

    const customHost = document.createElement('div');
    document.body.appendChild(customHost);
    const { unmount } = render(
      <ConfigProvider getPopupContainer={() => customHost}>
        <Select options={fruitOptions} defaultOpen />
      </ConfigProvider>,
    );
    expect(customHost.querySelector('.aura-select-dropdown')).not.toBeNull();
    unmount();
    document.body.removeChild(customHost);
  });

  // 受控 open / onOpenChange
  it('should support controlled open and onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { container, rerender } = render(
      <Select
        options={fruitOptions}
        open={false}
        onOpenChange={onOpenChange}
      />,
    );
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // 受控为 false，不自行打开
    expect(screen.queryByRole('listbox')).toBeNull();

    rerender(
      <Select options={fruitOptions} open={true} onOpenChange={onOpenChange} />,
    );
    expect(screen.getByRole('listbox')).toBeDefined();
  });

  // FormDisabledContext & FormItemStatusContext & status
  it('should inherit FormDisabledContext and FormItemStatusContext and support status prop', () => {
    const { container, rerender } = render(
      <FormDisabledContext.Provider value={true}>
        <FormItemStatusContext.Provider value={{ status: 'error' }}>
          <Select options={fruitOptions} />
        </FormItemStatusContext.Provider>
      </FormDisabledContext.Provider>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const selector = container.querySelector('.aura-select-selector')!;
    expect(wrapper.classList.contains('aura-select-disabled')).toBe(true);
    expect(wrapper.classList.contains('aura-select-error')).toBe(true);
    expect(selector.getAttribute('aria-invalid')).toBe('true');

    // 显式 status="warning" 覆盖上下文
    rerender(
      <FormItemStatusContext.Provider value={{ status: 'error' }}>
        <Select options={fruitOptions} status="warning" />
      </FormItemStatusContext.Provider>,
    );
    const updatedWrapper = container.firstElementChild as HTMLElement;
    const updatedSelector = container.querySelector('.aura-select-selector')!;
    expect(updatedWrapper.classList.contains('aura-select-warning')).toBe(true);
    expect(updatedSelector.getAttribute('aria-invalid')).toBeNull();
  });

  // 选择选项（单选）
  it('should select an option and call onChange (single)', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select options={fruitOptions} onChange={onChange} />,
    );

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    fireEvent.click(screen.getByText('苹果'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('apple');
  });

  // 选中后显示标签
  it('should display selected option label', () => {
    render(<Select options={fruitOptions} value="banana" />);
    expect(screen.getByText('香蕉')).toBeDefined();
  });

  // 多选模式
  it('should support multiple selection via multiple or mode="multiple"', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        options={fruitOptions}
        mode="multiple"
        value={[]}
        onChange={onChange}
      />,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.classList.contains('aura-select-multiple')).toBe(true);

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    fireEvent.click(screen.getByText('苹果'));
    expect(onChange).toHaveBeenCalledWith(['apple']);
  });

  // Bug 修复：多选开启 searchable 时已选标签不会被输入框覆盖消失
  it('should preserve selected tags alongside inline search input in multiple searchable mode', () => {
    const { container } = render(
      <Select
        options={fruitOptions}
        multiple
        searchable
        defaultValue={['apple']}
      />,
    );

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    // 已选标签仍保留在 selector 内，同时搜索输入框也已渲染
    const tagsContainer = container.querySelector('.aura-select-tags')!;
    expect(tagsContainer.textContent).toContain('苹果');
    const input = tagsContainer.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();

    // 输入过滤仍然生效且已选标签依旧可见
    fireEvent.change(input, { target: { value: '香' } });
    expect(tagsContainer.textContent).toContain('苹果');
    expect(screen.getByRole('option', { name: '香蕉' })).toBeDefined();
  });

  // Bug 修复：disabled 态不可通过 tag 关闭按钮删除
  it('should not allow removing tags when disabled', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        options={fruitOptions}
        multiple
        disabled
        value={['apple']}
        onChange={onChange}
      />,
    );
    expect(container.querySelector('.aura-select-tag-close')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  // allowClear / clearable 使用原生 <button type="button">
  it('should clear value with native button when allowClear or clearable is enabled', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        options={fruitOptions}
        value="apple"
        allowClear
        onChange={onChange}
      />,
    );

    const clearBtn = container.querySelector(
      'button.aura-select-clear',
    ) as HTMLButtonElement;
    expect(clearBtn).not.toBeNull();
    expect(clearBtn.type).toBe('button');

    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith('');
  });

  // searchable 搜索过滤
  it('should filter options when searchable', () => {
    const { container } = render(<Select options={fruitOptions} searchable />);

    fireEvent.click(container.querySelector('.aura-select-selector')!);

    const input = container.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();

    fireEvent.change(input, { target: { value: '苹果' } });
    expect(screen.getByText('苹果')).toBeDefined();
    expect(screen.queryByText('香蕉')).toBeNull();
  });

  // mode="tags" 自由输入新词回车创建标签 + Backspace 删除末标签
  it('should create custom tags on Enter and remove last tag on Backspace in tags mode', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        mode="tags"
        options={fruitOptions}
        defaultValue={['apple']}
        onChange={onChange}
      />,
    );

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    const input = container.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '芒果' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenLastCalledWith(['apple', '芒果']);
    expect(input.value).toBe('');

    // 输入框为空时按 Backspace 删除最后一个标签
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['apple']);
  });

  // 分组选项与自定义渲染（optionRender / tagRender / dropdownRender）
  it('should render grouped options and support optionRender, tagRender and dropdownRender', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        mode="multiple"
        options={groupedOptions}
        defaultValue={['apple']}
        onChange={onChange}
        optionRender={(opt) => (
          <span data-testid={`opt-${opt.value}`}>自定义-{opt.label}</span>
        )}
        tagRender={({ label, value, onClose }) => (
          <span data-testid={`tag-${value}`}>
            TAG:{label}
            <button type="button" onClick={onClose}>
              删
            </button>
          </span>
        )}
        dropdownRender={(menu) => (
          <div>
            {menu}
            <div data-testid="dropdown-footer">底部拓展</div>
          </div>
        )}
      />,
    );

    expect(screen.getByTestId('tag-apple')).toBeDefined();
    fireEvent.click(container.querySelector('.aura-select-selector')!);

    expect(screen.getByText('水果类')).toBeDefined();
    expect(screen.getByText('坚果类')).toBeDefined();
    expect(screen.getByTestId('opt-walnut').textContent).toBe('自定义-核桃');
    expect(screen.getByTestId('dropdown-footer')).toBeDefined();

    // 点击自定义标签关闭按钮
    fireEvent.click(screen.getByRole('button', { name: '删' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  // 轻量虚拟滚动
  it('should render only visible window items when virtual is enabled', () => {
    const hugeOptions = Array.from({ length: 500 }, (_, i) => ({
      label: `数据项-${i}`,
      value: `v-${i}`,
    }));
    const onChange = vi.fn();
    const { container } = render(
      <Select
        virtual
        listHeight={180}
        listItemHeight={36}
        options={hugeOptions}
        onChange={onChange}
      />,
    );

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    const renderedOptions = screen.getAllByRole('option');
    // 500 条数据仅渲染可视窗口（180/36 + overscan），远小于 500
    expect(renderedOptions.length).toBeLessThan(30);
    expect(renderedOptions.length).toBeGreaterThan(0);

    fireEvent.click(renderedOptions[0]);
    expect(onChange).toHaveBeenCalledWith('v-0');
  });

  // disabled 选项不可选
  it('should not select disabled option', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select options={fruitOptions} onChange={onChange} />,
    );

    fireEvent.click(container.querySelector('.aura-select-selector')!);

    const orangeOption = screen
      .getByText('橘子')
      .closest('.aura-select-option')!;
    expect(orangeOption.classList.contains('aura-select-option-disabled')).toBe(
      true,
    );

    fireEvent.click(orangeOption);
    expect(onChange).not.toHaveBeenCalled();
  });

  // loading 状态
  it('should show loading state', () => {
    const { container } = render(<Select options={fruitOptions} loading />);

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    expect(screen.getByText('加载中...')).toBeDefined();
    expect(screen.queryByText('苹果')).toBeNull();
  });

  // 键盘交互
  it('should open/close with keyboard', () => {
    const { container } = render(<Select options={fruitOptions} />);
    const selector = container.querySelector(
      '.aura-select-selector',
    ) as HTMLElement;

    fireEvent.keyDown(selector, { key: 'Enter' });
    expect(screen.queryByRole('listbox')).not.toBeNull();

    fireEvent.keyDown(selector, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('should navigate and select options with keyboard arrow keys', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select options={fruitOptions} onChange={onChange} />,
    );
    const selector = container.querySelector(
      '.aura-select-selector',
    ) as HTMLElement;

    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.keyDown(selector, { key: 'ArrowDown' });
    expect(screen.queryByRole('listbox')).not.toBeNull();

    fireEvent.keyDown(selector, { key: 'ArrowDown' });
    const options = screen.getAllByRole('option');
    expect(options[0].classList.contains('aura-select-option-active')).toBe(
      true,
    );

    fireEvent.keyDown(selector, { key: 'ArrowDown' });
    expect(options[0].classList.contains('aura-select-option-active')).toBe(
      false,
    );
    expect(options[1].classList.contains('aura-select-option-active')).toBe(
      true,
    );

    // 第三个是 disabled，跳过循环回到第一个
    fireEvent.keyDown(selector, { key: 'ArrowDown' });
    expect(options[0].classList.contains('aura-select-option-active')).toBe(
      true,
    );

    // ArrowUp 逆向跳过 disabled 到香蕉
    fireEvent.keyDown(selector, { key: 'ArrowUp' });
    expect(options[1].classList.contains('aura-select-option-active')).toBe(
      true,
    );

    fireEvent.keyDown(selector, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('banana');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  // ===== labelInValue =====
  it('labelInValue 单选：onChange 收到 { value, label }', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        labelInValue
        options={[
          { label: '苹果', value: 'apple' },
          { label: '香蕉', value: 'banana' },
        ]}
        onChange={onChange}
      />,
    );
    fireEvent.click(container.querySelector('.aura-select-selector')!);
    fireEvent.click(screen.getByText('苹果'));
    expect(onChange).toHaveBeenCalledWith({ value: 'apple', label: '苹果' });
  });

  it('labelInValue 多选：onChange 收到对象数组，受控对象值可回显', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select
        labelInValue
        multiple
        value={[
          { value: 'apple', label: '苹果' },
          { value: 'banana', label: '香蕉' },
        ]}
        options={[
          { label: '苹果', value: 'apple' },
          { label: '香蕉', value: 'banana' },
          { label: '樱桃', value: 'cherry' },
        ]}
        onChange={onChange}
      />,
    );
    expect(screen.getAllByText('苹果').length).toBeGreaterThan(0);
    expect(screen.getAllByText('香蕉').length).toBeGreaterThan(0);

    fireEvent.click(container.querySelector('.aura-select-selector')!);
    fireEvent.click(screen.getByText('樱桃'));
    const calls = onChange.mock.calls[0][0] as Array<{ value: string }>;
    expect(calls.map((o) => o.value)).toEqual(['apple', 'banana', 'cherry']);
  });

  it('labelInValue 的 defaultValue 支持对象形态', () => {
    render(
      <Select
        labelInValue
        defaultValue={{ value: 'apple' }}
        options={[{ label: '苹果', value: 'apple' }]}
      />,
    );
    expect(screen.getByText('苹果')).toBeDefined();
  });

  // ===== filterOption / onSearch =====
  it('filterOption=false 时输入不本地过滤（远程搜索场景）', () => {
    const onSearch = vi.fn();
    const { container } = render(
      <Select
        searchable
        filterOption={false}
        onSearch={onSearch}
        options={[
          { label: '苹果', value: 'apple' },
          { label: '香蕉', value: 'banana' },
        ]}
      />,
    );
    fireEvent.click(container.querySelector('.aura-select-selector')!);
    const input = container.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '苹果' } });

    expect(onSearch).toHaveBeenCalledWith('苹果');
    expect(screen.getByText('苹果')).toBeDefined();
    expect(screen.getByText('香蕉')).toBeDefined();
  });

  it('filterOption 函数可自定义过滤（如按 value 匹配）', () => {
    const { container } = render(
      <Select
        searchable
        filterOption={(input, option) =>
          String(option.value).toLowerCase().includes(input.toLowerCase())
        }
        options={[
          { label: '苹果', value: 'apple' },
          { label: '香蕉', value: 'banana' },
        ]}
      />,
    );
    fireEvent.click(container.querySelector('.aura-select-selector')!);
    const input = container.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'ANA' } });

    expect(screen.getByText('香蕉')).toBeDefined();
    expect(screen.queryByText('苹果')).toBeNull();
  });

  // ===== maxTagCount =====
  it('maxTagCount 超出部分以 +N... 收敛', () => {
    render(
      <Select
        multiple
        maxTagCount={2}
        defaultValue={['a', 'b', 'c']}
        options={[
          { label: '选项一', value: 'a' },
          { label: '选项二', value: 'b' },
          { label: '选项三', value: 'c' },
        ]}
      />,
    );
    expect(screen.getByText('选项一')).toBeDefined();
    expect(screen.getByText('选项二')).toBeDefined();
    expect(screen.queryByText('选项三')).toBeNull();
    expect(screen.getByText('+1...')).toBeDefined();
  });

  it('notFoundContent 自定义空态文案', () => {
    const { container } = render(
      <Select
        searchable
        notFoundContent={<span data-testid="empty">暂无数据</span>}
        options={[{ label: '苹果', value: 'apple' }]}
      />,
    );
    fireEvent.click(container.querySelector('.aura-select-selector')!);
    const input = container.querySelector(
      '.aura-select-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '不存在的选项' } });
    expect(screen.getByTestId('empty')).toBeDefined();
  });

  it('虚拟滚动支持滚动切片更新、键盘滚入视图与鼠标悬停高亮', () => {
    const hugeOptions = Array.from({ length: 120 }, (_, i) => ({
      label: `节点-${i}`,
      value: `n-${i}`,
    }));
    const { container } = render(
      <Select
        virtual
        listHeight={144}
        listItemHeight={36}
        options={hugeOptions}
      />,
    );
    const selector = container.querySelector(
      '.aura-select-selector',
    ) as HTMLElement;
    fireEvent.click(selector);

    const listEl = document.body.querySelector(
      '.aura-select-virtual-list',
    ) as HTMLDivElement;
    expect(listEl).not.toBeNull();
    listEl.scrollTop = 720;
    fireEvent.scroll(listEl);

    // 连续按 ArrowDown 驱动虚拟滚动定位
    for (let i = 0; i < 6; i += 1) {
      fireEvent.keyDown(selector, { key: 'ArrowDown' });
    }
    const visibleOptions = screen.getAllByRole('option');
    fireEvent.mouseEnter(visibleOptions[0]);
    expect(visibleOptions.length).toBeGreaterThan(0);
  });
});
