import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import React from 'react';
import { Radio, RadioGroup, RadioButton } from './index';
import { FormDisabledContext } from '../form/disabledContext';

describe('Radio', () => {
  // 基础渲染
  it('should render with children', () => {
    render(<Radio>选项 A</Radio>);
    expect(screen.getByText('选项 A')).toBeDefined();
  });

  // className 包含 aura-radio
  it('should have aura-radio base class', () => {
    const { container } = render(<Radio>选项</Radio>);
    const label = container.querySelector('label');
    expect(label?.classList.contains('aura-radio')).toBe(true);
  });

  // size 属性生成正确的 className
  it('should apply size class', () => {
    const { container } = render(<Radio size="lg">大号</Radio>);
    const label = container.querySelector('label');
    expect(label?.classList.contains('aura-radio-lg')).toBe(true);
  });

  // 选中状态
  it('should apply checked class', () => {
    const { container } = render(<Radio checked>已选</Radio>);
    const label = container.querySelector('label');
    expect(label?.classList.contains('aura-radio-checked')).toBe(true);
  });

  // 禁用状态
  it('should apply disabled class', () => {
    const { container } = render(<Radio disabled>禁用</Radio>);
    const label = container.querySelector('label');
    expect(label?.classList.contains('aura-radio-disabled')).toBe(true);

    const input = container.querySelector('input');
    expect(input?.disabled).toBe(true);
  });

  // 点击触发 onChange
  it('should handle onChange', () => {
    const onChange = vi.fn();
    render(<Radio onChange={onChange}>可点击</Radio>);
    fireEvent.click(screen.getByText('可点击'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  // forwardRef 支持
  it('should forward ref to input', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<Radio ref={ref}>Ref</Radio>);
    expect(ref.current).not.toBeNull();
    expect(ref.current?.type).toBe('radio');
  });
});

describe('RadioGroup', () => {
  const options = [
    { label: '苹果', value: 'apple' },
    { label: '香蕉', value: 'banana' },
    { label: '橘子', value: 'orange', disabled: true },
  ];

  // 渲染选项
  it('should render all options', () => {
    render(<RadioGroup options={options} />);
    expect(screen.getByText('苹果')).toBeDefined();
    expect(screen.getByText('香蕉')).toBeDefined();
    expect(screen.getByText('橘子')).toBeDefined();
  });

  // 受控值正确标记选中
  it('should mark the selected option as checked', () => {
    const { container } = render(
      <RadioGroup options={options} value="apple" />,
    );
    const labels = container.querySelectorAll('label');
    expect(labels[0].classList.contains('aura-radio-checked')).toBe(true);
    expect(labels[1].classList.contains('aura-radio-checked')).toBe(false);
  });

  // 点击触发 onChange
  it('should call onChange when clicking an option', () => {
    const onChange = vi.fn();
    render(<RadioGroup options={options} value="apple" onChange={onChange} />);

    // 选中香蕉
    fireEvent.click(screen.getByText('香蕉'));
    expect(onChange).toHaveBeenCalledWith('banana');
  });

  // 点击已选中项不再重复触发 onChange
  it('should not fire duplicate onChange when clicking already selected option', () => {
    const onChange = vi.fn();
    render(<RadioGroup options={options} value="apple" onChange={onChange} />);

    fireEvent.click(screen.getByText('苹果'));
    expect(onChange).not.toHaveBeenCalled();
  });

  // 方向 class
  it('should apply direction class', () => {
    const { container } = render(
      <RadioGroup options={options} direction="vertical" />,
    );
    const group = container.querySelector('.aura-radio-group');
    expect(group?.classList.contains('aura-radio-group-vertical')).toBe(true);
  });

  // 禁用选项
  it('should disable individual option', () => {
    render(<RadioGroup options={options} value="" />);
    const orangeLabel = screen.getByText('橘子').closest('label')!;
    expect(orangeLabel.classList.contains('aura-radio-disabled')).toBe(true);
  });

  // 整组禁用
  it('should disable all options when group is disabled', () => {
    const { container } = render(<RadioGroup options={options} disabled />);
    const labels = container.querySelectorAll('label');
    labels.forEach((label) => {
      expect(label.classList.contains('aura-radio-disabled')).toBe(true);
    });
  });

  it('单用 Radio 应支持非受控 defaultChecked 与点击切换', () => {
    const onChange = vi.fn();
    const { container } = render(
      <div>
        <Radio defaultChecked>默认选中</Radio>
        <Radio onChange={onChange}>未选</Radio>
      </div>,
    );
    const inputs = container.querySelectorAll('input');
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    fireEvent.click(inputs[1]);
    expect(inputs[1].checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('Radio.Group 应具备 role="radiogroup" 与自动兜底 name，支持 children、optionType="button" 与 Radio.Button', () => {
    const onChange = vi.fn();
    const { container, getByRole } = render(
      <Radio.Group defaultValue="a" buttonStyle="solid" onChange={onChange}>
        <Radio.Button value="a">按钮A</Radio.Button>
        <RadioButton value="b">按钮B</RadioButton>
      </Radio.Group>,
    );
    const group = getByRole('radiogroup');
    expect(group.classList.contains('aura-radio-group-solid')).toBe(true);
    const inputs = container.querySelectorAll('input');
    expect(inputs[0].name).toBeTruthy();
    expect(inputs[0].name).toBe(inputs[1].name);
    expect(inputs[0].checked).toBe(true);

    fireEvent.click(screen.getByText('按钮B'));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(inputs[1].checked).toBe(true);

    const { container: optBtnContainer } = render(
      <RadioGroup
        optionType="button"
        buttonStyle="outline"
        options={[
          { label: '日', value: 'day' },
          { label: '月', value: 'month' },
        ]}
        defaultValue="day"
      />,
    );
    expect(optBtnContainer.querySelectorAll('.aura-radio-button').length).toBe(
      2,
    );
  });

  it('应接入 FormDisabledContext 级联禁用', () => {
    const { container } = render(
      <FormDisabledContext.Provider value={true}>
        <Radio.Group options={options} />
      </FormDisabledContext.Provider>,
    );
    const inputs = container.querySelectorAll('input');
    inputs.forEach((input) => {
      expect(input.disabled).toBe(true);
    });
  });
});
