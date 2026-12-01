import React, { useState } from 'react';
import {
  Button,
  Drawer,
  Space,
  type DrawerPlacement,
} from '@aura-react-comp/design';

/** 四个弹出方向以及 extra / footer 操作区。 */
export default () => {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<DrawerPlacement>('right');

  const openWith = (dir: DrawerPlacement) => {
    setPlacement(dir);
    setOpen(true);
  };

  return (
    <>
      <Space wrap>
        <Button onClick={() => openWith('left')}>左侧</Button>
        <Button onClick={() => openWith('right')}>右侧</Button>
        <Button onClick={() => openWith('top')}>顶部</Button>
        <Button onClick={() => openWith('bottom')}>底部</Button>
      </Space>
      <Drawer
        open={open}
        placement={placement}
        size={placement === 'top' || placement === 'bottom' ? 240 : 400}
        title={`从 ${placement} 弹出`}
        extra={
          <Button size="sm" onClick={() => setOpen(false)}>
            重置
          </Button>
        }
        footer={
          <Space>
            <Button onClick={() => setOpen(false)}>取消</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              保存
            </Button>
          </Space>
        }
        onClose={() => setOpen(false)}
      >
        <p style={{ margin: 0 }}>
          当前方向：{placement}，支持在顶部 extra 与底部 footer 放置操作按钮。
        </p>
      </Drawer>
    </>
  );
};
