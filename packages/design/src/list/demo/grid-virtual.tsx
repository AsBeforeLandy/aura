import React, { useState } from 'react';
import { Button, Card, List, Space } from '@aura-react-comp/design';

interface MetricCard {
  id: string;
  title: string;
  desc: string;
}

const gridData: MetricCard[] = [
  { id: '1', title: '吞吐量监控', desc: '实时追踪网关 QPS 与峰值水位' },
  { id: '2', title: '延迟分布', desc: '统计 P50 / P95 / P99 响应耗时代价' },
  { id: '3', title: '告警收敛', desc: '按服务维度自动合并重复异常通知' },
  { id: '4', title: '依赖拓扑', desc: '可视化呈现上下游微服务调用链路' },
  { id: '5', title: '容量评估', desc: '预测大促场景资源水位与弹性策略' },
  { id: '6', title: '审计日志', desc: '保留关键配置变更与权限审批轨迹' },
];

const virtualData = Array.from({ length: 1000 }, (_, index) => ({
  id: index + 1,
  text: `虚拟滚动日志记录 #${index + 1} · 集群节点状态正常`,
}));

/** 栅格卡片模式与虚拟滚动长列表切换演示。 */
export default () => {
  const [mode, setMode] = useState<'grid' | 'virtual'>('grid');

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <Space size="sm" wrap>
        <Button
          size="sm"
          variant={mode === 'grid' ? 'primary' : 'default'}
          onClick={() => setMode('grid')}
        >
          栅格卡片模式
        </Button>
        <Button
          size="sm"
          variant={mode === 'virtual' ? 'primary' : 'default'}
          onClick={() => setMode('virtual')}
        >
          虚拟滚动（1000 条）
        </Button>
      </Space>

      {mode === 'grid' ? (
        <List<MetricCard>
          grid={{ gutter: [16, 16], column: 3 }}
          rowKey="id"
          dataSource={gridData}
          renderItem={(item) => (
            <List.Item>
              <Card title={item.title} size="sm">
                {item.desc}
              </Card>
            </List.Item>
          )}
        />
      ) : (
        <List
          bordered
          rowKey="id"
          dataSource={virtualData}
          virtual={{ height: 240, itemHeight: 44, overscan: 4 }}
          renderItem={(item) => (
            <List.Item style={{ height: 44, boxSizing: 'border-box' }}>
              {item.text}
            </List.Item>
          )}
        />
      )}
    </Space>
  );
};
