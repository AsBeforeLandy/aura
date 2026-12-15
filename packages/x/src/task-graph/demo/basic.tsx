import React, { useState } from 'react';
import { TaskGraph } from '@aura-react-comp/x';
import type { TaskGraphNode } from '@aura-react-comp/x';

const NODES: TaskGraphNode[] = [
  {
    id: 'plan',
    title: '架构拆解与任务分配',
    agent: 'Planner',
    status: 'success',
    durationMs: 640,
    tokens: 1280,
    summary: '已识别 3 个核心改动模块，生成并行执行 DAG。',
    logs: [
      '[09:00:01] 分析仓库依赖图谱完成',
      '[09:00:02] 拆分 UI / Utils / Tests 三个子阶段',
    ],
    children: [
      {
        id: 'scan-tokens',
        title: '检查语义设计令牌覆盖',
        agent: 'DesignBot',
        status: 'success',
        durationMs: 220,
        tokens: 460,
        summary: '确认亮/暗两套令牌已就绪。',
      },
    ],
  },
  {
    id: 'implement',
    title: '实现组件与单元测试',
    agent: 'Coder',
    status: 'running',
    durationMs: 2840,
    tokens: 5420,
    dependsOn: ['plan'],
    summary: '正在补充边界条件与无障碍断言...',
    logs: [
      '[09:00:04] 生成 index.tsx 与 utils.ts',
      '[09:00:06] 正在运行 vitest 覆盖率检查',
    ],
  },
  {
    id: 'review',
    title: '安全与无障碍审查',
    agent: 'Reviewer',
    status: 'pending',
    dependsOn: ['implement'],
  },
];

/** 多 Agent 编排流水线与展开日志 */
export default () => {
  const [activeId, setActiveId] = useState<string>('implement');

  return (
    <TaskGraph
      nodes={NODES}
      activeId={activeId}
      onNodeClick={(node) => setActiveId(node.id)}
    />
  );
};
