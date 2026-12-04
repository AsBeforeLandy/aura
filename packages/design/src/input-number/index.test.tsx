import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { InputNumber } from './index';
import {
  addNumbers,
  clampNumber,
  formatNumberValue,
  getDecimalPlaces,
  parseNumberText,
  resolveSafeStep,
  roundToPrecision,
} from './utils';
import { LocaleProvider, enUS } from '../locale';
import { ConfigProvider } from '../config-provider';
import { FormItemStatusContext } from '../form/statusContext';

describe('InputNumber utils', () => {
  it('should handle floating-point addition without precision drift', () => {
    expect(addNumbers(0.1, 0.2)).toBe(0.3);
    expect(addNumbers(0.3, -0.1)).toBe(0.2);
    expect(addNumbers(-0.1, 0.1)).toBe(0);
    expect(Object.is(addNumbers(-0.1, 0.1), -0)).toBe(false);
    expect(roundToPrecision(1.005, 2)).toBe(1.01);
    expect(getDecimalPlaces(1e-7)).toBe(7);
    expect(getDecimalPlaces(Infinity)).toBe(0);
    expect(resolveSafeStep(0)).toBe(1);
    expect(resolveSafeStep(-2)).toBe(1);
    expect(resolveSafeStep(0.5)).toBe(0.5);
  });

  it('should clamp, format and parse edge values safely', () => {
    expect(clampNumber(15, 0, 10)).toBe(10);
    expect(clampNumber(-5, 0, 10)).toBe(0);
    expect(formatNumberValue(1.2, 2)).toBe('1.20');
    expect(formatNumberValue(null, 2)).toBe('');
    expect(parseNumberText('')).toEqual({
      empty: true,
      valid: true,
      value: null,
    });
    expect(parseNumberText('abc')).toEqual({
      empty: false,
      valid: false,
      value: null,
    });
    expect(parseNumberText('12.5')).toEqual({
      empty: false,
      valid: true,
      value: 12.5,
    });
  });
});

