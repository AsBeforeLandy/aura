import React, { useRef } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { stopSpies, animateMock } = vi.hoisted(() => {
  const spies: Array<ReturnType<typeof vi.fn>> = [];
  const mock = vi.fn(() => {
    const stop = vi.fn();
    spies.push(stop);
    const promise = new Promise<void>(() => {});
    return Object.assign(promise, { stop });
  });
  return { stopSpies: spies, animateMock: mock };
});

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return {
    ...actual,
    animate: animateMock,
  };
});

import { useSequence } from './timeline';

describe('useSequence 资源清理', () => {
  afterEach(() => {
    vi.useRealTimers();
    animateMock.mockClear();
    stopSpies.length = 0;
  });

  it('卸载或重播时清理未触发定时器并停止所有在播动画', () => {
    vi.useFakeTimers();
    let trigger!: () => void;

    function Demo() {
      const boxRef = useRef<HTMLDivElement>(null);
      const play = useSequence();
      trigger = () => {
        void play([
          { at: 0, target: boxRef, to: { opacity: 1 } },
          { at: 0.5, target: boxRef, to: { scale: 1.1 } },
        ]);
      };
      return <div ref={boxRef}>目标</div>;
    }

    const { unmount } = render(<Demo />);

    // 第一次触发：立即启动第 1 步动画，第 2 步挂起在 500ms 定时器
    act(() => {
      trigger();
    });
    expect(animateMock).toHaveBeenCalledTimes(1);

    // 未满 500ms 重播：应停止上一次动画并取消上一次定时器
    act(() => {
      trigger();
    });
    expect(stopSpies[0]).toHaveBeenCalledTimes(1);
    expect(animateMock).toHaveBeenCalledTimes(2);

    // 卸载组件：停止当前在播动画，并取消尚未触发的第 2 步定时器
    unmount();
    expect(stopSpies[1]).toHaveBeenCalledTimes(1);

    // 快进超过 500ms，确认没有任何迟到的 animate 调用
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(animateMock).toHaveBeenCalledTimes(2);
  });
});
