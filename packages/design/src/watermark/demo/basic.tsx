import React from 'react';
import { Watermark } from '@aura-react-comp/design';

/** 基础单行文字水印。 */
export default () => (
  <Watermark content="Aura Design">
    <div style={{ height: 220, padding: 24 }}>
      <p>此处为受水印保护的业务内容区域，水印不会阻挡鼠标点击与文本选中。</p>
    </div>
  </Watermark>
);