describe('InputNumber', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render spinbutton with default props and forward ref', () => {
    const ref = React.createRef<HTMLInputElement>();
    const { getByRole, container } = render(
      <InputNumber
        ref={ref}
        defaultValue={5}
        min={0}
        max={10}
        placeholder="请输入数字"
        aria-label="数量"
        className="custom-num"
        style={{ width: 200 }}
      />,
    );

    const input = getByRole('spinbutton', { name: '数量' }) as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.value).toBe('5');
    expect(input.getAttribute('aria-valuenow')).toBe('5');
    expect(input.getAttribute('aria-valuemin')).toBe('0');
    expect(input.getAttribute('aria-valuemax')).toBe('10');
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(
      container.querySelector('.aura-input-number.custom-num'),
    ).not.toBeNull();
  });

  it('should increment and decrement via step buttons with exact float math', () => {
    const onChange = vi.fn();
    const onStep = vi.fn();
    const { getByRole } = render(
      <InputNumber
        aria-label="小数"
        defaultValue={0.1}
        step={0.2}
        onChange={onChange}
        onStep={onStep}
      />,
    );

    const input = getByRole('spinbutton') as HTMLInputElement;
    const upBtn = getByRole('button', { name: '增加数值' });
    const downBtn = getByRole('button', { name: '减少数值' });
    expect(upBtn.getAttribute('tabindex')).toBe('-1');

    fireEvent.click(upBtn);
    expect(input.value).toBe('0.3');
    expect(onChange).toHaveBeenLastCalledWith(0.3);
    expect(onStep).toHaveBeenLastCalledWith(0.3, { offset: 0.2, type: 'up' });

    fireEvent.click(downBtn);
    expect(input.value).toBe('0.1');
    expect(onStep).toHaveBeenLastCalledWith(0.1, { offset: 0.2, type: 'down' });
  });

  it('should support ArrowUp and ArrowDown when keyboard is enabled', () => {
    const onChange = vi.fn();
    const { getByRole, rerender } = render(
      <InputNumber
        aria-label="键盘"
        defaultValue={2}
        step={3}
        onChange={onChange}
      />,
    );
    const input = getByRole('spinbutton') as HTMLInputElement;

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('5');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('2');

    // keyboard={false} 禁用方向键步进
    rerender(
      <InputNumber
        aria-label="键盘"
        value={2}
        step={3}
        keyboard={false}
        onChange={onChange}
      />,
    );
    onChange.mockClear();
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should support formatter, parser, prefix, suffix, status and precision', () => {
    const onChange = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const { getByRole, getByText, container } = render(
      <InputNumber
        aria-label="金额"
        defaultValue={1200}
        precision={2}
        prefix="¥"
        suffix="元"
        status="error"
        formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
        parser={(v) => (v ?? '').replace(/,/g, '')}
        onChange={onChange}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
    );

    const input = getByRole('spinbutton') as HTMLInputElement;
    expect(input.value).toBe('1,200.00');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(getByText('¥')).toBeDefined();
    expect(getByText('元')).toBeDefined();
    expect(container.querySelector('.aura-input-number-error')).not.toBeNull();

    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
    fireEvent.change(input, { target: { value: '2,345.678' } });
    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(2345.68);
    expect(input.value).toBe('2,345.68');
  });

  it('should respect controlled value and switch control labels with LocaleProvider', () => {
    const onChange = vi.fn();
    const { getByRole, rerender } = render(
      <LocaleProvider locale={enUS}>
        <InputNumber aria-label="Amount" value={5} onChange={onChange} />
      </LocaleProvider>,
    );

    const upBtn = getByRole('button', { name: 'Increase value' });
    const downBtn = getByRole('button', { name: 'Decrease value' });
    expect(upBtn).toBeDefined();
    expect(downBtn).toBeDefined();

    fireEvent.click(upBtn);
    expect(onChange).toHaveBeenCalledWith(6);
    // 受控模式未改 prop 时值不变
    expect((getByRole('spinbutton') as HTMLInputElement).value).toBe('5');

    rerender(
      <LocaleProvider locale={enUS}>
        <InputNumber aria-label="Amount" value={6} onChange={onChange} />
      </LocaleProvider>,
    );
    expect((getByRole('spinbutton') as HTMLInputElement).value).toBe('6');
  });

  it('should inherit default size from ConfigProvider', () => {
    const { container } = render(
      <ConfigProvider size="lg">
        <InputNumber aria-label="尺寸继承" defaultValue={1} />
      </ConfigProvider>,
    );
    expect(container.querySelector('.aura-input-number-lg')).not.toBeNull();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should disable step buttons at min/max and clamp on blur', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <InputNumber
        aria-label="范围"
        defaultValue={0}
        min={0}
        max={10}
        onChange={onChange}
      />,
    );

    const input = getByRole('spinbutton') as HTMLInputElement;
    const upBtn = getByRole('button', { name: '增加数值' });
    const downBtn = getByRole('button', { name: '减少数值' });
    expect(downBtn.hasAttribute('disabled')).toBe(true);
    expect(upBtn.hasAttribute('disabled')).toBe(false);

    // 越界输入在 blur 时夹紧到 max
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.blur(input);
    expect(input.value).toBe('10');
    expect(onChange).toHaveBeenLastCalledWith(10);
    expect(upBtn.hasAttribute('disabled')).toBe(true);
  });

  it('should emit null when cleared and step from 0 when empty', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <InputNumber aria-label="清空" defaultValue={3} onChange={onChange} />,
    );
    const input = getByRole('spinbutton') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(null);
    fireEvent.blur(input);
    expect(input.value).toBe('');

    fireEvent.click(getByRole('button', { name: '增加数值' }));
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(input.value).toBe('1');
  });

  it('should hide controls when controls={false} and block interaction when disabled or readOnly', () => {
    const onChange = vi.fn();
    const { queryByRole, rerender, getByRole } = render(
      <InputNumber aria-label="无步进" controls={false} defaultValue={1} />,
    );
    expect(queryByRole('button', { name: '增加数值' })).toBeNull();

    rerender(
      <InputNumber
        aria-label="禁用"
        disabled
        defaultValue={1}
        onChange={onChange}
      />,
    );
    expect(
      getByRole('button', { name: '增加数值' }).hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.keyDown(getByRole('spinbutton'), { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();

    rerender(
      <InputNumber
        aria-label="只读"
        readOnly
        defaultValue={1}
        onChange={onChange}
      />,
    );
    fireEvent.keyDown(getByRole('spinbutton'), { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should revert invalid text on blur without emitting NaN', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <InputNumber
        aria-label="非法输入"
        defaultValue={8}
        onChange={onChange}
      />,
    );

    const input = getByRole('spinbutton') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'not-a-number' } });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('8');
  });

  it('should safely handle NaN value and invalid step', () => {
    expect(() =>
      render(<InputNumber aria-label="异常值" value={Number.NaN} step={-1} />),
    ).not.toThrow();
  });

  it('should inherit status from FormItemStatusContext and support variant, addons and changeOnWheel', () => {
    const onChange = vi.fn();
    const { container, getByRole, getByText } = render(
      <FormItemStatusContext.Provider
        value={{ status: 'error', isFormItemInput: true }}
      >
        <InputNumber
          aria-label="价格"
          defaultValue={10}
          variant="filled"
          addonBefore="¥"
          addonAfter="RMB"
          changeOnWheel
          onChange={onChange}
        />
      </FormItemStatusContext.Provider>,
    );

    expect(
      container.querySelector('.aura-input-number-group-wrapper'),
    ).not.toBeNull();
    expect(getByText('¥')).toBeDefined();
    expect(getByText('RMB')).toBeDefined();
    const inner = container.querySelector('.aura-input-number')!;
    expect(inner.classList.contains('aura-input-number-filled')).toBe(true);
    expect(inner.classList.contains('aura-input-number-error')).toBe(true);

    const input = getByRole('spinbutton') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');

    fireEvent.wheel(input, { deltaY: -100 });
    expect(onChange).toHaveBeenLastCalledWith(11);
    fireEvent.wheel(input, { deltaY: 100 });
    expect(onChange).toHaveBeenLastCalledWith(10);
  });
});
