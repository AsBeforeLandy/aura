import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  FocusRing,
  InViewport,
  LayoutGroup,
  Magnetic,
  Reveal,
  SkeletonShimmer,
} from '../index';

/** primitive 剩余组件的意图断言（第三批） */

describe('Reveal', () => {
  it.each(['fade', 'blur', 'mask', 'scale'] as const)(
    'variant=%s 渲染 children',
    (variant) => {
      render(
        <Reveal variant={variant}>
          <div>揭示内容</div>
        </Reveal>,
      );
      expect(screen.getByText('揭示内容')).toBeTruthy();
    },
  );

  it('index 错峰不改变渲染结果', () => {
    render(
      <div>
        <Reveal index={0}>
          <span>第一项</span>
        </Reveal>
        <Reveal index={3}>
          <span>第四项</span>
        </Reveal>
      </div>,
    );
    expect(screen.getByText('第一项')).toBeTruthy();
    expect(screen.getByText('第四项')).toBeTruthy();
  });

  it('未进入视口前保持初始隐藏态（不被 animate 提前冲掉）', () => {
    const { container } = render(
      <>
        <Reveal variant="fade">
          <div>淡入揭示</div>
        </Reveal>
        <Reveal variant="mask">
          <div>遮罩揭示</div>
        </Reveal>
      </>,
    );
    const nodes = container.children;
    expect((nodes[0] as HTMLElement).style.opacity).toBe('0');
    expect((nodes[1] as HTMLElement).style.opacity).toBe('0');
  });
});

describe('InViewport', () => {
  it('渲染 children（whileInView 由引擎接管）', () => {
    render(
      <InViewport>
        <div>视口触发内容</div>
      </InViewport>,
    );
    expect(screen.getByText('视口触发内容')).toBeTruthy();
  });

  it('offset=0 只淡入不位移', () => {
    const { container } = render(
      <InViewport offset={0}>
        <div>纯淡入</div>
      </InViewport>,
    );
    expect(container.firstElementChild).toBeTruthy();
  });
});

describe('Magnetic', () => {
  it('渲染 children 且鼠标移动不报错', () => {
    const { container } = render(
      <Magnetic strength={0.5}>
        <button type="button">磁吸按钮</button>
      </Magnetic>,
    );
    const btn = screen.getByRole('button', { name: /磁吸按钮/ });
    expect(() => {
      fireEvent.mouseMove(container.firstElementChild as Element, {
        clientX: 20,
        clientY: 10,
      });
    }).not.toThrow();
    expect(btn).toBeTruthy();
  });
});

describe('SkeletonShimmer', () => {
  it('渲染容器与扫光层', () => {
    const { container } = render(<SkeletonShimmer width={200} height={16} />);
    // 容器 + aria-hidden 扫光层
    expect(container.firstElementChild).toBeTruthy();
    expect(container.querySelector('[aria-hidden]')).toBeTruthy();
  });

  it('index 与自定义半径不报错', () => {
    const { container } = render(
      <SkeletonShimmer index={3} radius={12} width="60%" />,
    );
    expect(container.firstElementChild).toBeTruthy();
  });
});

describe('FocusRing', () => {
  it('初始不渲染环，子元素聚焦后出现装饰环', () => {
    const { container } = render(
      <FocusRing>
        <button type="button">聚焦我</button>
      </FocusRing>,
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host.querySelector('[aria-hidden]')).toBeNull();

    const btn = screen.getByRole('button', { name: '聚焦我' });
    fireEvent.focusIn(btn);
    expect(host.querySelector('[aria-hidden]')).toBeTruthy();

    fireEvent.focusOut(btn);
    expect(host.querySelector('[aria-hidden]')).toBeNull();
  });

  it('忽略容器自身获焦，且容器内兄弟元素间切焦点不清空焦点环', () => {
    const { container } = render(
      <FocusRing>
        <button type="button">按钮A</button>
        <button type="button">按钮B</button>
      </FocusRing>,
    );
    const host = container.firstElementChild as HTMLElement;

    // 容器自身（tabIndex=-1）点击获焦时不应出现环
    fireEvent.focusIn(host);
    expect(host.querySelector('[aria-hidden]')).toBeNull();

    const btnA = screen.getByRole('button', { name: '按钮A' });
    const btnB = screen.getByRole('button', { name: '按钮B' });
    fireEvent.focusIn(btnA);
    expect(host.querySelector('[aria-hidden]')).toBeTruthy();

    // 焦点移向同容器内兄弟元素 btnB，不应闪烁移除环
    fireEvent.focusOut(btnA, { relatedTarget: btnB });
    expect(host.querySelector('[aria-hidden]')).toBeTruthy();

    // 焦点移出容器外，环才消失
    fireEvent.focusOut(btnB, { relatedTarget: document.body });
    expect(host.querySelector('[aria-hidden]')).toBeNull();
  });
});

describe('LayoutGroup', () => {
  it('渲染 children 并透传布局上下文', () => {
    render(
      <LayoutGroup>
        <div>共享元素内容</div>
      </LayoutGroup>,
    );
    expect(screen.getByText('共享元素内容')).toBeTruthy();
  });
});
