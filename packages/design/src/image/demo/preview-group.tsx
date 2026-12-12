import React from 'react';
import { Image, Space } from '@aura-react-comp/design';

function makePoster(title: string, from: string, to: string): string {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280" viewBox="0 0 420 280"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${from}"/><stop offset="100%" stop-color="${to}"/></linearGradient></defs><rect width="420" height="280" fill="url(#g)"/><text x="210" y="150" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="600">${title}</text></svg>`,
    )
  );
}

const poster1 = makePoster('Violet 主题', '#7c3aed', '#a855f7');
const poster2 = makePoster('Ocean 主题', '#2563eb', '#3b82f6');
const poster3 = makePoster('Sunset 主题', '#ea580c', '#f59e0b');
const poster3Hd = makePoster('Sunset 高清原图', '#c2410c', '#fbbf24');

/** 多图组合预览：点击任意子图可打开对应下标，支持按钮与方向键切换及自定义高清预览源。 */
export default () => (
  <Image.PreviewGroup>
    <Space size="md" wrap>
      <Image width={160} height={110} src={poster1} alt="Violet 主题" />
      <Image width={160} height={110} src={poster2} alt="Ocean 主题" />
      <Image
        width={160}
        height={110}
        src={poster3}
        alt="Sunset 主题"
        preview={{ src: poster3Hd }}
      />
    </Space>
  </Image.PreviewGroup>
);
