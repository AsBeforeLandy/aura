import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Space,
  Spin,
  Switch,
  Text,
} from '@aura-react-comp/design';

/** 演示 delay 延迟防闪烁、tip 提示文案与 size 尺寸对比。 */
const Demo: React.FC = () => {
  const [spinning, setSpinning] = useState(false);
  const [quickTip, setQuickTip] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleQuickFetch = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    setSpinning(true);
    setQuickTip('正在模拟 200ms 快速请求...');
    timerRef.current = setTimeout(() => {
      setSpinning(false);
      setQuickTip(
        '200ms 请求已完成（因小于 500ms 延迟阈值，未触发加载遮罩闪烁）',
      );
      timerRef.current = null;
    }, 200);
  };

  return (
    <Space direction="vertical" size="lg" style={{ width: '100%' }}>
      <Space size="lg" align="center" wrap>
        <Spin size="sm" tip="小号加载中" />
        <Spin size="md" tip="默认加载中" />
        <Spin size="lg" tip="大号加载中" />
      </Space>

      <Space direction="vertical" size="sm" style={{ width: '100%' }}>
        <Space wrap align="center">
          <Switch
            checked={spinning}
            onChange={(checked) => {
              setSpinning(checked);
              setQuickTip(checked ? '已开启加载，500ms 后显示遮罩' : '');
            }}
            aria-label="切换加载状态"
          />
          <Text style={{ fontSize: 13 }}>持续加载（delay=500ms）</Text>
          <Button size="sm" onClick={handleQuickFetch}>
            模拟 200ms 快速请求
          </Button>
        </Space>

        <Spin spinning={spinning} delay={500} tip="正在同步云端数据...">
          <Card size="sm" title="业务数据卡片">
            <Text style={{ fontSize: 13 }}>
              配置 <code>delay=&#123;500&#125;</code> 后，500ms
              内完成的快速请求不会闪现 loading 遮罩；超过 500ms
              时平滑呈现加载提示文案。
            </Text>
            {quickTip && (
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.75 }}>
                状态：{quickTip}
              </div>
            )}
          </Card>
        </Spin>
      </Space>
    </Space>
  );
};

export default Demo;
