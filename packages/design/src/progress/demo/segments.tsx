import React from 'react';
import { Progress, Space, Text } from '@aura-react-comp/design';

/** 演示渐变色 strokeColor、分段步骤 steps、双段 success 与仪表盘形态。 */
const Demo: React.FC = () => (
  <Space direction="vertical" size="md" style={{ width: '100%' }}>
    <div>
      <Text style={{ fontSize: 12, opacity: 0.75 }}>渐变色进度条</Text>
      <Progress percent={78} strokeColor={{ from: '#6366f1', to: '#10b981' }} />
    </div>

    <div>
      <Text style={{ fontSize: 12, opacity: 0.75 }}>
        分段步骤进度条（steps）
      </Text>
      <Space direction="vertical" size="sm" style={{ width: '100%' }}>
        <Progress percent={65} steps={6} strokeColor="#3b82f6" />
        <Progress percent={100} steps={8} />
      </Space>
    </div>

    <div>
      <Text style={{ fontSize: 12, opacity: 0.75 }}>
        双段成功进度（总进度 75%，已校验完成 40%）
      </Text>
      <Progress
        percent={75}
        success={{ percent: 40, strokeColor: '#10b981' }}
      />
    </div>

    <Space size="lg" align="center" wrap>
      <Progress
        type="dashboard"
        percent={72}
        strokeColor={{ from: '#8b5cf6', to: '#06b6d4' }}
      />
      <Progress
        type="dashboard"
        percent={85}
        success={{ percent: 50, strokeColor: '#10b981' }}
        format={(percent) => `${percent} 分`}
      />
    </Space>
  </Space>
);

export default Demo;
