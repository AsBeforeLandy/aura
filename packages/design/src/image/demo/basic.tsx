import React from 'react';
import { Image, Space } from '@aura-react-comp/design';

const sampleCover =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient></defs><rect width="400" height="260" fill="url(#g)"/><circle cx="310" cy="80" r="46" fill="#ffffff" fill-opacity="0.22"/><text x="32" y="210" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="600">Aura Design</text></svg>',
  );

/** 基础图片展示与点击全屏预览。 */
export default () => (
  <Space size="md" wrap>
    <Image width={220} height={140} src={sampleCover} alt="Aura 极光示例图" />
    <Image
      width={220}
      height={140}
      src={sampleCover}
      alt="禁用预览示例图"
      preview={false}
    />
  </Space>
);
