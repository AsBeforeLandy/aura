import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { TaskGraph } from './index';
import type { TaskGraphNode } from './index';
import {
  flattenTaskNodes,
  formatTaskDuration,
  formatTaskTokens,
  summarizeTaskGraph,
} from './utils';

describe('TaskGraph utils', () => {
  it('正常：summarizeTaskGraph 递归统计全部状态、进度、耗时与 Token', () => {
    const tree: TaskGraphNode[] = [
      {
        id: 'plan',
        title: '需求拆解',
        status: 'success',
        durationMs: 420,
        tokens: 800,
        children: [
          {
            id: 'plan-1',
            title: '扫描目录',
            status: 'skipped',
            durationMs: 0,
            tokens: 0,
          },
        ],
      },
      {
        id: 'code',
        title: '编码实现',
        status: 'running',
        durationMs: 1580,
        tokens: 2400,
      },
      {
        id: 'test',
        title: '单元测试',
        status: 'error',
        durationMs: 600,
        tokens: 500,
      },
      {
        id: 'deploy',
        title: '发布校验',
        status: 'pending',
      },
    ];

    const summary = summarizeTaskGraph(tree);
    expect(summary).toEqual({
      total: 5,
      completed: 1,
      running: 1,
      error: 1,
      pending: 1,
      skipped: 1,
      progress: 40,
      totalDurationMs: 2600,
      totalTokens: 3700,
    });
  });

  it('边界：空节点列表、非法数值过滤与循环引用防死循环', () => {
    expect(summarizeTaskGraph([])).toEqual({
      total: 0,
      completed: 0,
      running: 0,
      error: 0,
      pending: 0,
      skipped: 0,
      progress: 0,
      totalDurationMs: 0,
      totalTokens: 0,
    });

    const loopNode: TaskGraphNode = {
      id: 'loop',
      title: '循环节点',
      status: 'success',
      durationMs: -10,
      tokens: Number.NaN,
    };
    loopNode.children = [loopNode];

    expect(flattenTaskNodes([loopNode])).toHaveLength(1);
    const sum = summarizeTaskGraph([loopNode]);
    expect(sum.totalDurationMs).toBe(0);
    expect(sum.totalTokens).toBe(0);

    expect(formatTaskDuration(undefined)).toBeNull();
    expect(formatTaskDuration(-1)).toBeNull();
    expect(formatTaskDuration(250)).toBe('250ms');
    expect(formatTaskDuration(1520)).toBe('1.52s');

    expect(formatTaskTokens(undefined)).toBeNull();
    expect(formatTaskTokens(-5)).toBeNull();
    expect(formatTaskTokens(512)).toBe('512');
    expect(formatTaskTokens(2400)).toBe('2.4k');
    expect(formatTaskTokens(1_250_000)).toBe('1.25M');
  });
});

describe('TaskGraph', () => {
  const sampleNodes: TaskGraphNode[] = [
    {
      id: 'n1',
      title: '解析代码库',
      agent: 'Researcher',
      status: 'success',
      durationMs: 380,
      tokens: 1200,
      summary: '已完成 14 个模块的 AST 扫描。',
      logs: ['[00:01] 扫描 packages/x', '[00:02] 索引完成'],
      children: [
        {
          id: 'n1-1',
          title: '提取公共类型',
          agent: 'TypeBot',
          status: 'skipped',
        },
      ],
    },
    {
      id: 'n2',
      title: '生成组件实现',
      agent: 'Coder',
      status: 'running',
      durationMs: 1650,
      tokens: 3400,
      dependsOn: ['n1', 'unknown-dep'],
    },
    {
      id: 'n3',
      title: '执行回归单测',
      agent: 'Tester',
      status: 'error',
      durationMs: 920,
      tokens: 680,
      summary: '1 条断言失败',
      logs: ['FAIL index.test.tsx'],
    },
    {
      id: 'n4',
      title: '打包构建',
      status: 'pending',
    },
  ];

  // ── 正常 ──────────────────────────────────────────
  it('正常：渲染总进度条、全状态节点、依赖映射与折叠展开日志', () => {
    const onNodeClick = vi.fn();
    const { container } = render(
      <TaskGraph nodes={sampleNodes} activeId="n2" onNodeClick={onNodeClick} />,
    );

    const progressbar = screen.getByRole('progressbar', {
      name: '任务执行总进度',
    });
    expect(progressbar.getAttribute('aria-valuenow')).toBe('40');
    expect(screen.getByText('任务进度 1/5')).toBeDefined();
    expect(screen.getByText('1 运行中')).toBeDefined();
    expect(screen.getByText('1 失败')).toBeDefined();
    expect(screen.getByText('依赖：解析代码库、unknown-dep')).toBeDefined();
    expect(
      container.querySelector('.aura-x-task-graph-item--active'),
    ).not.toBeNull();

    // 点击含详情节点展开 summary 与 logs
    const trigger = screen.getByRole('button', { name: /^解析代码库/ });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('已完成 14 个模块的 AST 扫描。')).toBeNull();

    fireEvent.click(trigger);
    expect(onNodeClick).toHaveBeenCalledWith(sampleNodes[0]);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('已完成 14 个模块的 AST 扫描。')).toBeDefined();
    expect(screen.getByText('[00:01] 扫描 packages/x')).toBeDefined();

    // 再次点击收起
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('[00:01] 扫描 packages/x')).toBeNull();
  });

  it('正常：失败节点展示重试按钮并独立触发 onRetry', () => {
    const onRetry = vi.fn();
    const onNodeClick = vi.fn();
    render(
      <TaskGraph
        nodes={sampleNodes}
        onRetry={onRetry}
        onNodeClick={onNodeClick}
      />,
    );

    const retryBtn = screen.getByRole('button', { name: '重试 执行回归单测' });
    fireEvent.click(retryBtn);

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith(sampleNodes[2]);
    expect(onNodeClick).not.toHaveBeenCalled();
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：空数组展示空态、showProgress=false 隐藏汇总、collapsible=false 默认展开详情', () => {
    const { container, rerender } = render(<TaskGraph nodes={[]} />);
    expect(screen.getByText('暂无任务节点')).toBeDefined();
    expect(
      container.querySelector('.aura-x-task-graph-summary-bar'),
    ).toBeNull();

    rerender(
      <TaskGraph
        nodes={[sampleNodes[0]]}
        layout="horizontal"
        showProgress={false}
        collapsible={false}
      />,
    );

    expect(
      container.querySelector('.aura-x-task-graph--horizontal'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-x-task-graph-summary-bar'),
    ).toBeNull();
    expect(screen.getByText('已完成 14 个模块的 AST 扫描。')).toBeDefined();
    // 静态头部无按钮（未传 onNodeClick 且 collapsible=false）
    expect(
      container.querySelector('.aura-x-task-graph-static-header'),
    ).not.toBeNull();
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：纵向与横向任务图均无 axe 违规', async () => {
    const { container: verticalContainer } = render(
      <TaskGraph
        nodes={sampleNodes}
        activeId="n2"
        onRetry={() => {}}
        onNodeClick={() => {}}
      />,
    );
    expect(await axe(verticalContainer)).toHaveNoViolations();

    const { container: horizontalContainer } = render(
      <TaskGraph nodes={sampleNodes} layout="horizontal" onRetry={() => {}} />,
    );
    expect(await axe(horizontalContainer)).toHaveNoViolations();
  });
});
