import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Cursor,
  Draggable,
  FlipList,
  PageTransition,
  ReorderGroup,
  ReorderItem,
  Timeline,
  TimelineStep,
  ViewTransition,
} from '../index';

/**
 * composed 组件的意图断言（第一批：交互与编排类）。
 * 只断言渲染结果、状态机与降级行为，不断言动画中间帧。
 */

describe('Draggable', () => {
  it('渲染 children 并生成拖拽容器', () => {
    const { container } = render(
      <Draggable>
        <div>拖拽块</div>
      </Draggable>,
    );
    expect(screen.getByText('拖拽块')).toBeTruthy();
    expect(container.querySelector('div')).toBeTruthy();
  });

  it('axis 与 bounds 属性可配置而不报错', () => {
    render(
      <Draggable axis="x" bounds={false} inertia={false}>
        <span>水平拖拽</span>
      </Draggable>,
    );
    expect(screen.getByText('水平拖拽')).toBeTruthy();
  });

  it('grid 配置正步距与非正步距（0）均安全渲染', () => {
    const { rerender } = render(
      <Draggable grid={[24, 24]} inertia>
        <span>吸附拖拽</span>
      </Draggable>,
    );
    expect(screen.getByText('吸附拖拽')).toBeTruthy();
    rerender(
      <Draggable grid={[0, -10]} inertia={false}>
        <span>吸附拖拽</span>
      </Draggable>,
    );
    expect(screen.getByText('吸附拖拽')).toBeTruthy();
  });
});

describe('ReorderGroup / ReorderItem', () => {
  it('按 values 渲染全部条目', () => {
    render(
      <ReorderGroup axis="y" values={['甲', '乙', '丙']} onReorder={() => {}}>
        {['甲', '乙', '丙'].map((item) => (
          <ReorderItem key={item} value={item}>
            {item}
          </ReorderItem>
        ))}
      </ReorderGroup>,
    );
    expect(screen.getByText('甲')).toBeTruthy();
    expect(screen.getByText('乙')).toBeTruthy();
    expect(screen.getByText('丙')).toBeTruthy();
  });
});

