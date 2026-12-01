import React, { useState } from 'react';
import { Button, Modal } from '@aura-react-comp/design';

/** 基础对话框与异步提交加载态。 */
export default () => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleOk = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setOpen(false);
    }, 600);
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        打开对话框
      </Button>
      <Modal
        open={open}
        title="发布变更确认"
        confirmLoading={loading}
        onOk={handleOk}
        onCancel={() => setOpen(false)}
      >
        <p style={{ margin: 0 }}>
          确认将本次主题令牌与基础组件更新同步到当前环境吗？
        </p>
      </Modal>
    </>
  );
};
