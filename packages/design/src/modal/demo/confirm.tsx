import React from 'react';
import { Button, Modal, Space, message } from '@aura-react-comp/design';

/** 命令式弹窗（静态方法 + useModal Hook）与异步关闭加载态。 */
const Demo: React.FC = () => {
  const [modalApi, contextHolder] = Modal.useModal();

  const handleStaticConfirm = () => {
    Modal.confirm({
      title: '确认发布当前版本？',
      content:
        '点击确认后将模拟异步提交，期间按钮自动进入加载状态，完成后关闭弹窗。',
      okText: '确认发布',
      cancelText: '取消',
      onOk: () =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            message.success('版本发布成功');
            resolve();
          }, 1000);
        }),
    });
  };

  const handleStaticInfo = () => {
    Modal.info({
      title: '系统维护通知',
      content:
        '本周日凌晨 02:00 - 03:00 将进行常规数据备份，届时服务会有短暂只读。',
      okText: '知道了',
    });
  };

  const handleHookConfirm = () => {
    modalApi.confirm({
      title: '删除数据看板',
      content:
        '使用 Modal.useModal() 可继承当前主题与国际化上下文，确认后将异步清理关联配置。',
      okText: '确认删除',
      cancelText: '再想想',
      onOk: () =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            message.info('已删除目标看板');
            resolve();
          }, 800);
        }),
    });
  };

  const handleHookWarning = () => {
    modalApi.warning({
      title: '配额即将耗尽',
      content: '当前工作空间存储用量已达到 90%，请及时清理历史构建产物或扩容。',
      okText: '已知悉',
    });
  };

  return (
    <>
      {contextHolder}
      <Space wrap>
        <Button variant="primary" onClick={handleStaticConfirm}>
          异步确认（Modal.confirm）
        </Button>
        <Button onClick={handleStaticInfo}>信息提示（Modal.info）</Button>
        <Button danger onClick={handleHookConfirm}>
          上下文确认（useModal）
        </Button>
        <Button variant="dashed" onClick={handleHookWarning}>
          警告弹窗（useModal）
        </Button>
      </Space>
    </>
  );
};

export default Demo;
