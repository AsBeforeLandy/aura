import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { LocaleProvider, enUS } from '../locale';
import { DatePicker } from './index';
import {
  buildCalendarGrid,
  compareDay,
  formatDate,
  isDateDisabled,
  isSameDay,
  isValidDate,
  normalizeDateValue,
  parseDateByFormat,
  shiftViewMonth,
} from './utils';

describe('date-picker/utils 纯函数', () => {
  it('formatDate 与 parseDateByFormat 应准确格式化并拒绝非法日期', () => {
    const d = new Date(2026, 4, 9); // 2026-05-09
    expect(formatDate(d)).toBe('2026-05-09');
    expect(formatDate(d, 'YYYY/MM/DD')).toBe('2026/05/09');
    expect(formatDate(d, 'DD-MM-YYYY')).toBe('09-05-2026');
    expect(formatDate(null)).toBe('');
    expect(formatDate(new Date('invalid'))).toBe('');

    const parsed = parseDateByFormat('2026/05/09', 'YYYY/MM/DD');
    expect(parsed).not.toBeNull();
    expect(formatDate(parsed)).toBe('2026-05-09');

    // 闰年与溢出日期校验
    expect(parseDateByFormat('2024-02-29')).not.toBeNull();
    expect(parseDateByFormat('2026-02-29')).toBeNull();
    expect(parseDateByFormat('2026-02-31')).toBeNull();
    expect(parseDateByFormat('2026-13-01')).toBeNull();
    expect(parseDateByFormat('not-a-date')).toBeNull();
    expect(parseDateByFormat('2026-05-09', 'NO_TOKENS')).toBeNull();
  });

  it('normalizeDateValue、compareDay、isSameDay 与 isDateDisabled 应正确工作', () => {
    expect(isValidDate(new Date(2026, 0, 1))).toBe(true);
    expect(isValidDate(new Date('bad'))).toBe(false);
    expect(isValidDate('2026-01-01')).toBe(false);

    expect(normalizeDateValue(null)).toBeNull();
    expect(normalizeDateValue('')).toBeNull();
    expect(normalizeDateValue(new Date('invalid'))).toBeNull();
    expect(normalizeDateValue('2026-05-10', 'YYYY/MM/DD')).not.toBeNull();
    expect(normalizeDateValue(12345 as unknown as string)).toBeNull();

    const d1 = new Date(2026, 4, 10, 23, 59);
    const d2 = new Date(2026, 4, 10, 1, 0);
    const d3 = new Date(2026, 4, 12);
    expect(isSameDay(d1, d2)).toBe(true);
    expect(isSameDay(d1, d3)).toBe(false);
    expect(isSameDay(d1, null)).toBe(false);
    expect(compareDay(d1, d3)).toBeLessThan(0);

    expect(
      isDateDisabled(new Date(2026, 4, 4), {
        minDate: new Date(2026, 4, 5),
        maxDate: new Date(2026, 4, 20),
      }),
    ).toBe(true);
    expect(
      isDateDisabled(new Date(2026, 4, 21), {
        minDate: new Date(2026, 4, 5),
        maxDate: new Date(2026, 4, 20),
      }),
    ).toBe(true);
    expect(
      isDateDisabled(new Date(2026, 4, 10), {
        disabledDate: (d) => d.getDate() === 10,
      }),
    ).toBe(true);
    expect(
      isDateDisabled(new Date(2026, 4, 11), {
        minDate: new Date(2026, 4, 5),
        maxDate: new Date(2026, 4, 20),
      }),
    ).toBe(false);
  });

  it('buildCalendarGrid 与 shiftViewMonth 应生成固定 42 格并正确跨年', () => {
    const today = new Date(2026, 4, 15);
    const grid = buildCalendarGrid(2026, 4, today);
    expect(grid).toHaveLength(42);
    expect(grid.filter((c) => c.isCurrentMonth)).toHaveLength(31);
    expect(grid.filter((c) => c.isToday)).toHaveLength(1);
    expect(grid.find((c) => c.isToday)?.key).toBe('2026-05-15');

    expect(shiftViewMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftViewMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftViewMonth(2026, 4, 12)).toEqual({ year: 2027, month: 4 });
    expect(shiftViewMonth(2026, 4, -12)).toEqual({ year: 2025, month: 4 });
  });
});

