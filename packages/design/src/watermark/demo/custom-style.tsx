import React from 'react';
import { Watermark } from '@aura-react-comp/design';

/** 自定义旋转角度、间距、字号与字重。 */
export default () => (
  <Watermark
    content="CONFIDENTIAL"
    rotate={-30}
    gap={[80, 72]}
    offset={[24, 24]}
    font={{
      color: 'rgba(124, 58, 237, 0.22)',
      fontSize: 16,
      fontWeight: 'weight',
      fontStyle: 'italic',
    }}
  >
    <div style={{ height: 240, padding: 24 }}>
      <p>可按需调整水印倾斜角、疏密间距与品牌色强调。</p>
    </div>
  </Watermark>
);
