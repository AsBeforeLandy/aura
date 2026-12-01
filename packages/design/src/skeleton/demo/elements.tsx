import React from 'react';
import { Skeleton, Space } from '@aura-react-comp/design';

/** 独立原子占位子组件组合。 */
export default () => (
  <Space direction="vertical" size="md" style={{ width: '100%' }}>
    <Space align="center" wrap>
      <Skeleton.Avatar size="lg" />
      <Skeleton.Input size="md" />
      <Skeleton.Button shape="round" />
    </Space>
    <Skeleton.Image width={160} height={100} />
  </Space>
);
