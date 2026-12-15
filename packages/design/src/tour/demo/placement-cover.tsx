import React, { useRef, useState } from 'react';
import {
  Button,
  Space,
  Tour,
  type TourStepProps,
} from '@aura-react-comp/design';

/** 封面插图、方位与主色卡片风格。 */
export default () => {
  const targetRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const steps: TourStepProps[] = [
    {
      title: '欢迎使用 Aura 工作台',
      description: '未指定目标元素时，卡片将自动居中呈现欢迎导语。',
      cover: (
        <div
          style={{
            height: 88,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--aura-primary-100)',
            color: 'var(--aura-primary-700)',
            fontWeight: 600,
          }}
        >
          Aura v1.1 导览卡片
        </div>
      ),
    },
    {
      title: '主色高亮步骤',
      description: '可针对重点引导步骤切换为 primary 主色风格并指定弹出方位。',
      placement: 'top',
      type: 'primary',
      target: () => targetRef.current,
    },
  ];

  return (
    <>
      <Space wrap>
        <Button variant="primary" onClick={() => setOpen(true)}>
          打开带封面引导
        </Button>
        <Button ref={targetRef}>重点功能入口</Button>
      </Space>
      <Tour open={open} steps={steps} onClose={() => setOpen(false)} />
    </>
  );
};
