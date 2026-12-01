import React, { useState } from 'react';
import { Button, Modal, Space } from '@aura-react-comp/design';

/** 居中展示、自定义宽度与自定义页脚。 */
export default () => {
  const [centeredOpen, setCenteredOpen] = useState(false);
  const [noFooterOpen, setNoFooterOpen] = useState(false);

  return (
    <Space>
      <Button onClick={() => setCenteredOpen(true)}>居中与自定义页脚</Button>
      <Button onClick={() => setNoFooterOpen(true)}>隐藏页脚</Button>

      <Modal
        open={centeredOpen}
        centered
        width={420}
        title="自定义页脚"
        onCancel={() => setCenteredOpen(false)}
        footer={
          <Button variant="primary" onClick={() => setCenteredOpen(false)}>
            我知道了
          </Button>
        }
      >
        <p style={{ margin: 0 }}>对话框已垂直居中，宽度设置为 420px。</p>
      </Modal>

      <Modal
        open={noFooterOpen}
        title="纯内容预览"
        footer={null}
        destroyOnClose
        onCancel={() => setNoFooterOpen(false)}
      >
        <p style={{ margin: 0 }}>传入 footer=null 可隐藏底部按钮栏。</p>
      </Modal>
    </Space>
  );
};
