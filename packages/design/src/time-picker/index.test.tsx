import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, within } from '@testing-library/react';
import React, { createRef } from 'react';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';
import { TimePicker } from './index';
import {
  formatTimeValue,
  generate12HourOptions,
  generateStepOptions,
  isTimeDisabled,
  parseTimeString,
  to12Hour,
  to24Hour,
} from './utils';

describe('time-picker utils', () => {
  it('should parse and format 24h and 12h time strings accurately', () => {
    expect(parseTimeString('14:30:05', 'HH:mm:ss')).toEqual({
      hour: 14,
      minute: 30,
      second: 5,
    });
    expect(parseTimeString('09:15', 'HH:mm')).toEqual({
      hour: 9,
      minute: 15,
      second: 0,
    });
    expect(parseTimeString('12:05:30 AM', 'hh:mm:ss A', true)).toEqual({
      hour: 0,
      minute: 5,
      second: 30,
    });
    expect(parseTimeString('02:45:00 PM', 'hh:mm:ss A', true)).toEqual({
      hour: 14,
      minute: 45,
      second: 0,
    });

    expect(
      formatTimeValue({ hour: 14, minute: 5, second: 9 }, 'HH:mm:ss'),
    ).toBe('14:05:09');
    expect(formatTimeValue({ hour: 14, minute: 5, second: 9 }, 'HH:mm')).toBe(
      '14:05',
    );
    expect(
      formatTimeValue({ hour: 0, minute: 5, second: 9 }, 'hh:mm:ss A', true),
    ).toBe('12:05:09 AM');
    expect(
      formatTimeValue({ hour: 15, minute: 8, second: 0 }, 'h:m:s a', true),
    ).toBe('3:8:0 pm');
    expect(formatTimeValue(null, 'HH:mm:ss')).toBe('');
  });

  it('should convert between 12h and 24h cleanly and reject invalid inputs', () => {
    expect(to12Hour(0)).toEqual({ hour12: 12, period: 'AM' });
    expect(to12Hour(12)).toEqual({ hour12: 12, period: 'PM' });
    expect(to24Hour(12, 'AM')).toBe(0);
    expect(to24Hour(12, 'PM')).toBe(12);
    expect(to24Hour(3, 'PM')).toBe(15);

    expect(parseTimeString('', 'HH:mm:ss')).toBeNull();
    expect(parseTimeString(null, 'HH:mm:ss')).toBeNull();
    expect(parseTimeString('25:00:00', 'HH:mm:ss')).toBeNull();
    expect(parseTimeString('12:60:00', 'HH:mm:ss')).toBeNull();
    expect(parseTimeString('13:00:00 PM', 'hh:mm:ss A', true)).toBeNull();
    expect(parseTimeString('invalid', 'HH:mm:ss')).toBeNull();
  });

  it('should generate step options and evaluate disabledTime', () => {
    expect(generateStepOptions(60, 15)).toEqual([0, 15, 30, 45]);
    expect(generateStepOptions(24, 0).length).toBe(24);
    expect(generate12HourOptions(3)).toEqual([12, 3, 6, 9]);

    const disabledTime = () => ({
      disabledHours: () => [0, 1],
      disabledMinutes: (h: number) => (h === 10 ? [30] : []),
      disabledSeconds: (h: number, m: number) =>
        h === 10 && m === 15 ? [45] : [],
    });
    expect(
      isTimeDisabled({ hour: 1, minute: 0, second: 0 }, disabledTime),
    ).toBe(true);
    expect(
      isTimeDisabled({ hour: 10, minute: 30, second: 0 }, disabledTime),
    ).toBe(true);
    expect(
      isTimeDisabled({ hour: 10, minute: 15, second: 45 }, disabledTime),
    ).toBe(true);
    expect(
      isTimeDisabled({ hour: 10, minute: 15, second: 0 }, disabledTime),
    ).toBe(false);
  });
});

