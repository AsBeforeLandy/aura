import React, { useState } from 'react';
import { Button, Drawer } from '@aura-react-comp/design';

/** 基础右侧抽屉。 */
export default () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        打开抽屉
      </Button>
      <Drawer open={open} title="组件配置详情" onClose={() => setOpen(false)}>
        <p style={{ marginTop: 0 }}>这里展示基础抽屉的主体内容。</p>
        <p style={{ marginBottom: 0 }}>
          点击遮罩层、右上角关闭按钮或按 ESC 键均可关闭。
        </p>
      </Drawer>
    </>
  );
};
