import React from 'react';
import { Segmented, Space } from '@aura-react-comp/design';
import { Home, Settings, User } from '@aura-react-comp/icons';

/** 图标选项与禁用状态。 */
export default () => (
  <Space direction="vertical">
    <Segmented
      aria-label="视图切换"
      options={[
        { label: '首页', value: 'home', icon: <Home size={14} /> },
        {
          label: '成员',
          value: 'users',
          icon: <User size={14} />,
          disabled: true,
        },
        { label: '设置', value: 'settings', icon: <Settings size={14} /> },
      ]}
    />
    <Segmented
      disabled
      aria-label="整组禁用"
      options={['全部', '进行中', '已完成']}
    />
  </Space>
);
