import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiffViewer, computeLineDiff } from './index';
import { buildSplitRows, computeDiffStats, splitDiffLines } from './utils';

describe('DiffViewer utils', () => {
  it('正常：computeLineDiff 正确识别不变、删除与新增行及行号', () => {
    const original = ['const a = 1;', 'const b = 2;', 'return a + b;'].join(
      '\n',
    );
    const modified = [
      'const a = 1;',
      'const b = 3;',
      'const c = 4;',
      'return a + b;',
    ].join('\n');

    const lines = computeLineDiff(original, modified);
    expect(lines).toEqual([
      {
        type: 'equal',
        content: 'const a = 1;',
        oldLineNumber: 1,
        newLineNumber: 1,
      },
      { type: 'remove', content: 'const b = 2;', oldLineNumber: 2 },
      { type: 'add', content: 'const b = 3;', newLineNumber: 2 },
      { type: 'add', content: 'const c = 4;', newLineNumber: 3 },
      {
        type: 'equal',
        content: 'return a + b;',
        oldLineNumber: 3,
        newLineNumber: 4,
      },
    ]);

    expect(computeDiffStats(lines)).toEqual({
      additions: 2,
      deletions: 1,
      unchanged: 2,
    });

    // 核心区含多段交错匹配，覆盖 LCS 内部 equal 与尾部剩余收尾路径
    const interleaved = computeLineDiff('a\nb\nc\nd\ne', 'x\nb\ny\nd\nz\nw');
    expect(
      interleaved.some((l) => l.type === 'equal' && l.content === 'b'),
    ).toBe(true);
    expect(
      interleaved.some((l) => l.type === 'equal' && l.content === 'd'),
    ).toBe(true);
    expect(
      interleaved.some((l) => l.type === 'remove' && l.content === 'e'),
    ).toBe(true);
    expect(interleaved.some((l) => l.type === 'add' && l.content === 'w')).toBe(
      true,
    );
  });

  it('边界：空串、纯新增、纯删除、相同文本与 CRLF 换行规范化', () => {
    expect(splitDiffLines('')).toEqual([]);
    expect(computeLineDiff('', '')).toEqual([]);
    expect(computeLineDiff('', 'line1\r\nline2')).toEqual([
      { type: 'add', content: 'line1', newLineNumber: 1 },
      { type: 'add', content: 'line2', newLineNumber: 2 },
    ]);
    expect(computeLineDiff('only-old', '')).toEqual([
      { type: 'remove', content: 'only-old', oldLineNumber: 1 },
    ]);
    expect(computeLineDiff('same\r\nline', 'same\nline')).toEqual([
      { type: 'equal', content: 'same', oldLineNumber: 1, newLineNumber: 1 },
      { type: 'equal', content: 'line', oldLineNumber: 2, newLineNumber: 2 },
    ]);
  });

  it('边界：核心对比行积大于 250,000 时触发线性回退不阻塞', () => {
    const oldArr = ['header'];
    const newArr = ['header'];
    for (let i = 0; i < 520; i += 1) {
      oldArr.push(`old-${i}`);
      newArr.push(`new-${i}`);
    }
    oldArr.push('footer');
    newArr.push('footer');

    const lines = computeLineDiff(oldArr.join('\n'), newArr.join('\n'));
    const stats = computeDiffStats(lines);
    expect(stats.unchanged).toBe(2);
    expect(stats.deletions).toBe(520);
    expect(stats.additions).toBe(520);
    expect(lines[0]).toMatchObject({ type: 'equal', content: 'header' });
    expect(lines[lines.length - 1]).toMatchObject({
      type: 'equal',
      content: 'footer',
    });
  });

  it('正常：buildSplitRows 将连续 remove/add 块对齐配对', () => {
    const lines = computeLineDiff('a\nb\nc', 'a\nx\ny\nz\nc');
    const rows = buildSplitRows(lines);
    expect(rows).toHaveLength(5);
    expect(rows[0].left?.content).toBe('a');
    expect(rows[0].right?.content).toBe('a');
    expect(rows[1].left?.content).toBe('b');
    expect(rows[1].right?.content).toBe('x');
    expect(rows[2].left).toBeUndefined();
    expect(rows[2].right?.content).toBe('y');
    expect(rows[3].left).toBeUndefined();
    expect(rows[3].right?.content).toBe('z');
    expect(rows[4].left?.content).toBe('c');
  });
});

