import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { Anchor, type AnchorLinkItemProps } from './index';
import {
  computeScrollTargetTop,
  extractAnchorId,
  flattenAnchorLinks,
  getRelativeOffsetTop,
  resolveActiveAnchor,
} from './utils';

const ITEMS: AnchorLinkItemProps[] = [
  { key: 's1', href: '#sec-1', title: '第一章' },
  {
    key: 's2',
    href: '#sec-2',
    title: '第二章',
    children: [{ key: 's2-1', href: '#sec-2-1', title: '第二节' }],
  },
  { key: 's3', href: '#sec-3', title: '第三章' },
];

describe('Anchor utils', () => {
  it('should flatten nested links in depth-first order', () => {
    expect(flattenAnchorLinks(ITEMS)).toEqual([
      '#sec-1',
      '#sec-2',
      '#sec-2-1',
      '#sec-3',
    ]);
    expect(flattenAnchorLinks([])).toEqual([]);
  });

  it('should extract anchor id from hash hrefs', () => {
    expect(extractAnchorId('#sec-1')).toBe('sec-1');
    expect(extractAnchorId('/docs#intro')).toBe('intro');
    expect(extractAnchorId('#%E4%B8%AD%E6%96%87')).toBe('中文');
    expect(extractAnchorId('#%E0%A4%A')).toBe('%E0%A4%A');
    expect(extractAnchorId('https://example.com')).toBeNull();
    expect(extractAnchorId('#')).toBeNull();
    expect(extractAnchorId(null as unknown as string)).toBeNull();
  });

  it('should compute relative offset and scroll target for window container', () => {
    const target = document.createElement('div');
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
      top: 150,
      bottom: 250,
      left: 0,
      right: 300,
      width: 300,
      height: 100,
      x: 0,
      y: 150,
      toJSON: () => ({}),
    });
    expect(getRelativeOffsetTop(target, window)).toBe(150);
    expect(computeScrollTargetTop(target, window, 30)).toBe(120);
  });

  it('should resolve active anchor using offset and bounds', () => {
    const sections = [
      { href: '#sec-1', top: -120 },
      { href: '#sec-2', top: -10 },
      { href: '#sec-3', top: 240 },
    ];
    expect(resolveActiveAnchor(sections, 0, 5)).toBe('#sec-2');
    expect(resolveActiveAnchor([{ href: '#sec-3', top: 100 }], 0, 5)).toBe('');
    // 当 top 恰好落在 offset + bounds 内时命中
    expect(resolveActiveAnchor([{ href: '#sec-1', top: 25 }], 20, 5)).toBe(
      '#sec-1',
    );
  });

  it('should compute relative offset and target scrollTop for custom container', () => {
    const container = document.createElement('div');
    const target = document.createElement('div');
    container.scrollTop = 100;
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      top: 50,
      bottom: 350,
      left: 0,
      right: 300,
      width: 300,
      height: 300,
      x: 0,
      y: 50,
      toJSON: () => ({}),
    });
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
      top: 170,
      bottom: 270,
      left: 0,
      right: 300,
      width: 300,
      height: 100,
      x: 0,
      y: 170,
      toJSON: () => ({}),
    });

    expect(getRelativeOffsetTop(target, container)).toBe(120);
    expect(computeScrollTargetTop(target, container, 20)).toBe(200);
  });
});

