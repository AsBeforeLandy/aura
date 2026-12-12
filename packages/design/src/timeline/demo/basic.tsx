import React from 'react';
import { Timeline } from '@aura-react-comp/design';
import type { TimelineItemProps } from '@aura-react-comp/design';

const items: TimelineItemProps[] = [
  { key: '1', color: 'primary', children: '创建发布工单 · 2026-04-01' },
  {
    key: '2',
    color: 'success',
    children: '单元测试与覆盖率门禁通过 · 2026-04-02',
  },
  { key: '3', color: 'warning', children: '灰度环境观测中 · 2026-04-03' },
  {
    key: '4',
    color: 'error',
    children: '检测到指标波动并自动回滚 · 2026-04-04',
  },
  { key: '5', color: 'gray', children: '归档复盘报告 · 2026-04-05' },
  { key: '6', color: 'var(--aura-info)', children: '使用自定义颜色标记里程碑' },
];

/** 基础时间轴与语义颜色。 */
export default () => <Timeline items={items} />;
