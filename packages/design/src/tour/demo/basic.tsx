import React, { useRef, useState } from 'react';
import {
  Button,
  Space,
  Tour,
  type TourStepProps,
} from '@aura-react-comp/design';

/** 基础分步高亮漫游引导。 */
export default () => {
  const ref1 = useRef<HTMLButtonElement | null>(null);
  const ref2 = useRef<HTMLButtonElement | null>(null);
  const ref3 = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const steps: TourStepProps[] = [
    {
      title: '新建项目',
      description: '点击这里创建新的设计或工程空间。',
      target: () => ref1.current,
    },
    {
      title: '发布变更',
      description: '完成预览与校验后，一键发布到目标环境。',
      target: () => ref2.current,
    },
    {
      title: '更多配置',
      description: '随时调整权限、通知与主题色板。',
      target: () => ref3.current,
    },
  ];

  return (
    <>
      <Space wrap>
        <Button variant="primary" onClick={() => setOpen(true)}>
          开始引导
        </Button>
        <Button ref={ref1}>新建项目</Button>
        <Button ref={ref2}>发布变更</Button>
        <Button ref={ref3}>更多配置</Button>
      </Space>
      <Tour open={open} steps={steps} onClose={() => setOpen(false)} />
    </>
  );
};
