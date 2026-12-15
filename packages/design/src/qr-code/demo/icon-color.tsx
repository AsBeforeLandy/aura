import React from 'react';
import { QRCode, Space } from '@aura-react-comp/design';

const LOGO_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#7c3aed"/><text x="20" y="26" font-size="20" font-weight="700" text-anchor="middle" fill="#ffffff" font-family="sans-serif">A</text></svg>',
  );

/** 自定义颜色、中心图标与无边框样式。 */
export default () => (
  <Space wrap align="center" size={16}>
    <QRCode
      value="https://aura.design"
      errorLevel="H"
      icon={LOGO_SVG}
      color="#7c3aed"
      bgColor="#faf5ff"
    />
    <QRCode
      value="https://aura.design/ocean"
      color="#2563eb"
      bordered={false}
      size={140}
    />
  </Space>
);