describe('Cursor', () => {
  const mockMatchMedia = (matchesFine: boolean) => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(pointer: fine)' ? matchesFine : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    return () => {
      window.matchMedia = original;
    };
  };

  it('非精细指针环境（matchMedia 为 false）不渲染任何 DOM', () => {
    const restore = mockMatchMedia(false);
    try {
      const { container } = render(<Cursor />);
      expect(container.firstChild).toBeNull();
    } finally {
      restore();
    }
  });

  it('variant 参数不改变降级行为', () => {
    const restore = mockMatchMedia(false);
    try {
      const { container } = render(
        <Cursor variant="blob" hoverTargets="[data-x]" />,
      );
      expect(container.firstChild).toBeNull();
    } finally {
      restore();
    }
  });

  it('精细指针下 blob 与 dot-ring 呈现真实视觉差异', () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(pointer: fine)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    try {
      const { container: ringC } = render(
        <Cursor variant="dot-ring" size={8} />,
      );
      const { container: blobC } = render(<Cursor variant="blob" size={8} />);
      const ringOuter = ringC.firstElementChild?.children[0] as HTMLElement;
      const blobOuter = blobC.firstElementChild?.children[0] as HTMLElement;
      expect(ringOuter.style.width).toBe('32px');
      expect(blobOuter.style.width).toBe('44px');
      expect(blobOuter.style.mixBlendMode).toBe('difference');
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('FlipList', () => {
  it('渲染 items 为列表项', () => {
    const { container } = render(
      <FlipList
        items={[
          { id: 'a', node: '条目 A' },
          { id: 'b', node: '条目 B' },
        ]}
      />,
    );
    expect(container.querySelectorAll('li').length).toBe(2);
    expect(screen.getByText('条目 A')).toBeTruthy();
  });

  it('顺序变化后仍渲染全部条目（FLIP 重排不丢节点）', () => {
    const items = [
      { id: 'a', node: '条目 A' },
      { id: 'b', node: '条目 B' },
    ];
    const { container, rerender } = render(<FlipList items={items} />);
    rerender(<FlipList items={[...items].reverse()} />);
    expect(container.querySelectorAll('li').length).toBe(2);
    expect(screen.getByText('条目 A')).toBeTruthy();
    expect(screen.getByText('条目 B')).toBeTruthy();
  });

  it('as="ol" 渲染有序列表', () => {
    const { container } = render(
      <FlipList as="ol" items={[{ id: 'a', node: 'A' }]} />,
    );
    expect(container.querySelector('ol')).toBeTruthy();
  });
});

describe('Timeline', () => {
  it('渲染全部步骤内容', () => {
    render(
      <Timeline>
        <TimelineStep at={0}>
          <div>步骤一</div>
        </TimelineStep>
        <TimelineStep at={0.2}>
          <div>步骤二</div>
        </TimelineStep>
      </Timeline>,
    );
    expect(screen.getByText('步骤一')).toBeTruthy();
    expect(screen.getByText('步骤二')).toBeTruthy();
  });

  it('支持 playing 受控 prop 切换播放状态', () => {
    const { container, rerender } = render(
      <Timeline playing={false}>
        <TimelineStep at={0}>
          <div>受控步骤</div>
        </TimelineStep>
      </Timeline>,
    );
    expect(container.firstElementChild?.getAttribute('data-motion-state')).toBe(
      'paused',
    );

    rerender(
      <Timeline playing>
        <TimelineStep at={0}>
          <div>受控步骤</div>
        </TimelineStep>
      </Timeline>,
    );
    expect(container.firstElementChild?.getAttribute('data-motion-state')).toBe(
      'playing',
    );
  });

  it('autoplay 模式下 IntersectionObserver 命中后立即 disconnect', () => {
    const disconnect = vi.fn();
    let ioCallback:
      ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined;

    class MockIO {
      constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
        ioCallback = cb;
      }
      observe = vi.fn();
      disconnect = disconnect;
    }

    const originalIO = globalThis.IntersectionObserver;
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
      MockIO;
    try {
      const { container } = render(
        <Timeline autoplay>
          <TimelineStep at={0}>
            <div>自动步骤</div>
          </TimelineStep>
        </Timeline>,
      );
      expect(
        container.firstElementChild?.getAttribute('data-motion-state'),
      ).toBe('paused');

      act(() => {
        ioCallback?.([{ isIntersecting: true }]);
      });
      expect(
        container.firstElementChild?.getAttribute('data-motion-state'),
      ).toBe('playing');
      expect(disconnect).toHaveBeenCalledTimes(1);
    } finally {
      (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
        originalIO;
    }
  });
});

describe('PageTransition', () => {
  it('渲染当前页面内容', () => {
    render(
      <PageTransition transitionKey="/a">
        <div>页面 A</div>
      </PageTransition>,
    );
    expect(screen.getByText('页面 A')).toBeTruthy();
  });

  it('transitionKey 变化后展示新页面（sync 模式交叉过渡）', () => {
    const { rerender } = render(
      <PageTransition transitionKey="/a" mode="sync">
        <div>页面 A</div>
      </PageTransition>,
    );
    rerender(
      <PageTransition transitionKey="/b" mode="sync">
        <div>页面 B</div>
      </PageTransition>,
    );
    expect(screen.getByText('页面 B')).toBeTruthy();
  });
});

describe('ViewTransition', () => {
  it('无 View Transitions API 时降级为普通渲染', () => {
    // jsdom 没有 document.startViewTransition，走渐进增强降级路径
    render(
      <ViewTransition name="card">
        <div>视图内容</div>
      </ViewTransition>,
    );
    expect(screen.getByText('视图内容')).toBeTruthy();
  });
});
