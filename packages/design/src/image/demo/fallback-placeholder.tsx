import React, { useState } from 'react';
import { Button, Image, Skeleton, Space } from '@aura-react-comp/design';

const fallbackSvg =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140" viewBox="0 0 200 140"><rect width="200" height="140" fill="#e5e7eb"/><text x="100" y="76" text-anchor="middle" fill="#6b7280" font-family="sans-serif" font-size="14">默认兜底图</text></svg>',
  );

const validSvg =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140" viewBox="0 0 200 140"><rect width="200" height="140" fill="#10b981"/><text x="100" y="76" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="16">加载成功</text></svg>',
  );

/** 加载失败自动切换兜底图，以及自定义加载占位节点。 */
export default () => {
  const [src, setSrc] = useState(validSvg);

  return (
    <Space direction="vertical" size="md">
      <Space size="md" wrap>
        <Image
          width={200}
          height={140}
          src="https://invalid.aura.local/not-found.png"
          fallback={fallbackSvg}
          alt="加载失败兜底示例"
        />
        <Image
          width={200}
          height={140}
          src={src}
          alt="带占位加载图"
          placeholder={<Skeleton active paragraph={{ rows: 2 }} />}
        />
      </Space>
      <div>
        <Button
          size="sm"
          onClick={() =>
            setSrc((prev) =>
              prev === validSvg ? `${validSvg}#${Date.now()}` : validSvg,
            )
          }
        >
          重新加载图片
        </Button>
      </div>
    </Space>
  );
};
