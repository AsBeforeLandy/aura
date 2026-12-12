import React from 'react';
import { Timeline } from '@aura-react-comp/design';
import {
  CheckCircleOutline,
  Clock,
  WarningTriangleOutline,
} from '@aura-react-comp/icons';

/** 交替布局与自定义时间轴图标节点。 */
export default () => (
  <Timeline mode="alternate">
    <Timeline.Item color="success" dot={<CheckCircleOutline size={16} />}>
      需求评审定稿并拆分里程碑
    </Timeline.Item>
    <Timeline.Item color="primary">完成组件令牌与无障碍交互设计</Timeline.Item>
    <Timeline.Item color="warning" dot={<WarningTriangleOutline size={16} />}>
      性能优化与长列表帧率压测
    </Timeline.Item>
    <Timeline.Item color="primary" dot={<Clock size={16} />}>
      准备全量发布至生产环境
    </Timeline.Item>
  </Timeline>
);
