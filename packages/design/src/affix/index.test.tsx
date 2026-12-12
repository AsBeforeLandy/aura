import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { Affix } from './index';
import {
  calculateAffixState,
  getAffixTargetRect,
  isSameAffixResult,
  resolveAffixOffsets,
} from './utils';

describe('Affix utils', () => {
  it('should resolve top and bottom offset modes with default offsetTop=0', () => {
    expect(resolveAffixOffsets()).toEqual({ mode: 'top', offset: 0 });
    expect(resolveAffixOffsets(20)).toEqual({ mode: 'top', offset: 20 });
    expect(resolveAffixOffsets(undefined, 16)).toEqual({
      mode: 'bottom',
      offset: 16,
    });
    // 同时提供时优先 top
    expect(resolveAffixOffsets(10, 20)).toEqual({ mode: 'top', offset: 10 });
  });

  it('should calculate top affix state for window and custom container', () => {
    const windowTarget = {
      top: 0,
      bottom: 800,
      left: 0,
      width: 1200,
      height: 800,
    };
    const notAffixed = calculateAffixState(
      { top: 100, bottom: 140, left: 20, width: 200, height: 40 },
      windowTarget,
      800,
      10,
    );
    expect(notAffixed.affixed).toBe(false);

    const affixedWin = calculateAffixState(
      { top: 8, bottom: 48, left: 20, width: 200, height: 40 },
      windowTarget,
      800,
      10,
    );
    expect(affixedWin).toEqual({
      affixed: true,
      fixedStyle: { position: 'fixed', top: 10, left: 20, width: 200 },
      placeholderStyle: { width: 200, height: 40 },
    });

    // 自定义滚动容器顶部在视口 100px 处
    const customContainer = {
      top: 100,
      bottom: 400,
      left: 50,
      width: 500,
      height: 300,
    };
    const affixedCustom = calculateAffixState(
      { top: 105, bottom: 145, left: 70, width: 150, height: 40 },
      customContainer,
      800,
      12,
    );
    expect(affixedCustom).toEqual({
      affixed: true,
      fixedStyle: { position: 'fixed', top: 112, left: 70, width: 150 },
      placeholderStyle: { width: 150, height: 40 },
    });
  });

  it('should calculate bottom affix state for window and custom container', () => {
    const windowTarget = {
      top: 0,
      bottom: 800,
      left: 0,
      width: 1200,
      height: 800,
    };
    const affixedWin = calculateAffixState(
      { top: 750, bottom: 790, left: 30, width: 180, height: 40 },
      windowTarget,
      800,
      undefined,
      20,
    );
    expect(affixedWin).toEqual({
      affixed: true,
      fixedStyle: { position: 'fixed', bottom: 20, left: 30, width: 180 },
      placeholderStyle: { width: 180, height: 40 },
    });

    const customContainer = {
      top: 100,
      bottom: 500,
      left: 50,
      width: 500,
      height: 400,
    };
    const affixedCustom = calculateAffixState(
      { top: 460, bottom: 500, left: 80, width: 160, height: 40 },
      customContainer,
      800,
      undefined,
      10,
    );
    // windowInnerHeight(800) - container.bottom(500) + offsetBottom(10) = 310
    expect(affixedCustom).toEqual({
      affixed: true,
      fixedStyle: { position: 'fixed', bottom: 310, left: 80, width: 160 },
      placeholderStyle: { width: 160, height: 40 },
    });
  });

  it('should ignore zero-sized hidden placeholder and compare results accurately', () => {
    const zero = calculateAffixState(
      { top: 0, bottom: 0, left: 0, width: 0, height: 0 },
      { top: 0, bottom: 800, left: 0, width: 1200, height: 800 },
      800,
    );
    expect(zero.affixed).toBe(false);
    expect(isSameAffixResult({ affixed: false }, { affixed: false })).toBe(
      true,
    );
    expect(
      isSameAffixResult(
        {
          affixed: true,
          fixedStyle: { position: 'fixed', top: 0, left: 10, width: 100 },
          placeholderStyle: { width: 100, height: 32 },
        },
        {
          affixed: true,
          fixedStyle: { position: 'fixed', top: 0, left: 10, width: 100 },
          placeholderStyle: { width: 100, height: 32 },
        },
      ),
    ).toBe(true);
    expect(getAffixTargetRect(window).height).toBe(window.innerHeight);
  });
});

