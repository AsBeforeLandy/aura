import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { ToolCallCard } from './index';
import type { ToolCallStatus } from './index';

describe('ToolCallCard', () => {
  // ── 正常 ──────────────────────────────────────────
  it('正常：覆盖全部 5 种状态文案与状态修饰类名', () => {
    const cases: Array<[ToolCallStatus, string]> = [
      ['pending', '等待中'],
      ['running', '执行中'],
      ['success', '已完成'],
      ['error', '失败'],
      ['awaiting-approval', '待审批'],
    ];

    for (const [status, label] of cases) {
      const { container, unmount } = render(
        <ToolCallCard name="search_docs" title="检索文档" status={status} />,
      );
      expect(
        container.querySelector(`.aura-x-tool-call-card--${status}`),
      ).not.toBeNull();
      expect(screen.getByText(label)).toBeDefined();
      unmount();
    }
  });

  it('正常：默认折叠，点击头部可展开并格式化展示入参与对象输出', () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <ToolCallCard
        name="search_docs"
        title="检索文档"
        status="success"
        duration={320}
        args={{ query: 'tokens', limit: 3 }}
        result={{ count: 2, ok: true }}
        onExpandedChange={onExpandedChange}
        extra={<span>v1</span>}
      />,
    );

    expect(screen.getByText('320ms')).toBeDefined();
    expect(screen.getByText('v1')).toBeDefined();
    expect(container.querySelector('.aura-x-tool-call-card-body')).toBeNull();

    const trigger = screen.getByRole('button', { name: /检索文档/ });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);

    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('入参')).toBeDefined();
    expect(screen.getByText('输出')).toBeDefined();
    expect(container.textContent).toContain('"query": "tokens"');
    expect(container.textContent).toContain('"count": 2');

    // 再次点击收起
    fireEvent.click(trigger);
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(container.querySelector('.aura-x-tool-call-card-body')).toBeNull();
  });

  it('正常：受控 expanded 不自改内部状态，但仍回调 onExpandedChange', () => {
    const onExpandedChange = vi.fn();
    const { container, rerender } = render(
      <ToolCallCard
        name="search_docs"
        status="success"
        args="plain text"
        expanded={false}
        onExpandedChange={onExpandedChange}
      />,
    );

    fireEvent.click(screen.getByRole('button'));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(container.querySelector('.aura-x-tool-call-card-body')).toBeNull();

    rerender(
      <ToolCallCard
        name="search_docs"
        status="success"
        args="plain text"
        expanded
        onExpandedChange={onExpandedChange}
      />,
    );
    expect(
      container.querySelector('.aura-x-tool-call-card-body'),
    ).not.toBeNull();
    expect(screen.getByText('plain text')).toBeDefined();
  });

  it('正常：awaiting-approval 默认展开并触发允许 / 拒绝审批回调', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    const { container } = render(
      <ToolCallCard
        name="write_file"
        title="写入文件"
        status="awaiting-approval"
        args={{ path: 'README.md' }}
        onApprove={onApprove}
        onReject={onReject}
        approveText="确认写入"
        rejectText="取消"
      />,
    );

    // 未传 defaultExpanded 时 awaiting-approval 默认展开
    expect(
      container.querySelector('.aura-x-tool-call-card-body'),
    ).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '确认写入' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));

    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：actionLoading=true 禁用审批与拒绝按钮且不重复触发回调', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    render(
      <ToolCallCard
        name="deploy"
        status="awaiting-approval"
        actionLoading
        onApprove={onApprove}
        onReject={onReject}
      />,
    );

    const approveBtn = screen.getByRole('button', {
      name: '允许执行',
    }) as HTMLButtonElement;
    const rejectBtn = screen.getByRole('button', {
      name: '拒绝',
    }) as HTMLButtonElement;

    expect(approveBtn.disabled).toBe(true);
    expect(rejectBtn.disabled).toBe(true);

    fireEvent.click(approveBtn);
    fireEvent.click(rejectBtn);

    expect(onApprove).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });

  it('边界：duration 大于等于 1000ms 格式化为秒，负数或非法值不展示', () => {
    const { rerender, container } = render(
      <ToolCallCard name="slow_tool" duration={1520} />,
    );
    expect(screen.getByText('1.52s')).toBeDefined();

    rerender(<ToolCallCard name="bad_duration" duration={-5} />);
    expect(
      container.querySelector('.aura-x-tool-call-card-duration'),
    ).toBeNull();

    rerender(<ToolCallCard name="nan_duration" duration={Number.NaN} />);
    expect(
      container.querySelector('.aura-x-tool-call-card-duration'),
    ).toBeNull();
  });

  it('边界：支持 React 元素输出、空详情占位以及 error 状态默认展开', () => {
    const { rerender } = render(
      <ToolCallCard
        name="custom_render"
        status="success"
        defaultExpanded
        result={<span data-testid="rich-result">自定义节点输出</span>}
      />,
    );
    expect(screen.getByTestId('rich-result')).toBeDefined();

    // error 状态未传 defaultExpanded 时默认展开并渲染 role="alert"
    rerender(
      <ToolCallCard name="failing_tool" status="error" error="连接被拒绝" />,
    );
    expect(screen.getByRole('alert').textContent).toContain('连接被拒绝');

    // 无 args / result / error 时展示空占位
    rerender(
      <ToolCallCard name="empty_tool" status="pending" defaultExpanded />,
    );
    expect(screen.getByText('暂无调用详情')).toBeDefined();
  });

  it('边界：defaultExpanded=false 可覆盖 awaiting-approval 默认展开行为', () => {
    const { container } = render(
      <ToolCallCard
        name="delete_file"
        status="awaiting-approval"
        defaultExpanded={false}
        args={{ path: '/tmp/a' }}
        onApprove={() => {}}
      />,
    );

    expect(container.querySelector('.aura-x-tool-call-card-body')).toBeNull();
    // 即使详情折叠，审批按钮仍可操作
    expect(screen.getByRole('button', { name: '允许执行' })).toBeDefined();
  });

  // ── 异常 ──────────────────────────────────────────
  it('异常：循环引用 args 与 BigInt / 抛错 getter 不崩溃', () => {
    const circular: Record<string, unknown> = {
      id: 1n,
      label: 'loop',
    };
    circular.self = circular;

    const throwingObj = {};
    Object.defineProperty(throwingObj, 'boom', {
      enumerable: true,
      get() {
        throw new Error('getter exploded');
      },
    });

    const { container, rerender } = render(
      <ToolCallCard
        name="circular_tool"
        status="success"
        defaultExpanded
        args={circular}
        result={throwingObj}
      />,
    );

    expect(container.textContent).toContain('[Circular]');
    expect(container.textContent).toContain('"1"');
    expect(container.textContent).toContain('[object Object]');

    // 函数 / Symbol / 顶层 BigInt 与 React 元素数组安全展示
    rerender(
      <ToolCallCard
        name="fn_tool"
        status="success"
        defaultExpanded
        args={Symbol('demo')}
        result={[<span key="1">元素一</span>, <span key="2">元素二</span>]}
      />,
    );
    expect(container.textContent).toContain('Symbol(demo)');
    expect(screen.getByText('元素一')).toBeDefined();

    rerender(
      <ToolCallCard
        name="bigint_tool"
        status="success"
        defaultExpanded
        args={99n}
      />,
    );
    expect(container.textContent).toContain('99');
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：含审批操作与详情展开时无 axe 违规', async () => {
    const { container } = render(
      <ToolCallCard
        name="apply_patch"
        title="写入文件"
        status="awaiting-approval"
        duration={240}
        args={{ file: 'index.ts' }}
        result={{ preview: 'ok' }}
        onApprove={() => {}}
        onReject={() => {}}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
