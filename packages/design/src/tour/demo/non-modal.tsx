import React, { useRef, useState } from 'react';
import {
  Button,
  Space,
  Tour,
  type TourStepProps,
} from '@aura-react-comp/design';

/** 非模态轻量引导与自定义步骤指示器。 */
export default () => {
  const stepRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const steps: TourStepProps[] = [
    {
      title: '非模态轻量提示',
      description: '关闭 mask 后，用户可在阅读引导的同时继续浏览页面内容。',
      target: () => stepRef.current,
    },
    {
      title: '自定义进度展示',
      description: '通过 indicatorsRender 自由定制步骤进度文案或进度条。',
      target: () => stepRef.current,
      placement: 'right',
    },
  ];

  return (
    <>
      <Space wrap>
        <Button onClick={() => setOpen(true)}>开启非模态引导</Button>
        <Button ref={stepRef}>目标操作区</Button>
      </Space>
      <Tour
        open={open}
        mask={false}
        steps={steps}
        indicatorsRender={(curr, total) => (
          <span>{`第 ${curr + 1} 步 / 共 ${total} 步`}</span>
        )}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
