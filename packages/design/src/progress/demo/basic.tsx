import React from 'react';
import { Progress, Space } from '@aura-react-comp/design';

/** 线形进度条各种状态与尺寸。 */
export default () => (
  <Space direction="vertical" size="md" style={{ width: '100%' }}>
    <Progress percent={30} />
    <Progress percent={65} status="active" />
    <Progress percent={100} />
    <Progress percent={50} status="exception" />
    <Progress percent={70} size="sm" showInfo={false} />
  </Space>
);
