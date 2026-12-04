import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { Segmented } from './index';
import { ConfigProvider } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';

describe('Segmented', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render string and number options and select first option by default', () => {
    const { getByRole, getAllByRole } = render(
      <Segmented aria-label="周期" options={['日', '周', 30]} />,
    );
    const group = getByRole('radiogroup', { name: '周期' });
    expect(group.classList.contains('aura-segmented')).toBe(true);
    expect(group.classList.contains('aura-segmented-md')).toBe(true);

    const radios = getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(radios[1].getAttribute('aria-checked')).toBe('false');
    expect(radios[2].textContent).toBe('30');
  });

  it('should switch selection in uncontrolled mode and invoke onChange', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <Segmented
        aria-label="视图"
        options={['列表', '看板', '日历']}
        defaultValue="看板"
        onChange={onChange}
      />,
    );

    const kanban = getByRole('radio', { name: '看板' });
    const calendar = getByRole('radio', { name: '日历' });
    expect(kanban.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(calendar);
    expect(onChange).toHaveBeenCalledWith('日历');
    expect(calendar.getAttribute('aria-checked')).toBe('true');
    expect(kanban.getAttribute('aria-checked')).toBe('false');

    // 点击已选中项不重复触发 onChange
    fireEvent.click(calendar);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('should respect controlled value without mutating internal state', () => {
    const onChange = vi.fn();
    const { getByRole, rerender } = render(
      <Segmented
        aria-label="受控"
        options={['A', 'B']}
        value="A"
        onChange={onChange}
      />,
    );

    const optA = getByRole('radio', { name: 'A' });
    const optB = getByRole('radio', { name: 'B' });
    fireEvent.click(optB);
    expect(onChange).toHaveBeenCalledWith('B');
    // 受控模式未更新 prop 时维持原选中态
    expect(optA.getAttribute('aria-checked')).toBe('true');

    rerender(
      <Segmented
        aria-label="受控"
        options={['A', 'B']}
        value="B"
        onChange={onChange}
      />,
    );
    expect(optB.getAttribute('aria-checked')).toBe('true');
  });

  it('should render icon, custom option className, block, size, name and forward ref', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container, getByTestId } = render(
      <Segmented
        ref={ref}
        aria-label="模式"
        size="lg"
        block
        name="viewMode"
        className="custom-seg"
        style={{ marginTop: 8 }}
        options={[
          {
            label: '列表',
            value: 'list',
            icon: <span data-testid="icon-list">I</span>,
            className: 'custom-opt',
          },
          { label: '网格', value: 'grid' },
        ]}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current?.classList.contains('aura-segmented-lg')).toBe(true);
    expect(ref.current?.classList.contains('aura-segmented-block')).toBe(true);
    expect(ref.current?.classList.contains('custom-seg')).toBe(true);
    expect(getByTestId('icon-list')).toBeDefined();
    expect(container.querySelector('.custom-opt')).not.toBeNull();

    const hidden = container.querySelector(
      'input[type="hidden"][name="viewMode"]',
    ) as HTMLInputElement;
    expect(hidden).not.toBeNull();
    expect(hidden.value).toBe('list');
  });

  it('should inherit default size from ConfigProvider', () => {
    const { container } = render(
      <ConfigProvider size="sm">
        <Segmented aria-label="尺寸继承" options={['A', 'B']} />
      </ConfigProvider>,
    );
    expect(container.querySelector('.aura-segmented-sm')).not.toBeNull();
  });

  // ── 边界与键盘无障碍 ──────────────────────────────
  it('should navigate via ArrowLeft, ArrowRight, Home, End while skipping disabled options', () => {
    const onChange = vi.fn();
    const { getAllByRole } = render(
      <Segmented
        aria-label="键盘切换"
        options={[
          { label: '第一项', value: 'a' },
          { label: '禁用项', value: 'b', disabled: true },
          { label: '第三项', value: 'c' },
          { label: '第四项', value: 'd' },
        ]}
        defaultValue="a"
        onChange={onChange}
      />,
    );

    const radios = getAllByRole('radio');
    expect(radios[0].getAttribute('tabindex')).toBe('0');
    expect(radios[1].hasAttribute('disabled')).toBe(true);

    // ArrowRight 跳过禁用的 'b' 直接到 'c'
    fireEvent.keyDown(radios[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('c');
    expect(document.activeElement).toBe(radios[2]);

    // End 跳到最后一个可用项 'd'
    fireEvent.keyDown(radios[2], { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('d');
    expect(document.activeElement).toBe(radios[3]);

    // ArrowRight 循环回第一项 'a'
    fireEvent.keyDown(radios[3], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('a');

    // ArrowLeft 循环到 'd'
    fireEvent.keyDown(radios[0], { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('d');

    // Home 跳回第一项 'a'
    fireEvent.keyDown(radios[3], { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('a');
  });

  it('should block interaction when option or whole group is disabled', () => {
    const onChange = vi.fn();
    const { getAllByRole, rerender } = render(
      <Segmented
        aria-label="单项禁用"
        options={[
          { label: 'A', value: 'a' },
          { label: 'B', value: 'b', disabled: true },
        ]}
        onChange={onChange}
      />,
    );

    fireEvent.click(getAllByRole('radio')[1]);
    expect(onChange).not.toHaveBeenCalled();

    rerender(
      <Segmented
        aria-label="整组禁用"
        disabled
        options={['A', 'B']}
        onChange={onChange}
      />,
    );
    const radios = getAllByRole('radio');
    fireEvent.click(radios[1]);
    fireEvent.keyDown(radios[0], { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should safely handle empty or all-disabled options without crashing', () => {
    const { container } = render(
      <Segmented aria-label="空选项" options={[]} />,
    );
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(0);

    const { getAllByRole } = render(
      <Segmented
        aria-label="全禁用"
        options={[
          { label: 'A', value: 'a', disabled: true },
          { label: 'B', value: 'b', disabled: true },
        ]}
      />,
    );
    expect(() =>
      fireEvent.keyDown(getAllByRole('radio')[0], { key: 'ArrowRight' }),
    ).not.toThrow();
    expect(() =>
      render(<Segmented aria-label="非法" options={null as never} />),
    ).not.toThrow();
  });

  it('should support vertical mode and inherit FormDisabledContext', () => {
    const onChange = vi.fn();
    const { getByRole, getAllByRole } = render(
      <FormDisabledContext.Provider value={true}>
        <Segmented
          aria-label="垂直禁用"
          vertical
          options={['A', 'B']}
          onChange={onChange}
        />
      </FormDisabledContext.Provider>,
    );
    const group = getByRole('radiogroup', { name: '垂直禁用' });
    expect(group.classList.contains('aura-segmented-vertical')).toBe(true);
    expect(group.getAttribute('aria-orientation')).toBe('vertical');
    expect(group.classList.contains('aura-segmented-disabled')).toBe(true);

    fireEvent.click(getAllByRole('radio')[1]);
    expect(onChange).not.toHaveBeenCalled();
  });
});
