import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { Skeleton } from './index';

describe('Skeleton', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render default skeleton with title, 3 paragraph rows and active class', () => {
    const { container, getByRole } = render(<Skeleton />);
    const root = getByRole('status');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.classList.contains('aura-skeleton')).toBe(true);
    expect(root.classList.contains('aura-skeleton-active')).toBe(true);
    expect(container.querySelector('.aura-skeleton-title')).not.toBeNull();
    const rows = container.querySelectorAll('.aura-skeleton-paragraph li');
    expect(rows.length).toBe(3);
    expect((rows[2] as HTMLLIElement).style.width).toBe('61%');
  });

  it('should render children directly when loading=false', () => {
    const { getByText, queryByRole } = render(
      <Skeleton loading={false}>
        <p>已加载真实内容</p>
      </Skeleton>,
    );
    expect(queryByRole('status')).toBeNull();
    expect(getByText('已加载真实内容')).toBeDefined();
  });

  it('should render avatar, round, custom title and paragraph options', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(
      <Skeleton
        ref={ref}
        active={false}
        round
        avatar={{ size: 'lg', shape: 'square' }}
        title={{ width: '50%' }}
        paragraph={{ rows: 4, width: ['100%', '90%', '80%', '40%'] }}
        className="custom-sk"
      />,
    );
    expect(ref.current?.classList.contains('aura-skeleton-round')).toBe(true);
    expect(ref.current?.classList.contains('aura-skeleton-active')).toBe(false);
    expect(ref.current?.classList.contains('custom-sk')).toBe(true);
    const avatarEl = container.querySelector(
      '.aura-skeleton-avatar',
    ) as HTMLSpanElement;
    expect(avatarEl.classList.contains('aura-skeleton-avatar-square')).toBe(
      true,
    );
    expect(avatarEl.style.width).toBe('52px');
    const titleEl = container.querySelector(
      '.aura-skeleton-title',
    ) as HTMLDivElement;
    expect(titleEl.style.width).toBe('50%');
    const rows = container.querySelectorAll('.aura-skeleton-paragraph li');
    expect(rows.length).toBe(4);
    expect((rows[3] as HTMLLIElement).style.width).toBe('40%');
  });

  it('should render compound elements Button, Avatar, Input and Image', () => {
    const { container } = render(
      <div>
        <Skeleton.Button size="sm" shape="round" block />
        <Skeleton.Button size="lg" shape="circle" active={false} />
        <Skeleton.Avatar size={64} shape="circle" />
        <Skeleton.Input size="lg" block />
        <Skeleton.Image width={120} height={80} />
      </div>,
    );

    expect(container.querySelector('.aura-skeleton-button-sm')).not.toBeNull();
    expect(
      container.querySelector('.aura-skeleton-button-round'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-skeleton-button-circle'),
    ).not.toBeNull();
    const avatar = container.querySelector(
      '.aura-skeleton-avatar',
    ) as HTMLSpanElement;
    expect(avatar.style.width).toBe('64px');
    expect(container.querySelector('.aura-skeleton-input-lg')).not.toBeNull();
    const img = container.querySelector(
      '.aura-skeleton-image',
    ) as HTMLDivElement;
    expect(img.style.width).toBe('120px');
    expect(img.style.height).toBe('80px');
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support avatar=true with title=false and single paragraph width string', () => {
    const { container } = render(
      <Skeleton avatar title={false} paragraph={{ width: '75%' }} />,
    );
    expect(container.querySelector('.aura-skeleton-title')).toBeNull();
    const rows = container.querySelectorAll('.aura-skeleton-paragraph li');
    expect(rows.length).toBe(2);
    expect((rows[1] as HTMLLIElement).style.width).toBe('75%');
  });

  it('should handle title=false and paragraph=false cleanly', () => {
    const { container } = render(
      <Skeleton avatar title={false} paragraph={false} />,
    );
    expect(container.querySelector('.aura-skeleton-avatar')).not.toBeNull();
    expect(container.querySelector('.aura-skeleton-content')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should clamp negative or NaN paragraph rows safely', () => {
    const { container, rerender } = render(
      <Skeleton paragraph={{ rows: -5 }} />,
    );
    expect(
      container.querySelectorAll('.aura-skeleton-paragraph li').length,
    ).toBe(0);

    rerender(<Skeleton paragraph={{ rows: Number.NaN }} />);
    expect(
      container.querySelectorAll('.aura-skeleton-paragraph li').length,
    ).toBe(3);
  });

  // ── Skeleton.Node 与 useComponentSize 继承 ──────────────
  it('should render Skeleton.Node and inherit ConfigProvider size', () => {
    const { container, getByTestId } = render(
      <ConfigProvider size="lg">
        <Skeleton.Button />
        <Skeleton.Input />
        <Skeleton.Avatar />
        <Skeleton.Node width={160} height={60} fullSize>
          <span data-testid="custom-node">占位图形</span>
        </Skeleton.Node>
      </ConfigProvider>,
    );
    expect(container.querySelector('.aura-skeleton-button-lg')).not.toBeNull();
    expect(container.querySelector('.aura-skeleton-input-lg')).not.toBeNull();
    const avatar = container.querySelector(
      '.aura-skeleton-avatar',
    ) as HTMLElement;
    expect(avatar.style.width).toBe('52px');

    const nodeEl = container.querySelector(
      '.aura-skeleton-node',
    ) as HTMLElement;
    expect(nodeEl).not.toBeNull();
    expect(nodeEl.classList.contains('aura-skeleton-block')).toBe(true);
    expect(nodeEl.style.width).toBe('160px');
    expect(nodeEl.style.height).toBe('60px');
    expect(getByTestId('custom-node').textContent).toBe('占位图形');
    expect(Skeleton.Node.displayName).toBe('Skeleton.Node');
  });
});
