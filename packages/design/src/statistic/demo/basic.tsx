import React from 'react';
import { Statistic, Space } from '@aura-react-comp/design';
import { ThumbUp } from '@aura-react-comp/icons';

/** 基础数值展示：千分位分组、精度控制与前后缀。 */
export default () => (
  <Space size="lg" wrap>
    <Statistic title="活跃用户" value={112893} />
    <Statistic
      title="账户余额 (CNY)"
      value={112893.5}
      precision={2}
      prefix="¥"
    />
    <Statistic
      title="累计点赞"
      value={1128}
      prefix={<ThumbUp size={18} />}
      suffix="/ 2,000"
    />
    <Statistic title="服务状态" value="运行中" />
  </Space>
);
