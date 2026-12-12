import React from 'react';
import { Tooltip, Button, Space } from '@aura-react-comp/design';

const Demo: React.FC = () => (
  <Space size="md" wrap>
    <Tooltip content="这是一个提示">
      <Button>悬停我</Button>
    </Tooltip>
  </Space>
);

export default Demo;
