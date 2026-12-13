import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArtifactPanel } from './index';

const writeText = vi.fn<[string], Promise<void>>();

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: undefined,
    configurable: true,
    writable: true,
  });
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('ArtifactPanel', () => {
  // ── 正常 ──────────────────────────────────────────
  it('正常：code 类型默认展示代码高亮，无预览能力时隐藏视图切换；传 renderPreview 时可切换', () => {
    const onViewChange = vi.fn();
    const { container, rerender } = render(
      <ArtifactPanel
        title="App.tsx"
        subtitle="v1"
        type="code"
        content="const x = 1;"
        onViewChange={onViewChange}
      />,
    );

    expect(screen.getByText('App.tsx')).toBeDefined();
    expect(screen.getByText('v1')).toBeDefined();
    expect(screen.getByText('tsx')).toBeDefined();
    expect(container.querySelector('pre')?.className).toContain('language-tsx');
    // code 无 renderPreview 时无预览能力，隐藏视图切换组
    expect(screen.queryByRole('button', { name: '预览' })).toBeNull();

    // 传入 renderPreview 后展示视图切换并可切换
    rerender(
      <ArtifactPanel
        title="App.tsx"
        subtitle="v1"
        type="code"
        content="const x = 1;"
        renderPreview={() => <div data-testid="code-preview">预览态</div>}
        onViewChange={onViewChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '预览' }));
    expect(onViewChange).toHaveBeenCalledWith('preview');
    expect(screen.getByTestId('code-preview')).toBeDefined();

    // 重复点击当前视图不重复触发
    fireEvent.click(screen.getByRole('button', { name: '预览' }));
    expect(onViewChange).toHaveBeenCalledTimes(1);
  });

  it('正常：html 类型预览使用 sandbox="allow-scripts" iframe，切到 code 显示高亮源码', () => {
    const html = '<h1>Hello Sandbox</h1>';
    const { container } = render(
      <ArtifactPanel title="落地页原型" type="html" content={html} />,
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('sandbox')).toBe('allow-scripts');
    expect(iframe?.getAttribute('srcdoc')).toBe(html);
    expect(iframe?.getAttribute('title')).toBe('落地页原型');

    fireEvent.click(screen.getByRole('button', { name: '代码' }));
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('pre')?.className).toContain(
      'language-html',
    );
  });

  it('正常：markdown 类型复用 MarkdownContent 渲染，custom 类型支持 renderPreview', () => {
    const { rerender } = render(
      <ArtifactPanel
        title="方案文档"
        type="markdown"
        content={'# 标题一\n\n正文段落'}
      />,
    );

    expect(screen.getByRole('heading', { name: '标题一' })).toBeDefined();
    expect(screen.getByText('正文段落')).toBeDefined();

    rerender(
      <ArtifactPanel
        title="自定义图表"
        type="custom"
        content="raw-data"
        renderPreview={() => <div data-testid="custom-canvas">自定义画布</div>}
      />,
    );
    expect(screen.getByTestId('custom-canvas')).toBeDefined();
  });

  it('正常：受控 view 与受控 fullscreen 严格听从外部属性并触发回调', () => {
    const onViewChange = vi.fn();
    const onFullscreenChange = vi.fn();
    const { container, rerender } = render(
      <ArtifactPanel
        title="受控面板"
        type="markdown"
        content="hello"
        view="preview"
        onViewChange={onViewChange}
        fullscreen={false}
        onFullscreenChange={onFullscreenChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '代码' }));
    expect(onViewChange).toHaveBeenCalledWith('code');
    // 受控 view 仍停留在 preview
    expect(
      container.querySelector('.aura-x-artifact-panel-preview-markdown'),
    ).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '全屏' }));
    expect(onFullscreenChange).toHaveBeenCalledWith(true);
    expect(
      container.querySelector('.aura-x-artifact-panel--fullscreen'),
    ).toBeNull();

    rerender(
      <ArtifactPanel
        title="受控面板"
        type="markdown"
        content="hello"
        view="code"
        onViewChange={onViewChange}
        fullscreen
        onFullscreenChange={onFullscreenChange}
      />,
    );
    expect(
      container.querySelector('.aura-x-artifact-panel--fullscreen'),
    ).not.toBeNull();

    // 全屏下按 Escape 回调 false
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onFullscreenChange).toHaveBeenCalledWith(false);
  });

  it('正常：复制反馈、文件下载（创建并立即 revoke URL）、非受控全屏与关闭回调', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const onFullscreenChange = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:mock-artifact');
    const revokeObjectURL = vi.fn();
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
      writable: true,
    });

    const { container } = render(
      <ArtifactPanel
        title="脚本.ts"
        type="code"
        language="ts"
        content="export const ok = 1;"
        downloadable
        filename="demo.ts"
        extra={<span>extra-tag</span>}
        onFullscreenChange={onFullscreenChange}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('extra-tag')).toBeDefined();

    // 复制并定时恢复
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制' }));
    });
    expect(writeText).toHaveBeenCalledWith('export const ok = 1;');
    expect(screen.getByText('已复制')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText('复制')).toBeDefined();

    // 下载：创建 Blob URL 并延后 1000ms revoke，确保浏览器开始下载
    fireEvent.click(screen.getByRole('button', { name: '下载' }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-artifact');

    // 非受控全屏切换
    fireEvent.click(screen.getByRole('button', { name: '全屏' }));
    expect(onFullscreenChange).toHaveBeenCalledWith(true);
    expect(
      container.querySelector('.aura-x-artifact-panel--fullscreen'),
    ).not.toBeNull();

    // Escape 退出非受控全屏
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onFullscreenChange).toHaveBeenCalledWith(false);
    expect(
      container.querySelector('.aura-x-artifact-panel--fullscreen'),
    ).toBeNull();

    // 关闭回调
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：空内容在预览与代码视图均显示占位，复制与下载按钮自动禁用', () => {
    const { rerender } = render(
      <ArtifactPanel title="空白面板" type="html" content="" downloadable />,
    );

    expect(screen.getByText('暂无预览内容')).toBeDefined();
    expect(
      (screen.getByRole('button', { name: '复制' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: '下载' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '代码' }));
    expect(screen.getByText('暂无源码内容')).toBeDefined();

    // custom 无 renderPreview 且有内容时按纯文本展示
    rerender(
      <ArtifactPanel
        title={<span>非字符串标题</span>}
        type="custom"
        content="纯文本预览"
        defaultView="preview"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '预览' }));
    expect(screen.getByText('纯文本预览')).toBeDefined();
  });

  // ── 异常 ──────────────────────────────────────────
  it('异常：剪贴板不可用或写入拒绝时不崩溃且不进入已复制状态', async () => {
    writeText.mockRejectedValueOnce(new Error('permission denied'));
    render(
      <ArtifactPanel title="异常测试" type="code" content="const a = 1;" />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制' }));
    });
    expect(screen.queryByText('已复制')).toBeNull();

    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制' }));
    });
    expect(screen.queryByText('已复制')).toBeNull();
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：Markdown 预览、HTML 沙箱预览与代码视图均无 axe 违规', async () => {
    const { container, rerender } = render(
      <ArtifactPanel
        title="可访问文档"
        subtitle="doc.md"
        type="markdown"
        content={'## 章节\n\n内容段落'}
        downloadable
        onClose={() => {}}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <ArtifactPanel
        title="可访问预览"
        subtitle="index.html"
        type="html"
        content="<p>hello</p>"
        downloadable
        onClose={() => {}}
      />,
    );
    // jsdom 下 sandbox iframe 无法建立 postMessage 通道，关闭跨 frame 扫描仍完整校验 iframe 自身属性（如 title）
    expect(await axe(container, { iframes: false })).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: '代码' }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('边界：缺省 filename 按类型自动推导，且 copyable=false 隐藏复制按钮', () => {
    const createObjectURL = vi.fn(() => 'blob:auto-name');
    const revokeObjectURL = vi.fn();
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
      writable: true,
    });

    const cases: Array<['html' | 'markdown' | 'code' | 'custom', string]> = [
      ['html', 'artifact.html'],
      ['markdown', 'artifact.md'],
      ['code', 'artifact.tsx'],
      ['custom', 'artifact.txt'],
    ];

    for (const [type, expected] of cases) {
      const { unmount } = render(
        <ArtifactPanel
          title="自动命名"
          type={type}
          content="payload"
          copyable={false}
          downloadable
        />,
      );
      expect(screen.queryByRole('button', { name: '复制' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: '下载' }));
      expect(downloads[downloads.length - 1]).toBe(expected);
      unmount();
    }
  });
});
