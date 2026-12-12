import React, { useState } from 'react';
import { Button, Space, Timeline } from '@aura-react-comp/design';
import type { TimelineItemProps } from '@aura-react-comp/design';

const items: TimelineItemProps[] = [
  { key: '1', label: '09:00', color: 'success', children: '提交部署任务' },
  {
    key: '2',
    label: '09:15',
    color: 'success',
    children: '完成镜像构建与安全扫描',
  },
  {
    key: '3',
    label: '09:30',
    color: 'primary',
    children: '正在同步至边缘节点',
  },
];

/** 带时间戳 label 的双侧布局、进行中幽灵节点与倒序切换。 */
export default () => {
  const [reverse, setReverse] = useState(false);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <div>
        <Button size="sm" onClick={() => setReverse((prev) => !prev)}>
          {reverse ? '恢复正序' : '切换倒序'}
        </Button>
      </div>
      <Timeline items={items} pending="正在等待健康检查..." reverse={reverse} />
    </Space>
  );
};
