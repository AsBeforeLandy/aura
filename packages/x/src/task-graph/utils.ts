/** 任务节点状态 */
export type TaskGraphStatus =
  'pending' | 'running' | 'success' | 'error' | 'skipped';

/** 任务图节点数据结构 */
export interface TaskGraphNode {
  /** 节点唯一标识 */
  id: string;
  /** 任务标题 */
  title: string;
  /** 负责执行的 Agent 名称（如 `Planner`、`Coder`） */
  agent?: string;
  /** 节点执行状态 */
  status: TaskGraphStatus;
  /** 执行耗时（毫秒） */
  durationMs?: number;
  /** 消耗 Token 数 */
  tokens?: number;
  /** 简要执行结论 */
  summary?: string;
  /** 执行过程日志列表 */
  logs?: string[];
  /** 前置依赖的任务节点 ID 列表 */
  dependsOn?: string[];
  /** 嵌套子任务节点列表 */
  children?: TaskGraphNode[];
}

/** 任务图整体统计汇总 */
export interface TaskGraphSummary {
  /** 总节点数（包含嵌套子节点） */
  total: number;
  /** 已完成（success）节点数 */
  completed: number;
  /** 运行中（running）节点数 */
  running: number;
  /** 失败（error）节点数 */
  error: number;
  /** 等待中（pending）节点数 */
  pending: number;
  /** 已跳过（skipped）节点数 */
  skipped: number;
  /** 总进度百分比（0~100，已完成与已跳过均计入推进） */
  progress: number;
  /** 累计有效耗时（ms） */
  totalDurationMs: number;
  /** 累计有效 Token 消耗 */
  totalTokens: number;
}

/**
 * 递归展平任务树，同时防止异常循环引用导致栈溢出。
 */
export function flattenTaskNodes(
  nodes: readonly TaskGraphNode[],
): TaskGraphNode[] {
  const result: TaskGraphNode[] = [];
  const visited = new WeakSet<TaskGraphNode>();

  const walk = (list: readonly TaskGraphNode[]) => {
    for (const node of list) {
      if (!node || visited.has(node)) continue;
      visited.add(node);
      result.push(node);
      if (node.children?.length) {
        walk(node.children);
      }
    }
  };

  walk(nodes);
  return result;
}

/**
 * 汇总任务图的整体进度、状态计数、累计耗时与累计 Token。
 */
export function summarizeTaskGraph(
  nodes: readonly TaskGraphNode[],
): TaskGraphSummary {
  const flat = flattenTaskNodes(nodes);
  let completed = 0;
  let running = 0;
  let error = 0;
  let pending = 0;
  let skipped = 0;
  let totalDurationMs = 0;
  let totalTokens = 0;

  for (const node of flat) {
    switch (node.status) {
      case 'success':
        completed += 1;
        break;
      case 'running':
        running += 1;
        break;
      case 'error':
        error += 1;
        break;
      case 'skipped':
        skipped += 1;
        break;
      default:
        pending += 1;
        break;
    }

    if (
      typeof node.durationMs === 'number' &&
      Number.isFinite(node.durationMs) &&
      node.durationMs > 0
    ) {
      totalDurationMs += node.durationMs;
    }

    if (
      typeof node.tokens === 'number' &&
      Number.isFinite(node.tokens) &&
      node.tokens > 0
    ) {
      totalTokens += Math.round(node.tokens);
    }
  }

  const total = flat.length;
  const progress =
    total === 0
      ? 0
      : Math.min(100, Math.round(((completed + skipped) / total) * 100));

  return {
    total,
    completed,
    running,
    error,
    pending,
    skipped,
    progress,
    totalDurationMs,
    totalTokens,
  };
}

/**
 * 格式化任务耗时：小于 1000ms 展示 `xxxms`，否则展示 `x.xxs`。
 */
export function formatTaskDuration(durationMs?: number): string | null {
  if (
    typeof durationMs !== 'number' ||
    !Number.isFinite(durationMs) ||
    durationMs < 0
  ) {
    return null;
  }
  if (durationMs < 1000) {
    return `${Math.round(durationMs)}ms`;
  }
  return `${(durationMs / 1000).toFixed(2)}s`;
}

/**
 * 格式化节点 Token 数量。
 */
export function formatTaskTokens(tokens?: number): string | null {
  if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens < 0) {
    return null;
  }
  const n = Math.round(tokens);
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(n);
}
