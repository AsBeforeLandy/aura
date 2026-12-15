import React, { useState } from 'react';
import { Input, QRCode, Space } from '@aura-react-comp/design';

/** 基础与动态文本二维码生成。 */
export default () => {
  const [text, setText] = useState('https://aura.design/components/qr-code');

  return (
    <Space direction="vertical" size={12}>
      <QRCode value={text || 'https://aura.design'} />
      <Input
        value={text}
        placeholder="输入任意链接或中文内容"
        onChange={(e) => setText(e.target.value)}
        style={{ width: 260 }}
      />
    </Space>
  );
};
