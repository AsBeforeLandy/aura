import React, { useState } from 'react';
import {
  Button,
  Checkbox,
  ConfigProvider,
  Input,
  Space,
  Switch,
  Tag,
  Text,
} from '@aura-react-comp/design';

/** 演示 scoped 局部主题隔离与 componentDisabled 全局表单禁用。 */
const Demo: React.FC = () => {
  const [disabled, setDisabled] = useState(true);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <Space wrap align="center">
        <Switch
          checked={disabled}
          onChange={setDisabled}
          aria-label="切换局部表单禁用态"
        />
        <Text>
          全局禁用（componentDisabled）：{disabled ? '已开启' : '已关闭'}
        </Text>
        <Button size="sm">外部区域按钮（不受局部主题影响）</Button>
      </Space>

      <ConfigProvider
        scoped
        theme="dark"
        palette="ocean"
        componentDisabled={disabled}
      >
        <div
          style={{
            padding: 16,
            borderRadius: 10,
            background: 'var(--aura-bg-container, #141824)',
            color: 'var(--aura-text-primary, #f1f5f9)',
            border: '1px solid var(--aura-border-color, #2b3548)',
          }}
        >
          <Space direction="vertical" size="md" style={{ width: '100%' }}>
            <Space wrap align="center">
              <Tag variant="info">scoped 隔离容器</Tag>
              <Text style={{ fontSize: 13 }}>
                theme=&quot;dark&quot; ·
                palette=&quot;ocean&quot;（仅作用于当前子树，不污染外部页面）
              </Text>
            </Space>

            <Space wrap align="center">
              <Input
                placeholder="跟随 componentDisabled 状态"
                style={{ width: 220 }}
              />
              <Checkbox defaultChecked>接收系统通知</Checkbox>
              <Switch defaultChecked aria-label="局部子开关" />
            </Space>

            <Space wrap>
              <Button variant="primary">主操作（跟随禁用）</Button>
              <Button disabled={false}>显式 disabled=false（保持可用）</Button>
            </Space>
          </Space>
        </div>
      </ConfigProvider>
    </Space>
  );
};

export default Demo;
