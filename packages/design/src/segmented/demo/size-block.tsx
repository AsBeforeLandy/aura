import React from 'react';
import { Segmented, Space } from '@aura-react-comp/design';

/** 不同尺寸与撑满容器宽度。 */
export default () => (
  <Space direction="vertical" style={{ width: '100%' }}>
    <Segmented
      size="sm"
      aria-label="小尺寸分段"
      options={['列表', '看板', '日历']}
    />
    <Segmented
      size="md"
      aria-label="默认尺寸分段"
      options={['列表', '看板', '日历']}
    />
    <Segmented
      size="lg"
      aria-label="大尺寸分段"
      options={['列表', '看板', '日历']}
    />
    <Segmented
      block
      aria-label="全宽分段"
      options={['概览', '分析', '报告', '设置']}
    />
  </Space>
);
