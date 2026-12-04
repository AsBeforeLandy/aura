import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { LocaleProvider, enUS } from '../locale';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';
import { DatePicker, RangePicker } from './index';
import {
  addDays,
  buildCalendarGrid,
  buildYearGrid,
  compareDay,
  formatDate,
  getDefaultFormat,
  getQuarter,
  isBetweenDays,
  isDateDisabled,
  isMonthDisabled,
  isQuarterDisabled,
  isSameDay,
  isSameMonth,
  isSameQuarter,
  isSameYear,
  isValidDate,
  isYearDisabled,
  normalizeDateValue,
  normalizeRange,
  parseDateByFormat,
  shiftViewMonth,
} from './utils';

describe('date-picker/utils 纯函数', () => {
  it('formatDate 与 parseDateByFormat 应准确格式化日期/时间/季度并拒绝非法值', () => {
    const d = new Date(2026, 4, 9, 14, 5, 8); // 2026-05-09 14:05:08
    expect(formatDate(d)).toBe('2026-05-09');
    expect(formatDate(d, 'YYYY/MM/DD')).toBe('2026/05/09');
    expect(formatDate(d, 'DD-MM-YYYY')).toBe('09-05-2026');
    expect(formatDate(d, 'YYYY-MM-DD HH:mm:ss')).toBe('2026-05-09 14:05:08');
    expect(formatDate(d, 'YYYY-MM')).toBe('2026-05');
    expect(formatDate(d, 'YYYY-Q')).toBe('2026-Q2');
    expect(formatDate(d, 'YYYY')).toBe('2026');
    expect(formatDate(null)).toBe('');
    expect(formatDate(new Date('invalid'))).toBe('');

    const parsed = parseDateByFormat('2026/05/09', 'YYYY/MM/DD');
    expect(parsed).not.toBeNull();
    expect(formatDate(parsed)).toBe('2026-05-09');

    const parsedTime = parseDateByFormat(
      '2026-05-09 14:30:45',
      'YYYY-MM-DD HH:mm:ss',
    );
    expect(parsedTime).not.toBeNull();
    expect(parsedTime?.getHours()).toBe(14);
    expect(parsedTime?.getMinutes()).toBe(30);
    expect(parsedTime?.getSeconds()).toBe(45);

    const parsedQuarter = parseDateByFormat('2026-Q3', 'YYYY-Q');
    expect(parsedQuarter).not.toBeNull();
    expect(parsedQuarter?.getMonth()).toBe(6);

    const parsedYear = parseDateByFormat('2028', 'YYYY');
    expect(parsedYear?.getFullYear()).toBe(2028);

    // 闰年、溢出时间与非法输入校验
    expect(parseDateByFormat('2024-02-29')).not.toBeNull();
    expect(parseDateByFormat('2026-02-29')).toBeNull();
    expect(parseDateByFormat('2026-02-31')).toBeNull();
    expect(parseDateByFormat('2026-13-01')).toBeNull();
    expect(
      parseDateByFormat('2026-05-09 25:00:00', 'YYYY-MM-DD HH:mm:ss'),
    ).toBeNull();
    expect(parseDateByFormat('not-a-date')).toBeNull();
    expect(parseDateByFormat('2026-05-09', 'NO_TOKENS')).toBeNull();
  });

  it('getDefaultFormat、addDays、getQuarter、年月季比较与范围工具函数应正确工作', () => {
    expect(getDefaultFormat('date', false)).toBe('YYYY-MM-DD');
    expect(getDefaultFormat('date', true)).toBe('YYYY-MM-DD HH:mm:ss');
    expect(getDefaultFormat('month')).toBe('YYYY-MM');
    expect(getDefaultFormat('quarter')).toBe('YYYY-Q');
    expect(getDefaultFormat('year')).toBe('YYYY');

    const base = new Date(2026, 4, 10, 9, 30, 0);
    expect(formatDate(addDays(base, 5), 'YYYY-MM-DD HH:mm:ss')).toBe(
      '2026-05-15 09:30:00',
    );
    expect(getQuarter(base)).toBe(2);
    expect(isSameMonth(base, new Date(2026, 4, 28))).toBe(true);
    expect(isSameYear(base, new Date(2026, 11, 31))).toBe(true);
    expect(isSameQuarter(base, new Date(2026, 5, 1))).toBe(true);
    expect(isSameQuarter(base, new Date(2026, 6, 1))).toBe(false);

    const [s, e] = normalizeRange(new Date(2026, 4, 20), new Date(2026, 4, 10));
    expect(formatDate(s)).toBe('2026-05-10');
    expect(formatDate(e)).toBe('2026-05-20');
    expect(isBetweenDays(new Date(2026, 4, 15), s, e)).toBe(true);
    expect(isBetweenDays(new Date(2026, 4, 10), s, e)).toBe(false);
    expect(isBetweenDays(new Date(2026, 4, 15), s, null)).toBe(false);
  });

  it('normalizeDateValue、禁用判断（日/月/季/年）与网格构建应正确工作', () => {
    expect(isValidDate(new Date(2026, 0, 1))).toBe(true);
    expect(isValidDate(new Date('bad'))).toBe(false);
    expect(isValidDate('2026-01-01')).toBe(false);

    expect(normalizeDateValue(null)).toBeNull();
    expect(normalizeDateValue('')).toBeNull();
    expect(normalizeDateValue(new Date('invalid'))).toBeNull();
    expect(normalizeDateValue('2026-05-10', 'YYYY/MM/DD')).not.toBeNull();
    expect(normalizeDateValue(12345 as unknown as string)).toBeNull();

    const dt = normalizeDateValue(
      new Date(2026, 4, 10, 15, 20, 30),
      'YYYY-MM-DD HH:mm:ss',
      true,
    );
    expect(dt?.getHours()).toBe(15);
    expect(dt?.getMinutes()).toBe(20);

    const d1 = new Date(2026, 4, 10, 23, 59);
    const d2 = new Date(2026, 4, 10, 1, 0);
    const d3 = new Date(2026, 4, 12);
    expect(isSameDay(d1, d2)).toBe(true);
    expect(isSameDay(d1, d3)).toBe(false);
    expect(isSameDay(d1, null)).toBe(false);
    expect(compareDay(d1, d3)).toBeLessThan(0);

    const opts = {
      minDate: new Date(2026, 4, 5),
      maxDate: new Date(2026, 4, 20),
    };
    expect(isDateDisabled(new Date(2026, 4, 4), opts)).toBe(true);
    expect(isDateDisabled(new Date(2026, 4, 21), opts)).toBe(true);
    expect(isDateDisabled(new Date(2026, 4, 11), opts)).toBe(false);
    expect(isMonthDisabled(2026, 3, opts)).toBe(true);
    expect(isMonthDisabled(2026, 4, opts)).toBe(false);
    expect(isQuarterDisabled(2026, 1, opts)).toBe(true);
    expect(isQuarterDisabled(2026, 2, opts)).toBe(false);
    expect(isYearDisabled(2025, opts)).toBe(true);
    expect(isYearDisabled(2026, opts)).toBe(false);

    const today = new Date(2026, 4, 15);
    const grid = buildCalendarGrid(2026, 4, today);
    expect(grid).toHaveLength(42);
    expect(grid.filter((c) => c.isCurrentMonth)).toHaveLength(31);
    expect(grid.filter((c) => c.isToday)).toHaveLength(1);

    const yGrid = buildYearGrid(2026, 2026);
    expect(yGrid.cells).toHaveLength(12);
    expect(yGrid.endYear - yGrid.startYear).toBe(11);
    expect(yGrid.cells.some((c) => c.year === 2026 && c.isCurrentYear)).toBe(
      true,
    );

    expect(shiftViewMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftViewMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
  });
});

describe('DatePicker 组件', () => {
  // ── 正常 ──────────────────────────────────────────
  it('应支持 Portal 挂载、点击展开、选择日期、收起面板与 ref 透传', () => {
    const ref = React.createRef<HTMLInputElement>();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();

    const { container, getByRole, queryByRole } = render(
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

    // 点击打开面板（默认挂载到 document.body Portal）
    fireEvent.click(input);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const dialog = getByRole('dialog', { name: '选择日期' });
    expect(dialog).toBeDefined();
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);

    // 点击 2026-05-18 选中并收起
    fireEvent.click(getByRole('button', { name: '2026-05-18' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const [pickedDate, pickedStr] = onChange.mock.calls[0];
    expect(pickedDate).toBeInstanceOf(Date);
    expect(pickedStr).toBe('2026-05-18');
    expect(input.value).toBe('2026-05-18');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持年月切换按钮、顶部点击年份/月份按钮快速跳转、今天快捷选中与一键清空', () => {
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
    expect(getByRole('button', { name: '选择年份' }).textContent).toBe(
      '2026年',
    );
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('5月');

    fireEvent.click(getByRole('button', { name: '下一年' }));
    expect(getByRole('button', { name: '选择年份' }).textContent).toBe(
      '2027年',
    );

    fireEvent.click(getByRole('button', { name: '上一年' }));
    expect(getByRole('button', { name: '选择年份' }).textContent).toBe(
      '2026年',
    );

    fireEvent.click(getByRole('button', { name: '下一月' }));
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('6月');

    fireEvent.click(getByRole('button', { name: '上一月' }));
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('5月');

    // 点击顶部年份按钮切入 12 年年份面板，直接跳至 2020 年
    fireEvent.click(getByRole('button', { name: '选择年份' }));
    expect(getByText('2016 - 2027')).toBeDefined();
    fireEvent.click(getByRole('button', { name: '2020' }));
    expect(getByRole('button', { name: '选择年份' }).textContent).toBe(
      '2020年',
    );

    // 点击顶部月份按钮切入 12 月面板，直接跳至 11月
    fireEvent.click(getByRole('button', { name: '选择月份' }));
    fireEvent.click(getByRole('button', { name: '11月' }));
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('11月');

    // 点击今天快速选中
    fireEvent.click(getByRole('button', { name: '今天' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe(formatDate(new Date()));

    // 一键清空
    fireEvent.click(getByRole('button', { name: '清除日期' }));
    expect(onChange).toHaveBeenLastCalledWith(null, '');
    expect(input.value).toBe('');
  });

  it('应支持 picker="month" / "quarter" / "year" 三种粒度选择', () => {
    const onMonthChange = vi.fn();
    const { getByRole, rerender } = render(
      <DatePicker
        picker="month"
        aria-label="选择月份"
        defaultValue="2026-05"
        onChange={onMonthChange}
      />,
    );
    fireEvent.click(getByRole('textbox', { name: '选择月份' }));
    fireEvent.click(getByRole('button', { name: '8月' }));
    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect(onMonthChange.mock.calls[0][1]).toBe('2026-08');

    const onQuarterChange = vi.fn();
    rerender(
      <DatePicker
        picker="quarter"
        aria-label="选择季度"
        defaultValue="2026-Q1"
        onChange={onQuarterChange}
      />,
    );
    fireEvent.click(getByRole('textbox', { name: '选择季度' }));
    fireEvent.click(getByRole('button', { name: 'Q3' }));
    expect(onQuarterChange).toHaveBeenCalledTimes(1);
    expect(onQuarterChange.mock.calls[0][1]).toBe('2026-Q3');

    const onYearChange = vi.fn();
    rerender(
      <DatePicker
        picker="year"
        aria-label="选择年份"
        defaultValue="2026"
        onChange={onYearChange}
      />,
    );
    fireEvent.click(getByRole('textbox', { name: '选择年份' }));
    fireEvent.click(getByRole('button', { name: '2025' }));
    expect(onYearChange).toHaveBeenCalledTimes(1);
    expect(onYearChange.mock.calls[0][1]).toBe('2025');
  });

  it('应支持 showTime 时分秒选择列、「此刻」与「确定」按钮', () => {
    const onChange = vi.fn();
    const { getByRole, queryByRole } = render(
      <DatePicker
        showTime
        aria-label="发布时间"
        defaultValue="2026-05-10 08:15:00"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', {
      name: '发布时间',
    }) as HTMLInputElement;
    expect(input.value).toBe('2026-05-10 08:15:00');

    fireEvent.click(input);
    // 选日期不立即关闭
    fireEvent.click(getByRole('button', { name: '2026-05-12' }));
    expect(queryByRole('dialog')).not.toBeNull();
    expect(onChange).not.toHaveBeenCalled();

    // 选择时/分/秒并点击确定
    fireEvent.click(getByRole('button', { name: '时 14' }));
    fireEvent.click(getByRole('button', { name: '分 30' }));
    fireEvent.click(getByRole('button', { name: '秒 45' }));
    fireEvent.click(getByRole('button', { name: '确定' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toBe('2026-05-12 14:30:45');
    expect(queryByRole('dialog')).toBeNull();

    // 再次打开点击「此刻」
    fireEvent.click(input);
    fireEvent.click(getByRole('button', { name: '此刻' }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持 presets 快捷预设侧栏', () => {
    const onChange = vi.fn();
    const presetDate = new Date(2026, 4, 25);
    const { getByRole, queryByRole } = render(
      <DatePicker
        aria-label="预设日期"
        presets={[
          { label: '发版日', value: presetDate },
          { label: '动态日期', value: () => new Date(2026, 4, 28) },
        ]}
        onChange={onChange}
      />,
    );

    fireEvent.click(getByRole('textbox', { name: '预设日期' }));
    fireEvent.click(getByRole('button', { name: '发版日' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toBe('2026-05-25');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持日期网格完整键盘导航（方向键移动焦点、Enter 选中、Esc 关闭）', () => {
    const onChange = vi.fn();
    const { getByRole, queryByRole } = render(
      <DatePicker
        aria-label="键盘网格日期"
        defaultValue="2026-05-10"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', { name: '键盘网格日期' });
    fireEvent.click(input);
    const grid = getByRole('grid');

    // ArrowRight -> 05-11, ArrowDown -> 05-18, ArrowLeft -> 05-17, ArrowUp -> 05-10
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    fireEvent.keyDown(grid, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toBe('2026-05-17');
    expect(queryByRole('dialog')).toBeNull();

    // 再次打开并按 Escape 关闭
    fireEvent.click(input);
    fireEvent.keyDown(getByRole('grid'), { key: 'Escape' });
    expect(queryByRole('dialog')).toBeNull();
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

  it('应继承 FormItemStatusContext、FormDisabledContext 与 ConfigProvider 尺寸/容器', () => {
    const customHost = document.createElement('div');
    document.body.appendChild(customHost);

    const { getByRole, queryByRole, container, rerender, unmount } = render(
      <ConfigProvider size="lg" getPopupContainer={() => customHost}>
        <FormDisabledContext.Provider value={true}>
          <FormItemStatusContext.Provider value={{ status: 'error' }}>
            <DatePicker aria-label="表单日期" defaultValue="2026-05-10" />
          </FormItemStatusContext.Provider>
        </FormDisabledContext.Provider>
      </ConfigProvider>,
    );

    expect(container.querySelector('.aura-date-picker-lg')).not.toBeNull();
    expect(container.querySelector('.aura-date-picker-error')).not.toBeNull();
    expect(
      container.querySelector('.aura-date-picker-disabled'),
    ).not.toBeNull();
    fireEvent.click(getByRole('textbox', { name: '表单日期' }));
    expect(queryByRole('dialog')).toBeNull();

    // 取消禁用后验证弹层挂载到 ConfigProvider.getPopupContainer
    rerender(
      <ConfigProvider size="lg" getPopupContainer={() => customHost}>
        <DatePicker
          aria-label="容器日期"
          open
          showToday={false}
          allowClear={false}
          value="2026-05-10"
        />
      </ConfigProvider>,
    );
    expect(customHost.querySelector('.aura-date-picker-panel')).not.toBeNull();
    expect(queryByRole('button', { name: '今天' })).toBeNull();
    expect(queryByRole('button', { name: '清除日期' })).toBeNull();

    unmount();
    document.body.removeChild(customHost);
  });

  it('应支持 LocaleProvider enUS 国际化切换', () => {
    const { getByRole } = render(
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
    expect(getByRole('button', { name: 'Select month' }).textContent).toBe(
      'May',
    );
    expect(getByRole('button', { name: 'Select year' }).textContent).toBe(
      '2026',
    );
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

describe('DatePicker.RangePicker 组件', () => {
  it('应同时作为 DatePicker.RangePicker 挂载并支持双输入框、悬停区间预览与区间选择', () => {
    expect(DatePicker.RangePicker).toBe(RangePicker);
    const onChange = vi.fn();
    const { getByRole, getAllByRole, queryByRole } = render(
      <DatePicker.RangePicker
        defaultValue={['2026-05-05', '2026-05-08']}
        onChange={onChange}
      />,
    );

    const startInput = getByRole('textbox', {
      name: '开始日期',
    }) as HTMLInputElement;
    const endInput = getByRole('textbox', {
      name: '结束日期',
    }) as HTMLInputElement;
    expect(startInput.value).toBe('2026-05-05');
    expect(endInput.value).toBe('2026-05-08');

    fireEvent.click(startInput);
    expect(getByRole('dialog')).toBeDefined();

    // 先点 2026-05-15，悬停到 2026-05-10（反向预览），再点 2026-05-10 应自动排序为 [05-10, 05-15]
    const btn15 = getAllByRole('button', { name: '2026-05-15' })[0];
    const btn12 = getAllByRole('button', { name: '2026-05-12' })[0];
    const btn10 = getAllByRole('button', { name: '2026-05-10' })[0];

    fireEvent.click(btn15);
    fireEvent.mouseEnter(btn10);
    expect(
      btn12.classList.contains('aura-date-picker-cell-hover-in-range'),
    ).toBe(true);

    fireEvent.click(btn10);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toEqual(['2026-05-10', '2026-05-15']);
    expect(startInput.value).toBe('2026-05-10');
    expect(endInput.value).toBe('2026-05-15');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('应支持区间预设、一键清空、禁用范围、Form 状态联动与 ESC 关闭', () => {
    const onChange = vi.fn();
    const { getByRole, queryByRole, container } = render(
      <FormItemStatusContext.Provider value={{ status: 'warning' }}>
        <DatePicker.RangePicker
          minDate="2026-05-01"
          maxDate="2026-05-31"
          presets={[
            {
              label: '五月上旬',
              value: [new Date(2026, 4, 1), new Date(2026, 4, 10)],
            },
          ]}
          onChange={onChange}
        />
      </FormItemStatusContext.Provider>,
    );

    expect(container.querySelector('.aura-date-picker-warning')).not.toBeNull();

    const startInput = getByRole('textbox', { name: '开始日期' });
    fireEvent.click(startInput);
    fireEvent.click(getByRole('button', { name: '五月上旬' }));
    expect(onChange).toHaveBeenLastCalledWith(
      [new Date(2026, 4, 1), new Date(2026, 4, 10)],
      ['2026-05-01', '2026-05-10'],
    );
    expect(queryByRole('dialog')).toBeNull();

    // 清空
    fireEvent.click(getByRole('button', { name: '清除日期' }));
    expect(onChange).toHaveBeenLastCalledWith(null, ['', '']);

    // 打开后按 ESC 关闭
    fireEvent.click(getByRole('textbox', { name: '结束日期' }));
    expect(getByRole('dialog')).toBeDefined();
    fireEvent.keyDown(getByRole('textbox', { name: '结束日期' }), {
      key: 'Escape',
    });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('RangePicker 应支持双面板翻页、年月快跳、英文国际化、受控态、禁用/只读与点击外部关闭', () => {
    const onOpenChange = vi.fn();
    const { getByRole, getAllByRole, queryByRole, rerender } = render(
      <div>
        <DatePicker.RangePicker
          defaultValue={['2026-05-05', '2026-06-08']}
          getPopupContainer={false}
          onOpenChange={onOpenChange}
        />
        <button type="button">外部按钮</button>
      </div>,
    );

    const startInput = getByRole('textbox', { name: '开始日期' });
    fireEvent.keyDown(startInput, { key: 'ArrowDown' });
    expect(onOpenChange).toHaveBeenCalledWith(true);

    // 翻年/翻月按钮
    fireEvent.click(getByRole('button', { name: '下一年' }));
    fireEvent.click(getByRole('button', { name: '上一年' }));
    fireEvent.click(getByRole('button', { name: '下一月' }));
    fireEvent.click(getByRole('button', { name: '上一月' }));

    // 左侧点击年份/月份按钮切入 12 年与 12 月视图再返回
    const yearBtns = getAllByRole('button', { name: '选择年份' });
    fireEvent.click(yearBtns[0]);
    fireEvent.click(getByRole('button', { name: '2025' }));

    const monthBtns = getAllByRole('button', { name: '选择月份' });
    fireEvent.click(monthBtns[0]);
    fireEvent.click(getByRole('button', { name: '3月' }));

    // 右侧点击年份与月份按钮快速切换
    const rightMonthBtns = getAllByRole('button', { name: '选择月份' });
    fireEvent.click(rightMonthBtns[1]);
    fireEvent.click(getByRole('button', { name: '6月' }));

    // 点击外部关闭
    fireEvent.mouseDown(getByRole('button', { name: '外部按钮' }));
    expect(queryByRole('dialog')).toBeNull();

    // 英文 Locale + 受控 value + 结束输入框 Enter 打开
    rerender(
      <LocaleProvider locale={enUS}>
        <DatePicker.RangePicker
          value={['2026-05-01', '2026-05-10']}
          presets={[
            {
              label: 'Dynamic Week',
              value: () => [new Date(2026, 4, 1), new Date(2026, 4, 7)],
            },
          ]}
        />
      </LocaleProvider>,
    );
    const endEnInput = getByRole('textbox', { name: 'End date' });
    fireEvent.keyDown(endEnInput, { key: 'Enter' });
    expect(getByRole('dialog')).toBeDefined();
    fireEvent.click(getByRole('button', { name: 'Dynamic Week' }));
    expect(queryByRole('dialog')).toBeNull();

    // disabled 与 readOnly 不可打开
    rerender(<DatePicker.RangePicker disabled />);
    fireEvent.click(getByRole('textbox', { name: '开始日期' }));
    expect(queryByRole('dialog')).toBeNull();

    rerender(<DatePicker.RangePicker readOnly />);
    fireEvent.click(getByRole('textbox', { name: '开始日期' }));
    expect(queryByRole('dialog')).toBeNull();
  });

  it('DatePicker 应支持跨月方向键、PageUp/PageDown、年视图翻页及月/季视图切年快跳', () => {
    const onChange = vi.fn();
    const { getByRole, rerender } = render(
      <DatePicker
        aria-label="跨月日期"
        defaultValue="2026-05-31"
        onChange={onChange}
      />,
    );

    const input = getByRole('textbox', { name: '跨月日期' });
    fireEvent.click(input);
    const grid = getByRole('grid');
    // 5/31 ArrowRight 自动翻入 6 月
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('6月');
    fireEvent.keyDown(grid, { key: 'PageUp' });
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('5月');
    fireEvent.keyDown(grid, { key: 'PageDown' });
    expect(getByRole('button', { name: '选择月份' }).textContent).toBe('6月');
    fireEvent.keyDown(grid, { key: 'ArrowUp' });

    // 切入年视图并测试 ±12 年翻页
    fireEvent.click(getByRole('button', { name: '选择年份' }));
    fireEvent.click(getByRole('button', { name: '下一年' }));
    fireEvent.click(getByRole('button', { name: '上一年' }));

    // 季度模式切入年份选择后返回季度视图
    rerender(
      <DatePicker
        picker="quarter"
        aria-label="季度跳年"
        defaultValue="2026-Q2"
        onChange={onChange}
      />,
    );
    fireEvent.click(getByRole('textbox', { name: '季度跳年' }));
    fireEvent.click(getByRole('button', { name: '选择年份' }));
    fireEvent.click(getByRole('button', { name: '2024' }));
    fireEvent.click(getByRole('button', { name: 'Q4' }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2024, 9, 1), '2024-Q4');
  });
});
