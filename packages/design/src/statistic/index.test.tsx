import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import React, { createRef } from 'react';
import { Countdown, Statistic } from './index';
import {
  formatCountdown,
  formatStatisticValue,
  parseCountdownTarget,
} from './utils';

describe('Statistic utils', () => {
  describe('formatStatisticValue', () => {
    it('formats integers and decimals with group separator and precision', () => {
      expect(formatStatisticValue(1234567)).toEqual({
        isNumeric: true,
        negative: '',
        int: '1,234,567',
        decimal: '',
        raw: '1234567',
      });
      expect(formatStatisticValue(1234.5, { precision: 2 })).toEqual({
        isNumeric: true,
        negative: '',
        int: '1,234',
        decimal: '50',
        raw: '1234.50',
      });
      expect(
        formatStatisticValue(-987654.321, {
          precision: 2,
          groupSeparator: ' ',
        }),
      ).toEqual({
        isNumeric: true,
        negative: '-',
        int: '987 654',
        decimal: '32',
        raw: '-987654.32',
      });
    });

    it('handles numeric strings, zero precision and empty separator', () => {
      expect(
        formatStatisticValue('  -10000.567 ', {
          precision: 2,
          groupSeparator: '',
        }),
      ).toEqual({
        isNumeric: true,
        negative: '-',
        int: '10000',
        decimal: '56',
        raw: '-10000.567',
      });
      expect(formatStatisticValue('42.9', { precision: 0 })).toEqual({
        isNumeric: true,
        negative: '',
        int: '42',
        decimal: '',
        raw: '42.9',
      });
      expect(formatStatisticValue('1234', { precision: 3 })).toEqual({
        isNumeric: true,
        negative: '',
        int: '1,234',
        decimal: '000',
        raw: '1234',
      });
    });

    it('passes through empty, non-numeric, NaN, Infinity and scientific notation', () => {
      expect(formatStatisticValue(undefined).isNumeric).toBe(false);
      expect(formatStatisticValue('').raw).toBe('');
      expect(formatStatisticValue('N/A')).toEqual({
        isNumeric: false,
        negative: '',
        int: '',
        decimal: '',
        raw: 'N/A',
      });
      expect(formatStatisticValue(Number.NaN).raw).toBe('NaN');
      expect(formatStatisticValue(Number.POSITIVE_INFINITY).raw).toBe(
        'Infinity',
      );
      expect(formatStatisticValue(1e25).isNumeric).toBe(false);
      expect(
        formatStatisticValue(12.3, { precision: Number.NaN }).decimal,
      ).toBe('3');
    });
  });

  describe('parseCountdownTarget & formatCountdown', () => {
    it('parses Date, timestamp number, numeric string and ISO date string', () => {
      const date = new Date('2026-06-01T12:00:00.000Z');
      expect(parseCountdownTarget(date)).toBe(date.getTime());
      expect(parseCountdownTarget(1700000000000)).toBe(1700000000000);
      expect(parseCountdownTarget('1700000000000')).toBe(1700000000000);
      expect(parseCountdownTarget('2026-06-01T12:00:00.000Z')).toBe(
        date.getTime(),
      );
    });

    it('returns 0 for undefined or invalid countdown target values', () => {
      expect(parseCountdownTarget(undefined)).toBe(0);
      expect(parseCountdownTarget('')).toBe(0);
      expect(parseCountdownTarget('not-a-date')).toBe(0);
      expect(parseCountdownTarget(Number.NaN)).toBe(0);
      expect(parseCountdownTarget(new Date('invalid'))).toBe(0);
    });

    it('formats remaining ms with carry-over units and escaped literals', () => {
      const ms = (2 * 24 * 3600 + 3 * 3600 + 4 * 60 + 5) * 1000 + 67;
      expect(formatCountdown(ms, 'HH:mm:ss')).toBe('51:04:05');
      expect(formatCountdown(ms, 'D [Day] HH:mm:ss.SSS')).toBe(
        '2 Day 03:04:05.067',
      );
      expect(formatCountdown(ms, 'DD-H-m-s-SS')).toBe('02-3-4-5-06');
      expect(formatCountdown(-5000, 'HH:mm:ss')).toBe('00:00:00');
      expect(formatCountdown(Number.NaN, 'mm:ss')).toBe('00:00');
    });
  });
});