describe('Anchor', () => {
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
  it('should render vertical nested items with affix sticky style and nav aria-label', () => {
    const { container, getByRole, getByText } = render(
      <Anchor items={ITEMS} offsetTop={24} className="my-anchor" />,
    );

    const nav = getByRole('navigation');
    expect(nav.getAttribute('aria-label')).toBe('页内锚点导航');
    expect(nav.classList.contains('aura-anchor-vertical')).toBe(true);
    expect(nav.classList.contains('aura-anchor-affix')).toBe(true);
    expect(nav.classList.contains('my-anchor')).toBe(true);
    expect(nav.style.top).toBe('24px');

    expect(getByText('第一章')).toBeDefined();
    expect(getByText('第二节')).toBeDefined();
    expect(container.querySelectorAll('.aura-anchor-link').length).toBe(4);
  });

  it('should render horizontal direction and English aria-label under enUS locale', () => {
    const { getByRole } = render(
      <ConfigProvider locale={enUS}>
        <Anchor direction="horizontal" affix={false} items={ITEMS} />
      </ConfigProvider>,
    );

    const nav = getByRole('navigation');
    expect(nav.getAttribute('aria-label')).toBe('Anchor navigation');
    expect(nav.classList.contains('aura-anchor-horizontal')).toBe(true);
    expect(nav.classList.contains('aura-anchor-affix')).toBe(false);
  });

  it('should scroll smoothly, update active link, and trigger onClick/onChange', () => {
    const scrollBox = document.createElement('div');
    scrollBox.scrollTop = 0;
    const scrollToMock = vi.fn();
    scrollBox.scrollTo = scrollToMock;

    const sec1 = document.createElement('div');
    sec1.id = 'sec-1';
    const sec2 = document.createElement('div');
    sec2.id = 'sec-2';
    document.body.appendChild(scrollBox);
    scrollBox.appendChild(sec1);
    scrollBox.appendChild(sec2);

    vi.spyOn(scrollBox, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 400,
      left: 0,
      right: 400,
      width: 400,
      height: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(sec1, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 200,
      left: 0,
      right: 400,
      width: 400,
      height: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(sec2, 'getBoundingClientRect').mockReturnValue({
      top: 220,
      bottom: 420,
      left: 0,
      right: 400,
      width: 400,
      height: 200,
      x: 0,
      y: 220,
      toJSON: () => ({}),
    });

    const handleChange = vi.fn();
    const handleClick = vi.fn();
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    const { getByText } = render(
      <Anchor
        items={ITEMS}
        replace
        targetOffset={10}
        getContainer={() => scrollBox}
        onChange={handleChange}
        onClick={handleClick}
      />,
    );

    // 初始同步命中 #sec-1
    expect(handleChange).toHaveBeenCalledWith('#sec-1');
    const link1 = getByText('第一章').closest('a')!;
    expect(link1.getAttribute('aria-current')).toBe('location');

    // 点击第二章触发平滑滚动和 replaceState
    const link2 = getByText('第二章').closest('a')!;
    fireEvent.click(link2);
    expect(handleClick).toHaveBeenCalledTimes(1);
    expect(scrollToMock).toHaveBeenCalledWith({ top: 210, behavior: 'smooth' });
    expect(replaceSpy).toHaveBeenCalledWith(null, '', '#sec-2');
    expect(handleChange).toHaveBeenLastCalledWith('#sec-2');
    expect(link2.getAttribute('aria-current')).toBe('location');

    // 模拟滚动使 sec2 进入阈值
    vi.spyOn(sec1, 'getBoundingClientRect').mockReturnValue({
      top: -210,
      bottom: -10,
      left: 0,
      right: 400,
      width: 400,
      height: 200,
      x: 0,
      y: -210,
      toJSON: () => ({}),
    });
    vi.spyOn(sec2, 'getBoundingClientRect').mockReturnValue({
      top: 5,
      bottom: 205,
      left: 0,
      right: 400,
      width: 400,
      height: 200,
      x: 0,
      y: 5,
      toJSON: () => ({}),
    });
    act(() => {
      fireEvent.scroll(scrollBox);
    });
    expect(link2.getAttribute('aria-current')).toBe('location');

    document.body.removeChild(scrollBox);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should respect preventDefault in onClick and custom getCurrentAnchor', () => {
    const handleChange = vi.fn();
    const { getByText } = render(
      <Anchor
        items={ITEMS}
        getCurrentAnchor={() => '#sec-3'}
        onClick={(e) => e.preventDefault()}
        onChange={handleChange}
      />,
    );

    const link3 = getByText('第三章').closest('a')!;
    expect(link3.getAttribute('aria-current')).toBe('location');

    fireEvent.click(getByText('第一章').closest('a')!);
    expect(link3.getAttribute('aria-current')).toBe('location');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should handle window scroll, pushState, non-hash link, fallback scrollTop, and rAF cleanup', () => {
    const targetEl = document.createElement('div');
    targetEl.id = 'win-sec-1';
    document.body.appendChild(targetEl);
    vi.spyOn(targetEl, 'getBoundingClientRect').mockReturnValue({
      top: 80,
      bottom: 180,
      left: 0,
      right: 300,
      width: 300,
      height: 100,
      x: 0,
      y: 80,
      toJSON: () => ({}),
    });

    const winScrollTo = vi
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});
    const pushSpy = vi.spyOn(window.history, 'pushState');

    const { getByText, unmount } = render(
      <Anchor
        items={[
          { key: 'w1', href: '#win-sec-1', title: '窗口章节' },
          { key: 'ext', href: 'https://example.com', title: '外链' },
        ]}
      />,
    );

    // 点击窗口内锚点触发 window.scrollTo 与 pushState
    fireEvent.click(getByText('窗口章节').closest('a')!);
    expect(winScrollTo).toHaveBeenCalledWith({ top: 80, behavior: 'smooth' });
    expect(pushSpy).toHaveBeenCalledWith(null, '', '#win-sec-1');

    // 点击外链触发点击事件且不按页内锚点拦截（测试内拦截默认跳转避免 jsdom navigation 警告）
    const extLink = getByText('外链').closest('a')!;
    const preventNav = (e: MouseEvent) => e.preventDefault();
    extLink.addEventListener('click', preventNav);
    fireEvent.click(extLink);
    extLink.removeEventListener('click', preventNav);

    // 验证异步 rAF 卸载清理
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 77);
    fireEvent.scroll(window);
    unmount();
    expect(cancelSpy).toHaveBeenCalledWith(77);

    // 验证无 scrollTo 方法的容器回退直接赋值 scrollTop
    const plainBox = document.createElement('div');
    plainBox.scrollTop = 0;
    Object.defineProperty(plainBox, 'scrollTo', { value: undefined });
    const { getByText: getByText2 } = render(
      <Anchor
        items={[{ key: 'w1', href: '#win-sec-1', title: '回退滚动' }]}
        getContainer={() => plainBox}
      />,
    );
    fireEvent.click(getByText2('回退滚动').closest('a')!);
    expect(plainBox.scrollTop).toBe(80);

    document.body.removeChild(targetEl);
  });

  it('should handle empty or invalid items without throwing', () => {
    expect(() =>
      render(<Anchor items={null as unknown as AnchorLinkItemProps[]} />),
    ).not.toThrow();
  });
});
