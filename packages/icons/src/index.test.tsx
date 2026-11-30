import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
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
    // 装饰性图标应对读屏隐藏，避免噪音
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it.each(iconEntries)('%s：透传 size / className / style', (_name, Icon) => {
    const { container } = render(
      <Icon size={40} className="probe" style={{ marginLeft: 3 }} />,
    );
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('40');
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('probe');
    expect(root.style.marginLeft).toBe('3px');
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
