import React, { useState } from 'react';
import { TaskGraph } from '@aura-react-comp/x';
import type { TaskGraphNode } from '@aura-react-comp/x';

const INITIAL_NODES: TaskGraphNode[] = [
  {
    id: 'retrieve',
    title: '知识库向量检索',
    agent: 'Retriever',
    status: 'success',
    durationMs: 410,
    tokens: 920,
    summary: '命中 6 篇高相关规范文档。',
  },
  {
    id: 'synthesize',
    title: '生成集成方案',
    agent: 'Architect',
    status: 'error',
    durationMs: 1850,
    tokens: 2150,
    dependsOn: ['retrieve'],
    summary: '调用上游模型接口超时（504），请重试该阶段。',
    logs: ['[ERROR] upstream timeout after 1850ms'],
  },
  {
    id: 'verify',
    title: '自动冒烟验证',
    agent: 'QA',
    status: 'pending',
    dependsOn: ['synthesize'],
  },
];

/** 横向阶段看板与失败重试交互 */
export default () => {
  const [nodes, setNodes] = useState<TaskGraphNode[]>(INITIAL_NODES);

  const handleRetry = (target: TaskGraphNode) => {
    setNodes((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: 'running',
              summary: '正在重新调用模型生成方案...',
              logs: [...(item.logs ?? []), '[RETRY] 重新发起请求'],
            }
          : item,
      ),
    );

    window.setTimeout(() => {
      setNodes((prev) =>
        prev.map((item) => {
          if (item.id === target.id) {
            return {
              ...item,
              status: 'success',
              durationMs: 960,
              tokens: 2480,
              summary: '重试成功，已产出完整集成方案。',
              logs: [...(item.logs ?? []), '[OK] 方案校验通过'],
            };
          }
          if (item.id === 'verify') {
            return { ...item, status: 'running' };
          }
          return item;
        }),
      );
    }, 600);
  };

  return <TaskGraph nodes={nodes} layout="horizontal" onRetry={handleRetry} />;
};