describe('DiffViewer', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('正常：默认 Unified 模式渲染文件名、语言、统计、状态与审阅按钮', () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();
    const { container } = render(
      <DiffViewer
        original={'const x = 1;\nconst y = 2;'}
        modified={'const x = 1;\nconst y = 3;\nconst z = 4;'}
        fileName="src/math.ts"
        language="typescript"
        status="pending"
        onAccept={onAccept}
        onReject={onReject}
        extra={<span>PR #42</span>}
        maxHeight={300}
      />,
    );

    expect(screen.getByText('src/math.ts')).toBeDefined();
    expect(screen.getByText('typescript')).toBeDefined();
    expect(screen.getByText('待审阅')).toBeDefined();
    expect(screen.getByText('+2')).toBeDefined();
    expect(screen.getByText('-1')).toBeDefined();
    expect(screen.getByText('PR #42')).toBeDefined();
    expect(
      (container.querySelector('.aura-x-diff-viewer-body') as HTMLElement).style
        .maxHeight,
    ).toBe('300px');

    fireEvent.click(screen.getByRole('button', { name: '接受修改' }));
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('正常：非受控与受控模式切换 Unified / Split', () => {
    const onModeChange = vi.fn();
    const { container, rerender } = render(
      <DiffViewer
        original={'oldLine'}
        modified={'newLine'}
        onModeChange={onModeChange}
      />,
    );

    expect(
      container.querySelector('.aura-x-diff-viewer--unified'),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    expect(onModeChange).toHaveBeenCalledWith('split');
    expect(
      container.querySelector('.aura-x-diff-viewer--split'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-x-diff-viewer-table--split'),
    ).not.toBeNull();

    // 重复点击当前模式不重复触发回调
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    expect(onModeChange).toHaveBeenCalledTimes(1);

    // 受控模式不自改内部状态
    rerender(
      <DiffViewer
        original={'oldLine'}
        modified={'newLine'}
        mode="unified"
        onModeChange={onModeChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    expect(onModeChange).toHaveBeenCalledWith('split');
    expect(
      container.querySelector('.aura-x-diff-viewer--unified'),
    ).not.toBeNull();
  });

  it('正常：复制 modified 内容并展示 1.5s 已复制反馈，卸载时安全清理定时器', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const onCopy = vi.fn();

    const { unmount } = render(
      <DiffViewer original="a" modified="const ok = true;" onCopy={onCopy} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制修改后代码' }));
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith('const ok = true;');
    expect(onCopy).toHaveBeenCalledWith('const ok = true;');
    expect(screen.getByText('已复制')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText('复制')).toBeDefined();

    unmount();
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：空内容展示空态、隐藏行号与统计、accepted/rejected 收起底部审批栏', () => {
    const { container, rerender } = render(
      <DiffViewer
        original=""
        modified=""
        showLineNumbers={false}
        showStats={false}
        status="accepted"
        onAccept={() => {}}
      />,
    );

    expect(screen.getByText('暂无代码变更')).toBeDefined();
    expect(screen.getByText('已接受')).toBeDefined();
    expect(container.querySelector('.aura-x-diff-viewer-stats')).toBeNull();
    expect(container.querySelector('.aura-x-diff-viewer-footer')).toBeNull();

    rerender(
      <DiffViewer
        original="a"
        modified="b"
        defaultMode="split"
        showLineNumbers={false}
        status="rejected"
        maxHeight="40vh"
      />,
    );
    expect(screen.getByText('已拒绝')).toBeDefined();
    expect(container.querySelector('.aura-x-diff-viewer-gutter')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('异常：Clipboard API 缺失时回退 execCommand 且失败不抛未捕获错误', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    const execMock = vi.fn().mockReturnValue(true);
    document.execCommand = execMock;
    const onCopy = vi.fn();

    render(<DiffViewer original="old" modified="new" onCopy={onCopy} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制修改后代码' }));
      await Promise.resolve();
    });

    expect(execMock).toHaveBeenCalledWith('copy');
    expect(onCopy).toHaveBeenCalledWith('new');

    // 回退也失败时静默吞掉错误
    execMock.mockReturnValue(false);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /复制/ }));
      await Promise.resolve();
    });
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：Unified 与 Split 模式下均无 axe 违规', async () => {
    const { container: unifiedContainer } = render(
      <DiffViewer
        original={'const a = 1;\nconst b = 2;'}
        modified={'const a = 1;\nconst b = 3;\nconst c = 4;'}
        fileName="src/index.ts"
        language="ts"
        status="pending"
        onAccept={() => {}}
        onReject={() => {}}
      />,
    );
    expect(await axe(unifiedContainer)).toHaveNoViolations();

    const { container: splitContainer } = render(
      <DiffViewer
        original={'line 1\nline 2'}
        modified={'line 1\nline 2 modified\nline 3'}
        fileName="src/index.ts"
        defaultMode="split"
      />,
    );
    expect(await axe(splitContainer)).toHaveNoViolations();
  });
});
