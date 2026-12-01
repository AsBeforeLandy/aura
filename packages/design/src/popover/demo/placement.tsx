import React, { useState } from 'react';
import { Button, Popover, Space } from '@aura-react-comp/design';

/** 四个方向定位与受控开关。 */
export default () => {
  const [open, setOpen] = useState(false);

  return (
    <Space wrap>
      <Popover placement="top" content="上方弹出卡片">
        <Button>Top</Button>
      </Popover>
      <Popover placement="bottom" content="下方弹出卡片">
        <Button>Bottom</Button>
      </Popover>
      <Popover placement="left" content="左侧弹出卡片">
        <Button>Left</Button>
      </Popover>
      <Popover placement="right" content="右侧弹出卡片">
        <Button>Right</Button>
      </Popover>
      <Popover
        open={open}
        onOpenChange={setOpen}
        title="受控卡片"
        content={
          <Space direction="vertical" size="sm">
            <span>可通过内部按钮主动关闭。</span>
            <Button size="sm" variant="primary" onClick={() => setOpen(false)}>
              关闭卡片
            </Button>
          </Space>
        }
      >
        <Button variant="primary">受控模式</Button>
      </Popover>
    </Space>
  );
};
