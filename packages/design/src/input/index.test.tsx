import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { Input } from './index';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';

describe('Input', () => {
  // ===== 基础渲染 =====
  it('should render with default props', () => {
    const { container } = render(<Input placeholder="请输入" />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-input')).toBe(true);
    expect(wrapper.classList.contains('aura-input-md')).toBe(true);
  });

  it('should render input element inside', () => {
    const { container } = render(<Input placeholder="请输入" />);
    const input = container.querySelector('input');
    expect(input).not.toBeNull();
    expect(input?.placeholder).toBe('请输入');
  });

  // ===== Variant =====
  it('should apply variant className', () => {
    const variants = ['default', 'filled', 'bordered'] as const;
    variants.forEach((variant) => {
      const { unmount, container } = render(<Input variant={variant} />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.classList.contains('aura-input')).toBe(true);
      if (variant !== 'default') {
        expect(wrapper.classList.contains(`aura-input-${variant}`)).toBe(true);
      }
      unmount();
    });
  });

  // ===== Size =====
  it('should apply size className', () => {
    const sizes = ['sm', 'md', 'lg'] as const;
    sizes.forEach((size) => {
      const { unmount, container } = render(<Input size={size} />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.classList.contains(`aura-input-${size}`)).toBe(true);
      unmount();
    });
  });

  // ===== Status =====
  it('should apply status className', () => {
    const { container } = render(<Input status="error" />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-input-error')).toBe(true);
  });

  it('should apply warning status className', () => {
    const { container } = render(<Input status="warning" />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-input-warning')).toBe(true);
  });

  // ===== Disabled =====
  it('should be disabled', () => {
    const { container } = render(<Input disabled />);
    const wrapper = container.firstChild as HTMLElement;
    const input = container.querySelector('input');
    expect(wrapper.classList.contains('aura-input-disabled')).toBe(true);
    expect(input?.disabled).toBe(true);
  });

  // ===== Prefix / Suffix =====
  it('should render prefix content', () => {
    const { container, getByText } = render(<Input prefix={<span>$</span>} />);
    expect(getByText('$')).toBeDefined();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-input-with-prefix')).toBe(true);
  });

  it('should render suffix content', () => {
    const { container, getByText } = render(
      <Input suffix={<span>USD</span>} />,
    );
    expect(getByText('USD')).toBeDefined();
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.classList.contains('aura-input-with-suffix')).toBe(true);
  });

  // ===== allowClear =====
  it('should show clear button when value is present and allowClear is true', () => {
    const { container } = render(
      <Input allowClear value="hello" onChange={() => {}} />,
    );
    const clearBtn = container.querySelector('.aura-input-clear');
    expect(clearBtn).not.toBeNull();
  });

  it('should not show clear button when value is empty', () => {
    const { container } = render(
      <Input allowClear value="" onChange={() => {}} />,
    );
    const clearBtn = container.querySelector('.aura-input-clear');
    expect(clearBtn).toBeNull();
  });

  it('should clear value on clear button click', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Input allowClear value="hello" onChange={onChange} />,
    );
    const clearBtn = container.querySelector('.aura-input-clear')!;
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { value: '' },
      }),
    );
  });

  // ===== 基本交互 =====
  it('should handle onChange', () => {
    const onChange = vi.fn();
    const { container } = render(<Input onChange={onChange} />);
    const input = container.querySelector('input')!;
    fireEvent.change(input, { target: { value: 'test' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  // ===== forwardRef =====
  it('should forward ref to input element', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<Input ref={ref} />);
    expect(ref.current).not.toBeNull();
    expect(ref.current?.tagName).toBe('INPUT');
  });

  // ===== addon 前后置附加内容 =====
  it('should render addonBefore and addonAfter in a wrapper', () => {
    const { container } = render(
      <Input addonBefore="https://" addonAfter=".com" defaultValue="example" />,
    );
    const wrapper = container.querySelector('.aura-input-group-wrapper');
    expect(wrapper).not.toBeNull();
    const addons = container.querySelectorAll('.aura-input-addon');
    expect(addons.length).toBe(2);
    expect(addons[0]?.textContent).toBe('https://');
    expect(addons[1]?.textContent).toBe('.com');
  });

  it('should keep ref on inner input with addons', () => {
    const ref = React.createRef<HTMLInputElement>();
    const { container } = render(<Input ref={ref} addonBefore="¥" />);
    expect(ref.current?.tagName).toBe('INPUT');
    expect(container.querySelector('.aura-input')?.contains(ref.current)).toBe(
      true,
    );
  });

  it('should apply className to addon wrapper', () => {
    const { container } = render(
      <Input addonAfter="元" className="custom-input" />,
    );
    expect(
      container
        .querySelector('.aura-input-group-wrapper')
        ?.classList.contains('custom-input'),
    ).toBe(true);
  });

  // ===== showCount 字数统计 =====
  it('should render count when showCount is true', () => {
    const { container } = render(<Input showCount defaultValue="abc" />);
    const count = container.querySelector('.aura-input-count');
    expect(count?.textContent).toBe('3');
  });

  it('should render count with maxLength', () => {
    const { container } = render(
      <Input showCount maxLength={10} defaultValue="abc" />,
    );
    expect(container.querySelector('.aura-input-count')?.textContent).toBe(
      '3 / 10',
    );
  });

  it('should support count formatter', () => {
    const { container } = render(
      <Input
        showCount={{ formatter: ({ count }) => `${count} 字` }}
        defaultValue="你好世界"
      />,
    );
    expect(container.querySelector('.aura-input-count')?.textContent).toBe(
      '4 字',
    );
  });

  it('count should update with uncontrolled input', () => {
    const { container } = render(<Input showCount maxLength={5} />);
    const input = container.querySelector('input')!;
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(container.querySelector('.aura-input-count')?.textContent).toBe(
      '2 / 5',
    );
  });

  // ===== onPressEnter =====
  it('should fire onPressEnter only on Enter key', () => {
    const onPressEnter = vi.fn();
    const { container } = render(<Input onPressEnter={onPressEnter} />);
    const input = container.querySelector('input')!;
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyDown(input, { key: 'a' });
    expect(onPressEnter).toHaveBeenCalledTimes(1);
  });

  it('should still call user onKeyDown alongside onPressEnter', () => {
    const onPressEnter = vi.fn();
    const onKeyDown = vi.fn();
    const { container } = render(
      <Input onPressEnter={onPressEnter} onKeyDown={onKeyDown} />,
    );
    fireEvent.keyDown(container.querySelector('input')!, { key: 'Enter' });
    expect(onPressEnter).toHaveBeenCalledTimes(1);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe('Input.Password', () => {
  it('should render password input', () => {
    const { container } = render(<Input.Password />);
    const input = container.querySelector('input');
    expect(input?.type).toBe('password');
  });

  it('should toggle visibility on eye icon click', () => {
    const { container } = render(<Input.Password />);
    const eyeIcon = container.querySelector('.aura-input-eye')!;
    // 默认隐藏
    let input = container.querySelector('input');
    expect(input?.type).toBe('password');
    // 点击切换为可见
    fireEvent.click(eyeIcon);
    input = container.querySelector('input');
    expect(input?.type).toBe('text');
  });

  it('should have password display name', () => {
    expect(Input.Password.displayName).toBe('Input.Password');
  });
});

describe('Input.Search', () => {
  it('should render search input with icon', () => {
    const { container } = render(<Input.Search />);
    const searchBtn = container.querySelector('.aura-input-search-btn');
    expect(searchBtn).not.toBeNull();
  });

  it('should call onSearch on Enter key', () => {
    const onSearch = vi.fn();
    const { container } = render(<Input.Search onSearch={onSearch} />);
    const input = container.querySelector('input')!;
    fireEvent.change(input, { target: { value: 'keyword' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledWith('keyword');
  });

  it('should have search display name', () => {
    expect(Input.Search.displayName).toBe('Input.Search');
  });
});

describe('Input.Group', () => {
  it('should render group container', () => {
    const { container } = render(
      <Input.Group>
        <Input />
        <Input />
      </Input.Group>,
    );
    const group = container.querySelector('.aura-input-group');
    expect(group).not.toBeNull();
  });

  it('should apply compact className', () => {
    const { container } = render(
      <Input.Group compact>
        <Input />
      </Input.Group>,
    );
    const group = container.firstChild as HTMLElement;
    expect(group.classList.contains('aura-input-group-compact')).toBe(true);
  });

  it('should have group display name', () => {
    expect(Input.Group.displayName).toBe('Input.Group');
  });

  // ===== Input.Search =====
  it('Search 不传 searchButtonText 时展示图标，可访问名称为「搜索」', () => {
    const { container } = render(<Input.Search placeholder="搜索" />);
    const btn = container.querySelector('.aura-input-search-btn')!;
    expect(btn).not.toBeNull();
    expect(btn.getAttribute('aria-label')).toBe('搜索');
    expect(btn.querySelector('svg')).not.toBeNull();
    expect(btn.textContent).toBe('');
  });

  it('Search 传入 searchButtonText 时以文案替代图标', () => {
    const { container } = render(<Input.Search searchButtonText="查一下" />);
    const btn = container.querySelector('.aura-input-search-btn')!;
    expect(btn.getAttribute('aria-label')).toBe('查一下');
    expect(btn.textContent).toBe('查一下');
    expect(btn.querySelector('svg')).toBeNull();
  });

  it('Search 按 Enter 或点击按钮都会触发 onSearch', () => {
    const onSearch = vi.fn();
    const { container } = render(
      <Input.Search searchButtonText="搜索" onSearch={onSearch} />,
    );
    const input = container.querySelector('input')!;
    fireEvent.change(input, { target: { value: '关键词' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledWith('关键词');

    fireEvent.click(container.querySelector('.aura-input-search-btn')!);
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  // ===== 新增能力与修复 =====
  it('allowClear 与 suffix 应并存展示（Password 眼睛与 Search 按钮不消失）', () => {
    const { container, unmount } = render(
      <Input.Password allowClear defaultValue="secret" />,
    );
    expect(container.querySelector('.aura-input-clear')).not.toBeNull();
    expect(container.querySelector('.aura-input-eye')).not.toBeNull();
    unmount();

    const { container: searchContainer } = render(
      <Input.Search allowClear defaultValue="keyword" />,
    );
    expect(searchContainer.querySelector('.aura-input-clear')).not.toBeNull();
    expect(
      searchContainer.querySelector('.aura-input-search-btn'),
    ).not.toBeNull();
  });

  it('点击清除按钮后应自动回焦 input', () => {
    const { container } = render(<Input allowClear defaultValue="hello" />);
    const input = container.querySelector('input') as HTMLInputElement;
    const clearBtn = container.querySelector('.aura-input-clear')!;
    fireEvent.click(clearBtn);
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
  });

  it('应接入 FormDisabledContext 与 FormItemStatusContext 并设置 aria-invalid', () => {
    const { container } = render(
      <FormDisabledContext.Provider value={true}>
        <FormItemStatusContext.Provider
          value={{ status: 'error', isFormItemInput: true }}
        >
          <Input placeholder="联动状态" />
        </FormItemStatusContext.Provider>
      </FormDisabledContext.Provider>,
    );
    const wrapper = container.querySelector('.aura-input')!;
    const input = container.querySelector('input')!;
    expect(wrapper.classList.contains('aura-input-disabled')).toBe(true);
    expect(wrapper.classList.contains('aura-input-error')).toBe(true);
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('Input.TextArea 应正常挂载并渲染 textarea', () => {
    const { container } = render(<Input.TextArea placeholder="多行输入" />);
    expect(container.querySelector('textarea')).not.toBeNull();
    expect(Input.TextArea.displayName).toBe('Textarea');
  });
});
