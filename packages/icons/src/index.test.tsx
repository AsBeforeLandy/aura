import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import * as Icons from './index';

/** 从入口导出中筛出 React 组件（函数组件 / forwardRef / memo），排除色彩常量 */
const iconEntries = Object.entries(Icons).filter(([, value]) => {
  if (typeof value === 'function') return true;
  return (
    typeof value === 'object' &&
    value !== null &&
    '$$typeof' in (value as Record<string, unknown>)
  );
}) as [string, React.ComponentType<Record<string, unknown>>][];

describe('@aura-react-comp/icons', () => {
  it('入口导出了完整的图标集合（防止误删导出）', () => {
    expect(iconEntries.length).toBeGreaterThanOrEqual(70);
  });

  it.each(iconEntries)('%s：默认渲染符合尺寸约定的装饰性 SVG', (name, Icon) => {
    const { container } = render(<Icon />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    // 功能图标默认 24×24；结果页状态图标 72×72；空状态插画 200×160；结果页插画 200×120
    let expectedWidth = '24';
    let expectedHeight = '24';
    if (name.startsWith('Result')) {
      expectedWidth = '72';
      expectedHeight = '72';
    } else if (name.startsWith('Empty')) {
      expectedWidth = '200';
      expectedHeight = '160';
    } else if (/^(NotFound|Forbidden|ServerError)$/.test(name)) {
      expectedWidth = '200';
      expectedHeight = '120';
    }
    expect(svg?.getAttribute('width')).toBe(expectedWidth);
    expect(svg?.getAttribute('height')).toBe(expectedHeight);
    expect(svg?.getAttribute('viewBox')).toBeTruthy();
    expect(svg?.getAttribute('focusable')).toBe('false');
    // 装饰性图标应对读屏隐藏且不挂矛盾的 role="img"
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.getAttribute('role')).toBeNull();
  });

  it.each(iconEntries)(
    '%s：支持 forwardRef、size / className / style 与原生 span 属性透传',
    (_name, Icon) => {
      const ref = React.createRef<HTMLSpanElement>();
      const onClick = vi.fn();
      const { container } = render(
        <Icon
          ref={ref}
          size={40}
          className="probe"
          style={{ marginLeft: 3 }}
          data-testid="icon-probe"
          onClick={onClick}
        />,
      );
      const svg = container.querySelector('svg');
      expect(svg?.getAttribute('width')).toBe('40');
      const root = container.firstElementChild as HTMLElement;
      expect(ref.current).toBe(root);
      expect(ref.current?.tagName).toBe('SPAN');
      expect(root.className).toContain('probe');
      expect(root.style.marginLeft).toBe('3px');
      expect(root.getAttribute('data-testid')).toBe('icon-probe');
      fireEvent.click(root);
      expect(onClick).toHaveBeenCalledTimes(1);
    },
  );

  it('语义无障碍：传入 title 或 aria-label 时移除 aria-hidden 并设置 role="img"', () => {
    // 传 title：在 <svg> 内渲染 <title> 且移除 aria-hidden
    const { container: c1 } = render(<Icons.Close title="关闭窗口" />);
    const span1 = c1.firstElementChild as HTMLElement;
    expect(span1.getAttribute('role')).toBe('img');
    expect(span1.getAttribute('aria-hidden')).toBeNull();
    expect(c1.querySelector('svg > title')?.textContent).toBe('关闭窗口');

    // 传 aria-label：设置 role="img" 与 aria-label 且移除 aria-hidden
    const { container: c2 } = render(
      <Icons.CheckCircleTwoTone aria-label="已完成" />,
    );
    const span2 = c2.firstElementChild as HTMLElement;
    expect(span2.getAttribute('role')).toBe('img');
    expect(span2.getAttribute('aria-label')).toBe('已完成');
    expect(span2.getAttribute('aria-hidden')).toBeNull();
    expect(c2.querySelector('svg > title')).toBeNull();

    // StarHalf 同样支持 forwardRef 与无障碍语义
    const starRef = React.createRef<HTMLSpanElement>();
    const { container: c3 } = render(
      <Icons.StarHalf ref={starRef} title="半星评分" half="right" />,
    );
    const span3 = c3.firstElementChild as HTMLElement;
    expect(starRef.current).toBe(span3);
    expect(span3.getAttribute('role')).toBe('img');
    expect(span3.getAttribute('aria-hidden')).toBeNull();
    expect(c3.querySelector('svg > title')?.textContent).toBe('半星评分');
  });

  it('色彩常量与等级映射保持同源结构', () => {
    expect(Icons.ICON_MULTI.violet).toBe('#7C3AED');
    expect(Object.keys(Icons.ICON_MONO_LIGHT)).toEqual([
      'm1',
      'm2',
      'm3',
      'm4',
    ]);
    expect(Icons.ICON_MONO_STRICT.s2).toBe(Icons.ICON_MULTI.violet);
  });
});
