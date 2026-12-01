import React, { useState } from 'react';
import { Button, Skeleton, Space } from '@aura-react-comp/design';

/** 基础组合骨架屏与加载状态切换。 */
export default () => {
  const [loading, setLoading] = useState(true);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <Button onClick={() => setLoading((v) => !v)}>
        {loading ? '切换为已加载' : '重新显示骨架屏'}
      </Button>
      <Skeleton loading={loading} avatar round paragraph={{ rows: 3 }}>
        <div>
          <h4 style={{ margin: '0 0 8px' }}>Aura Design 2.0</h4>
          <p style={{ margin: 0 }}>
            全令牌驱动的轻量基础组件库，支持多色板暗色切换与无障碍语义。
          </p>
        </div>
      </Skeleton>
    </Space>
  );
};
