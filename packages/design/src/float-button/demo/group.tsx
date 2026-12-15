import React from 'react';
import { FloatButton } from '@aura-react-comp/design';
import { Bell, Edit, Mail, Settings } from '@aura-react-comp/icons';

/** 悬浮按钮组：支持点击展开与悬停展开。 */
export default () => (
  <div
    style={{
      position: 'relative',
      height: 240,
      border: '1px dashed var(--aura-border)',
      borderRadius: 10,
      overflow: 'hidden',
    }}
  >
    <FloatButton.Group
      trigger="click"
      type="primary"
      tooltip="快捷操作"
      style={{ position: 'absolute', insetInlineEnd: 24, insetBlockEnd: 24 }}
    >
      <FloatButton icon={<Edit size={16} />} tooltip="新建文档" />
      <FloatButton icon={<Mail size={16} />} tooltip="发送反馈" />
    </FloatButton.Group>

    <FloatButton.Group
      trigger="hover"
      shape="square"
      placement="top"
      icon={<Settings size={18} />}
      style={{ position: 'absolute', insetInlineEnd: 88, insetBlockEnd: 24 }}
    >
      <FloatButton icon={<Bell size={16} />} tooltip="通知中心" />
      <FloatButton description="帮助" tooltip="帮助手册" />
    </FloatButton.Group>
  </div>
);