describe('TimePicker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('should open portal panel, select hour/minute/second and confirm', () => {
    const handleChange = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimePicker aria-label="预约时间" onChange={handleChange} />,
    );

    const input = getByRole('textbox', {
      name: '预约时间',
    }) as HTMLInputElement;
    expect(input.placeholder).toBe('请选择时间');
    expect(queryByRole('dialog')).toBeNull();

    fireEvent.click(input);
    const dialog = getByRole('dialog', { name: '选择时间' });
    expect(dialog).toBeDefined();

    const hourList = within(dialog).getByRole('listbox', { name: '时' });
    const minList = within(dialog).getByRole('listbox', { name: '分' });
    const secList = within(dialog).getByRole('listbox', { name: '秒' });

    fireEvent.click(within(hourList).getByRole('option', { name: '14' }));
    fireEvent.click(within(minList).getByRole('option', { name: '30' }));
    fireEvent.click(within(secList).getByRole('option', { name: '15' }));

    expect(input.value).toBe('14:30:15');
    expect(handleChange).toHaveBeenLastCalledWith('14:30:15');

    fireEvent.click(within(dialog).getByRole('button', { name: '确定' }));
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support controlled value, allowClear and showNow', () => {
    const handleChange = vi.fn();
    const { getByRole, rerender } = render(
      <TimePicker
        aria-label="受控时间"
        value="08:45:00"
        onChange={handleChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '受控时间',
    }) as HTMLInputElement;
    expect(input.value).toBe('08:45:00');

    // 点击清除按钮
    fireEvent.click(getByRole('button', { name: '清除时间' }));
    expect(handleChange).toHaveBeenCalledWith(null);
    // 受控模式不自改展示值
    expect(input.value).toBe('08:45:00');

    rerender(
      <TimePicker aria-label="受控时间" value={null} onChange={handleChange} />,
    );
    expect(input.value).toBe('');

    // 打开面板并点击「此刻」
    fireEvent.click(input);
    const dialog = getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '此刻' }));
    expect(handleChange).toHaveBeenLastCalledWith(
      expect.stringMatching(/^\d{2}:\d{2}:\d{2}$/),
    );
  });

  it('should support HH:mm format, 12-hour mode, steps and disabledTime', () => {
    const handleChange = vi.fn();
    const { getByRole, rerender } = render(
      <TimePicker
        aria-label="会议时间"
        format="HH:mm"
        hourStep={2}
        minuteStep={15}
        disabledTime={() => ({
          disabledHours: () => [0, 2],
          disabledMinutes: () => [45],
        })}
        onChange={handleChange}
      />,
    );

    fireEvent.click(getByRole('textbox', { name: '会议时间' }));
    const dialog = getByRole('dialog');
    expect(within(dialog).queryByRole('listbox', { name: '秒' })).toBeNull();

    const hourList = within(dialog).getByRole('listbox', { name: '时' });
    const disabledHourBtn = within(hourList).getByRole('option', {
      name: '02',
    }) as HTMLButtonElement;
    expect(disabledHourBtn.disabled).toBe(true);
    fireEvent.click(disabledHourBtn);
    expect(handleChange).not.toHaveBeenCalled();

    fireEvent.click(within(hourList).getByRole('option', { name: '10' }));
    const minList = within(dialog).getByRole('listbox', { name: '分' });
    expect(within(minList).getAllByRole('option').length).toBe(4);
    expect(
      (within(minList).getByRole('option', { name: '45' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    fireEvent.click(within(minList).getByRole('option', { name: '30' }));
    expect(handleChange).toHaveBeenLastCalledWith('10:30');

    // 切换 12 小时制
    rerender(
      <TimePicker
        aria-label="会议时间"
        use12Hours
        defaultValue="02:15:00 PM"
        onChange={handleChange}
      />,
    );
    const periodList = within(getByRole('dialog')).getByRole('listbox', {
      name: 'AM/PM',
    });
    fireEvent.click(within(periodList).getByRole('option', { name: 'PM' }));
    expect(handleChange).toHaveBeenLastCalledWith(expect.stringMatching(/PM$/));
  });

  it('should integrate ConfigProvider size/locale/popupContainer, FormDisabledContext and FormItemStatusContext', () => {
    const ref = createRef<HTMLInputElement>();
    const customContainer = document.createElement('div');
    document.body.appendChild(customContainer);

    const { container, getByRole } = render(
      <ConfigProvider
        size="lg"
        locale={enUS}
        getPopupContainer={() => customContainer}
      >
        <FormItemStatusContext.Provider value={{ status: 'error' }}>
          <TimePicker ref={ref} aria-label="Meeting Time" />
        </FormItemStatusContext.Provider>
      </ConfigProvider>,
    );

    const root = container.querySelector('.aura-time-picker') as HTMLDivElement;
    expect(root.classList.contains('aura-time-picker-lg')).toBe(true);
    expect(root.classList.contains('aura-time-picker-error')).toBe(true);

    const input = getByRole('textbox', {
      name: 'Meeting Time',
    }) as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.placeholder).toBe('Select time');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    fireEvent.click(input);
    const dialog = customContainer.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-label')).toBe('Select time');

    document.body.removeChild(customContainer);
  });

  it('should support controlled open, typing submission, Escape and outside click close', () => {
    const handleOpenChange = vi.fn();
    const handleChange = vi.fn();

    const { getByRole, queryByRole } = render(
      <div>
        <TimePicker
          aria-label="键入时间"
          onOpenChange={handleOpenChange}
          onChange={handleChange}
        />
        <button type="button">外部区域</button>
      </div>,
    );

    const input = getByRole('textbox', {
      name: '键入时间',
    }) as HTMLInputElement;
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(getByRole('dialog')).toBeDefined();
    expect(handleOpenChange).toHaveBeenCalledWith(true);

    fireEvent.change(input, { target: { value: '16:20:30' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith('16:20:30');
    expect(queryByRole('dialog')).toBeNull();

    // 重新打开后点击外部关闭
    fireEvent.click(input);
    expect(getByRole('dialog')).toBeDefined();
    fireEvent.mouseDown(getByRole('button', { name: '外部区域' }));
    expect(queryByRole('dialog')).toBeNull();

    // 重新打开后按 Escape 关闭
    fireEvent.click(input);
    expect(getByRole('dialog')).toBeDefined();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(queryByRole('dialog')).toBeNull();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should respect disabled, FormDisabledContext and readOnly states', () => {
    const handleOpenChange = vi.fn();
    const { getByRole, queryByRole, rerender } = render(
      <FormDisabledContext.Provider value={true}>
        <TimePicker aria-label="禁用时间" onOpenChange={handleOpenChange} />
      </FormDisabledContext.Provider>,
    );

    const input = getByRole('textbox', {
      name: '禁用时间',
    }) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    fireEvent.click(input);
    expect(queryByRole('dialog')).toBeNull();
    expect(handleOpenChange).not.toHaveBeenCalled();

    rerender(
      <TimePicker
        aria-label="只读时间"
        defaultValue="10:00:00"
        readOnly
        onOpenChange={handleOpenChange}
      />,
    );
    const readOnlyInput = getByRole('textbox', {
      name: '只读时间',
    }) as HTMLInputElement;
    expect(readOnlyInput.readOnly).toBe(true);
    fireEvent.click(readOnlyInput);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support controlled open prop and showNow=false', () => {
    const handleOpenChange = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimePicker
        aria-label="受控弹层"
        open={true}
        showNow={false}
        onOpenChange={handleOpenChange}
      />,
    );

    const dialog = getByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: '此刻' })).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: '确定' }));
    expect(handleOpenChange).toHaveBeenCalledWith(false);
    // 受控 open=true 时仍保持展示，由外部决定关闭
    expect(queryByRole('dialog')).not.toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should recover gracefully on invalid manual text input and invalid defaultValue', () => {
    const handleChange = vi.fn();
    const { getByRole } = render(
      <TimePicker
        aria-label="容错时间"
        defaultValue="invalid-time"
        onChange={handleChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '容错时间',
    }) as HTMLInputElement;
    expect(input.value).toBe('');

    fireEvent.change(input, { target: { value: '99:99:99' } });
    fireEvent.blur(input);
    expect(input.value).toBe('');
    expect(handleChange).not.toHaveBeenCalled();
  });
});
