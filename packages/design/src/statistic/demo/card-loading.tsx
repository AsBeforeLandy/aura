import React, { useState } from 'react';
import { Button, Card, Space, Statistic } from '@aura-react-comp/design';
import { ArrowDown, ArrowUp } from '@aura-react-comp/icons';

/** 在卡片中展示指标涨跌趋势，并支持骨架加载态切换。 */
export default () => {
  const [loading, setLoading] = useState(false);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <div>
        <Button size="sm" onClick={() => setLoading((prev) => !prev)}>
          {loading ? '结束加载' : '切换加载态'}
        </Button>
      </div>
      <Space size="md" wrap>
        <Card style={{ minWidth: 200 }}>
          <Statistic
            title="环比增长"
            value={11.28}
            precision={2}
            loading={loading}
            valueStyle={{ color: 'var(--aura-success)' }}
            prefix={<ArrowUp size={18} />}
            suffix="%"
          />
        </Card>
        <Card style={{ minWidth: 200 }}>
          <Statistic
            title="错误率变化"
            value={3.14}
            precision={2}
            loading={loading}
            valueStyle={{ color: 'var(--aura-error)' }}
            prefix={<ArrowDown size={18} />}
            suffix="%"
          />
        </Card>
      </Space>
    </Space>
  );
};
