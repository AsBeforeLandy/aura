import React from 'react';
import { FloatButton, Space } from '@aura-react-comp/design';
import { Bell, Mail, Settings } from '@aura-react-comp/icons';

/** 基础悬浮按钮、主色按钮、方形描述与徽标展示（示例内使用相对定位便于预览）。 */
export default () => (
  <Space wrap align="center" size={16}>
    <FloatButton
      icon={<Settings size={18} />}
      tooltip="系统设置"
      style={{ position: 'static' }}
    />
    <FloatButton
      type="primary"
      icon={<Mail size={18} />}
      tooltip="联系我们"
      style={{ position: 'static' }}
    />
    <FloatButton
      shape="square"
      description="文档"
      tooltip="打开开发文档"
      style={{ position: 'static' }}
    />
    <FloatButton
      icon={<Bell size={18} />}
      tooltip="未读通知"
      badge={{ count: 6 }}
      style={{ position: 'static' }}
    />
  </Space>
);
