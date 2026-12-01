import React, { useState } from 'react';
import { Button, Progress, Space } from '@aura-react-comp/design';

/** 环形与仪表盘进度条及动态交互。 */
export default () => {
  const [percent, setPercent] = useState(65);

  const change = (delta: number) => {
    setPercent((prev) => Math.min(100, Math.max(0, prev + delta)));
  };

  return (
    <Space direction="vertical" size="md">
      <Space align="center" wrap>
        <Progress type="circle" percent={percent} />
        <Progress
          type="dashboard"
          percent={percent}
          format={(p) => `${p} 分`}
        />
        <Progress type="circle" size="sm" percent={70} status="exception" />
      </Space>
      <Space>
        <Button size="sm" onClick={() => change(-10)}>
          -10%
        </Button>
        <Button size="sm" variant="primary" onClick={() => change(10)}>
          +10%
        </Button>
      </Space>
    </Space>
  );
};
