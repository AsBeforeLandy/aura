import { describe, it, expect, vi } from 'vitest';
import { prefixCls, classNames, debounce, throttle, isEmpty } from './utils';

describe('prefixCls', () => {
  it('should return aura- prefixed class name', () => {
    expect(prefixCls('btn')).toBe('aura-btn');
    expect(prefixCls('btn-primary')).toBe('aura-btn-primary');
  });
});

describe('classNames', () => {
  it('should join truthy class names', () => {
    expect(classNames('a', 'b', 'c')).toBe('a b c');
  });

  it('should filter falsy values', () => {
    expect(classNames('a', null, undefined, false, '', 'b')).toBe('a b');
  });

  it('should handle empty input', () => {
    expect(classNames()).toBe('');
  });
});

describe('debounce', () => {
  it('should delay function execution', async () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced();
    debounced();
    debounced();
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('should preserve typed arguments and support cancel()', () => {
    vi.useFakeTimers();
    const received: [string, number][] = [];
    const typedFn = (keyword: string, page: number) => {
      received.push([keyword, page]);
    };
    const debounced = debounce(typedFn, 100);

    debounced('aura', 1);
    debounced.cancel();
    vi.advanceTimersByTime(200);
    expect(received).toEqual([]);

    // 取消后可继续正常调度
    debounced('design', 2);
    vi.advanceTimersByTime(100);
    expect(received).toEqual([['design', 2]]);
    vi.useRealTimers();
  });
});

describe('throttle', () => {
  it('should limit function calls', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled();
    throttled();
    throttled();
    expect(fn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    throttled();
    expect(fn).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('should preserve typed arguments without contravariance error', () => {
    vi.useFakeTimers();
    const received: number[] = [];
    const typedFn = (x: number) => {
      received.push(x);
    };
    const throttled = throttle(typedFn, 100);

    throttled(1);
    throttled(2);
    expect(received).toEqual([1]);

    vi.advanceTimersByTime(100);
    throttled(3);
    expect(received).toEqual([1, 3]);
    vi.useRealTimers();
  });
});

describe('isEmpty', () => {
  it('should return true for null and undefined', () => {
    expect(isEmpty(null)).toBe(true);
    expect(isEmpty(undefined)).toBe(true);
  });

  it('should return true for empty string, array, plain object, Map and Set', () => {
    expect(isEmpty('')).toBe(true);
    expect(isEmpty([])).toBe(true);
    expect(isEmpty({})).toBe(true);
    expect(isEmpty(Object.create(null))).toBe(true);
    expect(isEmpty(new Map())).toBe(true);
    expect(isEmpty(new Set())).toBe(true);
  });

  it('should return false for non-empty values, Date, RegExp and class instances', () => {
    expect(isEmpty('hello')).toBe(false);
    expect(isEmpty([1])).toBe(false);
    expect(isEmpty({ a: 1 })).toBe(false);
    expect(isEmpty(new Map([['a', 1]]))).toBe(false);
    expect(isEmpty(new Set([1]))).toBe(false);
    expect(isEmpty(new Date())).toBe(false);
    expect(isEmpty(/aura/)).toBe(false);
    expect(isEmpty(0)).toBe(false);
    expect(isEmpty(false)).toBe(false);
  });
});