describe('DatePicker 组件', () => {
  // ── 正常 ──────────────────────────────────────────
  it('应支持点击展开、选择日期、收起面板与 ref 透传', () => {
    const ref = React.createRef<HTMLInputElement>();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();

    const { getByRole, queryByRole } = render(
      <DatePicker
        ref={ref}
        aria-label="开始日期"
        defaultValue="2026-05-10"
        onChange={onChange}
        onOpenChange={onOpenChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '开始日期',
    }) as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.value).toBe('2026-05-10');
    expect(queryByRole('dialog')).toBeNull();

    // 点击打开面板
    fireEvent.click(input);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(getByRole('dialog', { name: '选择日期' })).toBeDefined();

    // 点击 2026-05-18 选中并收起
    fireEvent.click(getByRole('button', { name: '2026-05-18' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const [pickedDate, pickedStr] = onChange.mock.calls[0];
    expect(pickedDate).toBeInstanceOf(Date);
    expect(pickedStr).toBe('2026-05-18');
    expect(input.value).toBe('2026-05-18');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持年月切换按钮、今天快捷选中与一键清空', () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = render(
      <DatePicker
        aria-label="截止日期"
        defaultValue="2026-05-10"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '截止日期',
    }) as HTMLInputElement;
    fireEvent.click(input);
    expect(getByText('2026年 5月')).toBeDefined();

    fireEvent.click(getByRole('button', { name: '下一年' }));
    expect(getByText('2027年 5月')).toBeDefined();

    fireEvent.click(getByRole('button', { name: '上一年' }));
    expect(getByText('2026年 5月')).toBeDefined();

    fireEvent.click(getByRole('button', { name: '下一月' }));
    expect(getByText('2026年 6月')).toBeDefined();

    fireEvent.click(getByRole('button', { name: '上一月' }));
    expect(getByText('2026年 5月')).toBeDefined();

    // 点击今天快速选中
    fireEvent.click(getByRole('button', { name: '今天' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe(formatDate(new Date()));

    // 一键清空
    fireEvent.click(getByRole('button', { name: '清除日期' }));
    expect(onChange).toHaveBeenLastCalledWith(null, '');
    expect(input.value).toBe('');
  });

  it('应支持键盘 ArrowDown/Enter 打开、ESC 及点击外部关闭', () => {
    const { getByRole, queryByRole } = render(
      <div>
        <DatePicker aria-label="键盘日期" />
        <button type="button">外部区域</button>
      </div>,
    );

    const input = getByRole('textbox', { name: '键盘日期' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(getByRole('dialog')).toBeDefined();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(queryByRole('dialog')).toBeNull();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(getByRole('dialog')).toBeDefined();

    // 点击外部关闭
    fireEvent.mouseDown(getByRole('button', { name: '外部区域' }));
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持手动输入合法日期并回车提交，以及自定义 format', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <DatePicker
        aria-label="自定义格式"
        format="YYYY/MM/DD"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '自定义格式',
    }) as HTMLInputElement;
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: '2026/07/04' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toBe('2026/07/04');
    expect(input.value).toBe('2026/07/04');
  });

  // ── 边界 ──────────────────────────────────────────
  it('minDate / maxDate / disabledDate 应禁用越界日期与「今天」按钮', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <DatePicker
        aria-label="受限日期"
        defaultValue="2020-05-10"
        minDate="2020-05-08"
        maxDate="2020-05-15"
        disabledDate={(d) => d.getDate() === 12}
        onChange={onChange}
      />,
    );

    fireEvent.click(getByRole('textbox', { name: '受限日期' }));

    const beforeMin = getByRole('button', {
      name: '2020-05-07',
    }) as HTMLButtonElement;
    const afterMax = getByRole('button', {
      name: '2020-05-16',
    }) as HTMLButtonElement;
    const customDisabled = getByRole('button', {
      name: '2020-05-12',
    }) as HTMLButtonElement;
    const todayBtn = getByRole('button', { name: '今天' }) as HTMLButtonElement;

    expect(beforeMin.disabled).toBe(true);
    expect(afterMax.disabled).toBe(true);
    expect(customDisabled.disabled).toBe(true);
    expect(todayBtn.disabled).toBe(true);

    fireEvent.click(beforeMin);
    fireEvent.click(customDisabled);
    fireEvent.click(todayBtn);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disabled 与 readOnly 时不应打开面板，且应支持 status、showToday={false} 与 ConfigProvider 尺寸', () => {
    const { getByRole, queryByRole, container, rerender } = render(
      <ConfigProvider size="lg">
        <DatePicker
          aria-label="禁用输入"
          disabled
          status="error"
          defaultValue="2026-05-10"
        />
      </ConfigProvider>,
    );

    expect(container.querySelector('.aura-date-picker-lg')).not.toBeNull();
    expect(container.querySelector('.aura-date-picker-error')).not.toBeNull();
    expect(
      container.querySelector('.aura-date-picker-disabled'),
    ).not.toBeNull();
    fireEvent.click(getByRole('textbox', { name: '禁用输入' }));
    expect(queryByRole('dialog')).toBeNull();

    rerender(
      <DatePicker
        aria-label="只读输入"
        readOnly
        status="warning"
        defaultValue="2026-05-10"
      />,
    );
    expect(container.querySelector('.aura-date-picker-warning')).not.toBeNull();
    fireEvent.click(getByRole('textbox', { name: '只读输入' }));
    expect(queryByRole('dialog')).toBeNull();

    // 受控 open + showToday={false} + allowClear={false}
    rerender(
      <DatePicker
        aria-label="受控面板"
        open
        showToday={false}
        allowClear={false}
        value="2026-05-10"
      />,
    );
    expect(getByRole('dialog')).toBeDefined();
    expect(queryByRole('button', { name: '今天' })).toBeNull();
    expect(queryByRole('button', { name: '清除日期' })).toBeNull();
  });

  it('应支持 LocaleProvider enUS 国际化切换', () => {
    const { getByRole, getByText } = render(
      <LocaleProvider locale={enUS}>
        <DatePicker aria-label="Start date" defaultValue="2026-05-10" />
      </LocaleProvider>,
    );

    const input = getByRole('textbox', {
      name: 'Start date',
    }) as HTMLInputElement;
    expect(input.placeholder).toBe('Select date');
    fireEvent.click(input);
    expect(getByRole('dialog', { name: 'Select date' })).toBeDefined();
    expect(getByText('May 2026')).toBeDefined();
    expect(getByRole('button', { name: 'Today' })).toBeDefined();
    expect(getByRole('button', { name: 'Clear date' })).toBeDefined();
  });

  // ── 异常 ──────────────────────────────────────────
  it('非法 value 或用户输入非法文本失焦后应安全回退不崩溃', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <DatePicker
        aria-label="异常输入"
        defaultValue="invalid-date-string"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '异常输入',
    }) as HTMLInputElement;
    expect(input.value).toBe('');

    fireEvent.change(input, { target: { value: '2026-02-31' } });
    fireEvent.blur(input);
    expect(input.value).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });
});
