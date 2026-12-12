import React, { useState } from 'react';
import {
  Card,
  Flex,
  Skeleton,
  Space,
  Switch,
  Tag,
  Text,
} from '@aura-react-comp/design';

/** 演示 active 波浪动效开关与 Skeleton.Node 自由组合卡片骨架。 */
const Demo: React.FC = () => {
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <Space wrap align="center">
        <Switch
          checked={active}
          onChange={setActive}
          aria-label="切换骨架波浪动效"
        />
        <Text style={{ fontSize: 13 }}>波浪动效（active）</Text>

        <Switch
          checked={loading}
          onChange={setLoading}
          aria-label="切换骨架加载态"
        />
        <Text style={{ fontSize: 13 }}>加载中（loading）</Text>
      </Space>

      <Card size="sm">
        {loading ? (
          <Space direction="vertical" size="md" style={{ width: '100%' }}>
            <Skeleton.Node active={active} fullSize height={108}>
              <span style={{ fontSize: 12, opacity: 0.65 }}>图表封面占位</span>
            </Skeleton.Node>

            <Flex align="center" gap="md">
              <Skeleton.Avatar active={active} size="lg" />
              <div style={{ flex: 1 }}>
                <Skeleton
                  active={active}
                  title={{ width: '48%' }}
                  paragraph={{ rows: 2, width: ['100%', '72%'] }}
                />
              </div>
            </Flex>

            <Space wrap>
              <Skeleton.Node active={active} width={88} height={26} />
              <Skeleton.Button active={active} size="sm" />
            </Space>
          </Space>
        ) : (
          <Space direction="vertical" size="sm" style={{ width: '100%' }}>
            <div
              style={{
                height: 108,
                borderRadius: 8,
                background:
                  'linear-gradient(135deg, rgba(99, 102, 241, 0.16), rgba(16, 185, 129, 0.16))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
              }}
            >
              实时趋势监控面板
            </div>
            <Text strong>核心接口可用率 99.98%</Text>
            <Text style={{ fontSize: 13, opacity: 0.8 }}>
              近 24 小时平均响应延迟 42ms，所有集群节点健康运行。
            </Text>
            <Space wrap>
              <Tag variant="success">运行正常</Tag>
              <Tag variant="info">已自动巡检</Tag>
            </Space>
          </Space>
        )}
      </Card>
    </Space>
  );
};

export default Demo;