describe('Affix', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('should toggle fixed state on window scroll and fire onChange only on flip', () => {
    const handleChange = vi.fn();
    const { container } = render(
      <Affix offsetTop={20} onChange={handleChange} className="custom-affix">
        <span>固钉内容</span>
      </Affix>,
    );

    const outer = container.firstChild as HTMLDivElement;
    const inner = outer.firstChild as HTMLDivElement;
    expect(outer.classList.contains('aura-affix')).toBe(true);
    expect(outer.classList.contains('custom-affix')).toBe(true);

    // 模拟滚过 offsetTop=20
    vi.spyOn(outer, 'getBoundingClientRect').mockReturnValue({
      top: 10,
      bottom: 50,
      left: 40,
      right: 240,
      width: 200,
      height: 40,
      x: 40,
      y: 10,
      toJSON: () => ({}),
    });

    act(() => {
      fireEvent.scroll(window);
    });
    expect(inner.classList.contains('aura-affix-fixed')).toBe(true);
    expect(inner.style.position).toBe('fixed');
    expect(inner.style.top).toBe('20px');
    expect(inner.style.left).toBe('40px');
    expect(inner.style.width).toBe('200px');
    expect(outer.style.width).toBe('200px');
    expect(outer.style.height).toBe('40px');
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(true);

    // 再次滚动但仍处于固定态，不应重复回调 onChange
    act(() => {
      fireEvent.scroll(window);
    });
    expect(handleChange).toHaveBeenCalledTimes(1);

    // 滚回阈值下方，取消固钉并回调 false
    vi.spyOn(outer, 'getBoundingClientRect').mockReturnValue({
      top: 120,
      bottom: 160,
      left: 40,
      right: 240,
      width: 200,
      height: 40,
      x: 40,
      y: 120,
      toJSON: () => ({}),
    });
    act(() => {
      fireEvent.scroll(window);
    });
    expect(inner.classList.contains('aura-affix-fixed')).toBe(false);
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChange).toHaveBeenLastCalledWith(false);
  });

  it('should support custom scroll container target and ref forwarding', () => {
    const scrollContainer = document.createElement('div');
    document.body.appendChild(scrollContainer);
    vi.spyOn(scrollContainer, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 400,
      left: 20,
      right: 420,
      width: 400,
      height: 300,
      x: 20,
      y: 100,
      toJSON: () => ({}),
    });

    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(
      <Affix ref={ref} offsetTop={12} target={() => scrollContainer}>
        <div>局部固钉</div>
      </Affix>,
    );

    const outer = container.firstChild as HTMLDivElement;
    expect(ref.current).toBe(outer);

    vi.spyOn(outer, 'getBoundingClientRect').mockReturnValue({
      top: 105,
      bottom: 145,
      left: 36,
      right: 236,
      width: 200,
      height: 40,
      x: 36,
      y: 105,
      toJSON: () => ({}),
    });

    act(() => {
      fireEvent.scroll(scrollContainer);
    });
    const inner = outer.firstChild as HTMLDivElement;
    expect(inner.classList.contains('aura-affix-fixed')).toBe(true);
    expect(inner.style.top).toBe('112px');

    document.body.removeChild(scrollContainer);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should handle offsetBottom affix, function ref, and null target gracefully', () => {
    const fnRef = vi.fn();
    const { container, rerender } = render(
      <Affix ref={fnRef} offsetBottom={16} target={() => null}>
        <span>空容器目标</span>
      </Affix>,
    );
    expect(fnRef).toHaveBeenCalled();
    expect(container.querySelector('.aura-affix-fixed')).toBeNull();

    // 底部固钉实际激活测试
    rerender(
      <Affix offsetBottom={16}>
        <span>底部固钉</span>
      </Affix>,
    );
    const outer = container.firstChild as HTMLDivElement;
    vi.spyOn(outer, 'getBoundingClientRect').mockReturnValue({
      top: window.innerHeight - 30,
      bottom: window.innerHeight + 10,
      left: 12,
      right: 112,
      width: 100,
      height: 40,
      x: 12,
      y: window.innerHeight - 30,
      toJSON: () => ({}),
    });
    act(() => {
      fireEvent.scroll(window);
    });
    const inner = outer.firstChild as HTMLDivElement;
    expect(inner.classList.contains('aura-affix-fixed')).toBe(true);
    expect(inner.style.bottom).toBe('16px');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should clean up animation frame on unmount without errors', () => {
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 42);

    const { unmount } = render(
      <Affix>
        <span>卸载清理</span>
      </Affix>,
    );
    fireEvent.scroll(window);
    unmount();
    expect(cancelSpy).toHaveBeenCalledWith(42);
  });
});
