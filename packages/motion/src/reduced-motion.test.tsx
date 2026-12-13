import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * 全局 reduced-motion 降级测试（独立文件以隔离 motion 的模块级 matchMedia 缓存）。
 */
window.matchMedia = ((query: string) => ({
  matches: query.includes('prefers-reduced-motion'),
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
})) as unknown as typeof window.matchMedia;

const {
  Slide,
  Fade,
  Zoom,
  Collapse,
  InViewport,
  Keyframes,
  FlipList,
  PageTransition,
  Parallax,
  PathDraw,
  Timeline,
  TimelineStep,
  ViewTransition,
  useViewTransition,
  ScrollDriven,
  ScrollProgressBar,
  TypingDots,
  Typewriter,
} = await import('./index');

describe('reduced-motion 组件级降级', () => {
  it('过渡四件套保持意图状态机且不报错', () => {
    render(
      <>
        <Slide visible>滑入</Slide>
        <Fade visible={false}>淡出</Fade>
        <Zoom visible>缩放</Zoom>
        <Collapse open>折叠</Collapse>
      </>,
    );
    expect(screen.getByText('滑入').getAttribute('data-motion-state')).toBe(
      'entered',
    );
    expect(screen.getByText('淡出').getAttribute('data-motion-state')).toBe(
      'exited',
    );
    expect(screen.getByText('缩放').getAttribute('data-motion-state')).toBe(
      'entered',
    );
    expect(screen.getByText('折叠')).toBeTruthy();
  });

  it('InViewport / Keyframes / FlipList / PageTransition 静态降级渲染', () => {
    const { container } = render(
      <>
        <InViewport>
          <span>视口静态</span>
        </InViewport>
        <Keyframes animate={{ opacity: [0, 1] }}>关键帧静态</Keyframes>
        <FlipList items={[{ id: '1', node: '列表项1' }]} />
        <PageTransition transitionKey="/home">
          <span>首页静态</span>
        </PageTransition>
      </>,
    );
    expect(screen.getByText('视口静态')).toBeTruthy();
    expect(screen.getByText('关键帧静态')).toBeTruthy();
    expect(screen.getByText('列表项1')).toBeTruthy();
    expect(screen.getByText('首页静态')).toBeTruthy();
    expect(container.querySelectorAll('li')).toHaveLength(1);
  });

  it('Parallax / PathDraw / Timeline / ScrollDriven / ScrollProgressBar 正确降级', () => {
    const { container } = render(
      <>
        <Parallax layers={[{ speed: 0.5, node: <span>视差层</span> }]} />
        <PathDraw paths={['M0 0 L10 10']} />
        <Timeline>
          <TimelineStep at={0.3}>
            <span>时间线静态</span>
          </TimelineStep>
        </Timeline>
        <ScrollDriven>
          {(progress) => <span data-testid="sd-val">{progress.get()}</span>}
        </ScrollDriven>
        <ScrollProgressBar />
      </>,
    );
    expect(screen.getByText('视差层')).toBeTruthy();
    expect(container.querySelectorAll('path')).toHaveLength(1);
    expect(screen.getByText('时间线静态')).toBeTruthy();
    // reduced-motion 下 ScrollDriven 直接给静态终态进度 1，ScrollProgressBar 不渲染
    expect(screen.getByTestId('sd-val').textContent).toBe('1');
    expect(container.querySelector('[style*="position: fixed"]')).toBeNull();
  });

  it('ViewTransition 不注入 viewTransitionName，useViewTransition 跳过原生 API 同步执行', () => {
    const startVT = vi.fn();
    (
      document as unknown as { startViewTransition?: typeof startVT }
    ).startViewTransition = startVT;
    const runSpy = vi.fn();

    function Demo() {
      const start = useViewTransition();
      return (
        <ViewTransition name="hero">
          <button type="button" onClick={() => start(runSpy)}>
            切换
          </button>
        </ViewTransition>
      );
    }

    try {
      const { container } = render(<Demo />);
      const wrapper = container.firstElementChild as HTMLElement;
      expect(
        (wrapper.style as unknown as { viewTransitionName?: string })
          .viewTransitionName,
      ).toBeFalsy();
      screen.getByRole('button', { name: '切换' }).click();
      expect(runSpy).toHaveBeenCalledTimes(1);
      expect(startVT).not.toHaveBeenCalled();
    } finally {
      delete (document as unknown as { startViewTransition?: unknown })
        .startViewTransition;
    }
  });

  it('TypingDots 在 reduced-motion 下保留 role="status" 与 aria-label', () => {
    render(<TypingDots count={3} />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-label')).toBe('正在输入');
    expect(status.getAttribute('data-motion-state')).toBe('static');
  });

  it('Typewriter 在 reduced-motion 下更换文本会重置完成态并再次触发 onComplete', () => {
    const onComplete = vi.fn();
    const { rerender } = render(
      <Typewriter text="你好🚀" onComplete={onComplete} />,
    );
    expect(onComplete).toHaveBeenCalledTimes(1);

    rerender(<Typewriter text="世界✨" onComplete={onComplete} />);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});