describe('Statistic', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // ── 正常 ──────────────────────────────────────────
  it('renders title, formatted value, prefix and suffix', () => {
    const ref = createRef<HTMLDivElement>();
    const { container, getByText } = render(
      <Statistic
        ref={ref}
        title="总销售额"
        value={112893.456}
        precision={2}
        prefix="¥"
        suffix="元"
        className="custom-stat"
        valueStyle={{ fontWeight: 700 }}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(getByText('总销售额')).toBeDefined();
    expect(getByText('112,893')).toBeDefined();
    expect(getByText('.46')).toBeDefined();
    expect(getByText('¥')).toBeDefined();
    expect(getByText('元')).toBeDefined();
    expect(container.firstElementChild?.classList.contains('custom-stat')).toBe(
      true,
    );
  });

  it('supports custom separators and formatter', () => {
    const { getByText, rerender } = render(
      <Statistic
        value={1234.5}
        precision={2}
        decimalSeparator=","
        groupSeparator="."
      />,
    );
    expect(getByText('1.234')).toBeDefined();
    expect(getByText(',50')).toBeDefined();

    rerender(
      <Statistic
        value={99}
        formatter={(val) => <strong data-testid="custom">{`${val}%`}</strong>}
      />,
    );
    expect(getByText('99%')).toBeDefined();
  });

  // ── 边界 ──────────────────────────────────────────
  it('renders skeleton placeholder when loading is true', () => {
    const { container, queryByText } = render(
      <Statistic title="加载指标" value={1000} loading />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('.aura-statistic-skeleton')).not.toBeNull();
    expect(queryByText('1,000')).toBeNull();
  });

  it('renders non-numeric strings and empty values safely', () => {
    const { getByText, rerender, container } = render(<Statistic value="--" />);
    expect(getByText('--')).toBeDefined();

    rerender(<Statistic />);
    expect(
      container.querySelector('.aura-statistic-content-value')?.textContent,
    ).toBe('');
  });

  // ── 异常 ──────────────────────────────────────────
  it('does not throw on invalid numeric values', () => {
    expect(() =>
      render(<Statistic value={Number.NaN} precision={-3} />),
    ).not.toThrow();
  });

  // ── Countdown ─────────────────────────────────────
  describe('Statistic.Countdown', () => {
    it('counts down with fake timers and fires onFinish exactly once', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

      const onFinish = vi.fn();
      const onChange = vi.fn();
      const target = Date.now() + 3000;

      const { getByText } = render(
        <Statistic.Countdown
          title="剩余时间"
          value={target}
          onFinish={onFinish}
          onChange={onChange}
        />,
      );

      expect(getByText('00:00:03')).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(getByText('00:00:02')).toBeDefined();
      expect(onFinish).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(getByText('00:00:00')).toBeDefined();
      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(0);

      // 归零后再推进时间不应重复触发 onFinish
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('supports millisecond format and custom formatter', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
      const onFinish = vi.fn();

      const { getByText } = render(
        <Countdown
          value={Date.now() + 100}
          format="ss.SSS"
          onFinish={onFinish}
          formatter={(val) => `T-${val}`}
        />,
      );

      expect(getByText('T-00.100')).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(getByText('T-00.000')).toBeDefined();
      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('cleans up timer on unmount and resets when target value changes', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

      const onFinish = vi.fn();
      const { rerender, unmount, getByText } = render(
        <Countdown value={Date.now() + 2000} onFinish={onFinish} />,
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(onFinish).toHaveBeenCalledTimes(1);

      // 更新新的目标时间，重新开始倒计时
      rerender(<Countdown value={Date.now() + 2000} onFinish={onFinish} />);
      expect(getByText('00:00:02')).toBeDefined();

      // 卸载后不应再触发 onFinish
      unmount();
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('handles expired or invalid target gracefully', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

      const onFinish = vi.fn();
      const { getByText } = render(
        <Countdown value={Date.now() - 1000} onFinish={onFinish} />,
      );
      expect(getByText('00:00:00')).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(onFinish).not.toHaveBeenCalled();
    });
  });
});
