import React, { useState } from 'react';
import { Button, Input, Popover, Space, Text } from '@aura-react-comp/design';

/** 演示 hover / click / focus 三种触发方式与受控 open 状态。 */
const Demo: React.FC = () => {
  const [controlledOpen, setControlledOpen] = useState(false);

  return (
    <Space direction="vertical" size="md" style={{ width: '100%' }}>
      <Space wrap align="center">
        <Popover
          trigger="hover"
          mouseEnterDelay={150}
          mouseLeaveDelay={200}
          title="悬停触发"
          content="支持配置移入与移出延迟，鼠标移至卡片内不会闪退。"
        >
          <Button>Hover 悬停</Button>
        </Popover>

        <Popover
          trigger="click"
          title="点击触发"
          content="点击触发按钮切换展开，点击外部区域或按 ESC 自动关闭。"
        >
          <Button>Click 点击</Button>
        </Popover>

        <Popover
          trigger="focus"
          placement="bottom"
          title="输入规范提示"
          content="项目标识仅支持小写字母、数字与连字符，长度 3~32 位。"
        >
          <Input placeholder="Focus 聚焦查看提示" style={{ width: 180 }} />
        </Popover>
      </Space>

      <Space wrap align="center">
        <Popover
          open={controlledOpen}
          onOpenChange={setControlledOpen}
          title="受控气泡卡片"
          content={
            <Space direction="vertical" size="sm">
              <Text style={{ fontSize: 13 }}>
                展开状态完全由外部 state 驱动，可在内部主动关闭。
              </Text>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setControlledOpen(false)}
              >
                确认并关闭
              </Button>
            </Space>
          }
        >
          <Button variant="primary">
            {controlledOpen ? '受控展开中' : '点击打开受控卡片'}
          </Button>
        </Popover>

        <Button
          size="sm"
          variant="dashed"
          onClick={() => setControlledOpen((prev) => !prev)}
        >
          外部切换：{controlledOpen ? '关闭' : '打开'}
        </Button>
      </Space>
    </Space>
  );
};

export default Demo;
