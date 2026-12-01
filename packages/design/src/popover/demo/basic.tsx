import React from 'react';
import { Button, Popover, Space } from '@aura-react-comp/design';

/** click、hover 与 focus 三种触发方式。 */
export default () => (
  <Space wrap>
    <Popover title="点击弹出" content="点击外部区域或按 ESC 键可关闭。">
      <Button>点击触发</Button>
    </Popover>
    <Popover
      trigger="hover"
      title="悬停弹出"
      content="鼠标移入目标或卡片内保持展开。"
    >
      <Button>悬停触发</Button>
    </Popover>
    <Popover
      trigger="focus"
      title="聚焦弹出"
      content="通过键盘 Tab 或点击获取焦点时展示。"
    >
      <Button>聚焦触发</Button>
    </Popover>
  </Space>
);
