import React, { useState } from 'react';
import { ColorPicker, Space, Tag } from '@aura-react-comp/design';

/** 受控模式与透明度滑条调节。 */
export default () => {
  const [color, setColor] = useState('#7c3aedcc');
  const [cssText, setCssText] = useState('rgba(124, 58, 237, 0.8)');

  return (
    <Space wrap align="center">
      <ColorPicker
        value={color}
        format="rgb"
        disabledAlpha={false}
        showText
        onChange={(hex, css) => {
          setColor(hex);
          setCssText(css);
        }}
      />
      <Tag color={cssText}>{cssText}</Tag>
    </Space>
  );
};
