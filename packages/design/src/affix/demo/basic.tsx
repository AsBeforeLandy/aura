import React, { useState } from 'react';
import { Affix, Button, Space } from '@aura-react-comp/design';

/** 顶部与底部固钉基础用法 */
export default () => {
  const [top, setTop] = useState(16);
  const [bottom, setBottom] = useState(16);

  return (
    <Space wrap>
      <Affix offsetTop={top}>
        <Button variant="primary" onClick={() => setTop((v) => v + 12)}>
          顶部固钉（offsetTop: {top}px）
        </Button>
      </Affix>
      <Affix offsetBottom={bottom}>
        <Button onClick={() => setBottom((v) => v + 12)}>
          底部固钉（offsetBottom: {bottom}px）
        </Button>
      </Affix>
    </Space>
  );
};
