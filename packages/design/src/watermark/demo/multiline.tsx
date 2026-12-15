import React from 'react';
import { Watermark } from '@aura-react-comp/design';

/** 多行文字水印（常用于姓名 + 工号 + 日期）。 */
export default () => (
  <Watermark content={['Aura Internal', 'UID-20261214', '仅供内部审阅']}>
    <div style={{ height: 240, padding: 24 }}>
      <p>多行防泄密水印适合用于财务报表、研发文档与核心数据看板。</p>
    </div>
  </Watermark>
);
