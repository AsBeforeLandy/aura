import React from 'react';
import { Descriptions, Space } from '@aura-react-comp/design';

/** 带边框表格视图与声明式子项写法。 */
export default () => (
  <Space direction="vertical" style={{ width: '100%' }}>
    <Descriptions title="服务实例配置" bordered column={3} size="md">
      <Descriptions.Item label="实例名称">
        aura-prod-gateway-01
      </Descriptions.Item>
      <Descriptions.Item label="计费方式">包年包月</Descriptions.Item>
      <Descriptions.Item label="运行状态">运行中</Descriptions.Item>
      <Descriptions.Item label="规格配置">8 vCPU / 32 GiB</Descriptions.Item>
      <Descriptions.Item label="可用区" span={2}>
        华东 1（可用区 B）
      </Descriptions.Item>
      <Descriptions.Item label="变更备注" span="filled">
        已完成灰度流量切分与健康检查探针升级，服务响应 P99 稳定在 28ms 以内。
      </Descriptions.Item>
    </Descriptions>

    <Descriptions
      title="垂直布局（紧凑尺寸）"
      bordered
      layout="vertical"
      size="sm"
      column={3}
    >
      <Descriptions.Item label="创建时间">
        2026-06-15 09:30:00
      </Descriptions.Item>
      <Descriptions.Item label="负责人">周明</Descriptions.Item>
      <Descriptions.Item label="关联项目">Aura Design System</Descriptions.Item>
    </Descriptions>
  </Space>
);
