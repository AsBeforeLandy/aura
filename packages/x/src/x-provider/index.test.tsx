import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import {
  XProvider,
  buildXThemeConfig,
  useXContext,
  type XLocale,
} from './index';

const ContextReader: React.FC = () => {
  const ctx = useXContext();
  return (
    <div
      data-testid="ctx"
      data-dark={String(ctx.dark)}
      data-compact={String(ctx.compact)}
      data-primary={ctx.colorPrimary}
      data-locale={ctx.locale.locale}
      data-algorithms={ctx.themeConfig.algorithmNames.join(',')}
    >
      {String(ctx.locale.customLabel ?? '')}
    </div>
  );
};

describe('XProvider', () => {
  it('正常：渲染 children 并透传 className / style', () => {
    const { container } = render(
      <XProvider className="custom-x" style={{ minHeight: 120 }}>
        <div>AI 内容</div>
      </XProvider>,
    );

    expect(screen.getByText('AI 内容')).toBeDefined();
    const scope = container.firstElementChild as HTMLElement;
    expect(scope.className).toContain('aura-x-provider');
    expect(scope.className).toContain('custom-x');
    expect(scope.style.minHeight).toBe('120px');
  });

  it('正常：buildXThemeConfig 亮色模式返回纯数据配置，默认算法为 default', () => {
    const config = buildXThemeConfig();

    expect(config.dark).toBe(false);
    expect(config.compact).toBe(false);
    expect(config.algorithmNames).toEqual(['default']);
    // 主色缺省为 Aura primary-700
    expect(config.token.colorPrimary).toBe('#7c3aed');
    expect(config.token.colorLink).toBe('#7c3aed');
  });

  it('边界：dark 与 compact 同时开启时 algorithmNames 按序叠加，并支持语义色覆盖', () => {
    const config = buildXThemeConfig({
      dark: true,
      compact: true,
      semantic: {
        success: '#16a34a',
        warning: '#d97706',
        error: '#dc2626',
        info: '#0284c7',
      },
    });

    expect(config.dark).toBe(true);
    expect(config.compact).toBe(true);
    expect(config.algorithmNames).toEqual(['dark', 'compact']);
    expect(config.token.colorSuccess).toBe('#16a34a');
    expect(config.token.colorWarning).toBe('#d97706');
    expect(config.token.colorError).toBe('#dc2626');
    expect(config.token.colorInfo).toBe('#0284c7');
  });

  it('异常：自定义主色覆盖 colorPrimary 与 colorLink', () => {
    const config = buildXThemeConfig({ colorPrimary: '#ff6600' });

    expect(config.token.colorPrimary).toBe('#ff6600');
    expect(config.token.colorLink).toBe('#ff6600');
  });

  it('正常：compact 模式挂载 aura-x-provider--compact 类与 data-compact 属性', () => {
    const { container } = render(
      <XProvider compact>
        <div>紧凑视图</div>
      </XProvider>,
    );

    const scope = container.firstElementChild as HTMLElement;
    expect(scope.className).toContain('aura-x-provider--compact');
    expect(scope.getAttribute('data-compact')).toBe('true');
  });

  it('正常：useXContext 可读取暗色、紧凑、主色与自定义 locale（未包裹时返回默认值）', () => {
    const { unmount } = render(<ContextReader />);
    const defaultEl = screen.getByTestId('ctx');
    expect(defaultEl.getAttribute('data-dark')).toBe('false');
    expect(defaultEl.getAttribute('data-compact')).toBe('false');
    expect(defaultEl.getAttribute('data-locale')).toBe('zh-CN');
    expect(defaultEl.getAttribute('data-algorithms')).toBe('default');
    unmount();

    const enLocale: XLocale = { locale: 'en-US', customLabel: 'Send' };
    render(
      <XProvider dark compact colorPrimary="#059669" locale={enLocale}>
        <ContextReader />
      </XProvider>,
    );

    const scopedEl = screen.getByTestId('ctx');
    expect(scopedEl.getAttribute('data-dark')).toBe('true');
    expect(scopedEl.getAttribute('data-compact')).toBe('true');
    expect(scopedEl.getAttribute('data-primary')).toBe('#059669');
    expect(scopedEl.getAttribute('data-locale')).toBe('en-US');
    expect(scopedEl.getAttribute('data-algorithms')).toBe('dark,compact');
    expect(scopedEl.textContent).toBe('Send');
  });

  it('正常：SSR（renderToStaticMarkup）零报错产出预期标记', () => {
    const html = renderToStaticMarkup(
      <XProvider
        dark
        compact
        colorPrimary="#2563eb"
        locale={{ locale: 'en-US' }}
      >
        <ContextReader />
      </XProvider>,
    );

    expect(html).toContain('aura-x-provider--compact');
    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('--aura-x-accent:#2563eb');
    expect(html).toContain('data-locale="en-US"');
  });
});

describe('XProvider 主题派生', () => {
  it('M5+: colorPrimary 注入派生品牌变量，dark 作用域化 data-theme', () => {
    const { container } = render(
      <XProvider colorPrimary="#2563eb" dark>
        <div>child</div>
      </XProvider>,
    );

    const scope = container.firstElementChild as HTMLElement;
    expect(scope.getAttribute('data-theme')).toBe('dark');
    const style = scope.getAttribute('style') ?? '';
    expect(style).toContain('--aura-x-accent');
    expect(style).toContain('#2563eb');
    expect(screen.getByText('child')).toBeDefined();
  });

  it('M5+: 未传 colorPrimary 时不注入派生变量（保持主题默认）', () => {
    const { container } = render(
      <XProvider>
        <div>child</div>
      </XProvider>,
    );

    const scope = container.firstElementChild as HTMLElement;
    expect(scope.getAttribute('data-theme')).toBeNull();
    expect(scope.getAttribute('data-compact')).toBeNull();
    expect(scope.getAttribute('style') ?? '').not.toContain('--aura-x-accent');
  });

  it('异常：传入非法主色时不抛错且不注入无效派生变量', () => {
    const { container } = render(
      <XProvider colorPrimary="not-a-hex">
        <div>fallback</div>
      </XProvider>,
    );

    const scope = container.firstElementChild as HTMLElement;
    expect(scope.getAttribute('style') ?? '').not.toContain('--aura-x-accent');
    expect(screen.getByText('fallback')).toBeDefined();
  });

  it('边界：响应 <html> 双轴属性变化而不崩溃', async () => {
    const { unmount } = render(
      <XProvider>
        <ContextReader />
      </XProvider>,
    );

    await act(async () => {
      document.documentElement.setAttribute('data-palette', 'ocean');
      await Promise.resolve();
    });

    expect(screen.getByTestId('ctx')).toBeDefined();
    unmount();
    document.documentElement.removeAttribute('data-palette');
  });

  it('a11y：暗色 + 紧凑模式无 axe 违规', async () => {
    const { container } = render(
      <XProvider dark compact colorPrimary="#2563eb">
        <p>主题作用域内容</p>
      </XProvider>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
