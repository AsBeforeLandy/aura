import React, { useState } from 'react';
import { Button, Drawer, Space, Text } from '@aura-react-comp/design';

/** 多层嵌套抽屉的 push 推开联动与自定义尺寸、页脚。 */
const Demo: React.FC = () => {
  const [parentOpen, setParentOpen] = useState(false);
  const [childOpen, setChildOpen] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setParentOpen(true)}>
        打开一级抽屉
      </Button>

      <Drawer
        open={parentOpen}
        title="一级抽屉：项目部署配置"
        size={520}
        push={{ distance: 160 }}
        onClose={() => setParentOpen(false)}
        extra={
          <Button size="sm" onClick={() => setChildOpen(true)}>
            高级策略
          </Button>
        }
        footer={
          <Space wrap style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setParentOpen(false)}>取消</Button>
            <Button variant="primary" onClick={() => setParentOpen(false)}>
              保存配置
            </Button>
          </Space>
        }
      >
        <Space direction="vertical" size="md" style={{ width: '100%' }}>
          <Text>
            一级抽屉宽度为 520px，配置了{' '}
            <code>push=&#123;&#123; distance: 160 &#125;&#125;</code>。
            打开嵌套子抽屉时，当前抽屉会自动向左平滑推开。
          </Text>
          <Button variant="primary" onClick={() => setChildOpen(true)}>
            打开二级嵌套抽屉
          </Button>
        </Space>

        <Drawer
          open={childOpen}
          title="二级抽屉：灰度与回滚策略"
          size={360}
          onClose={() => setChildOpen(false)}
          footer={
            <Space wrap style={{ justifyContent: 'flex-end', width: '100%' }}>
              <Button onClick={() => setChildOpen(false)}>关闭</Button>
              <Button variant="primary" onClick={() => setChildOpen(false)}>
                应用策略
              </Button>
            </Space>
          }
        >
          <Space direction="vertical" size="sm">
            <Text>当前处于第二层嵌套抽屉（宽度 360px）。</Text>
            <Text style={{ fontSize: 13, opacity: 0.75 }}>
              关闭此抽屉或按下 ESC 键后，父级抽屉会自动复位至原位置。
            </Text>
          </Space>
        </Drawer>
      </Drawer>
    </>
  );
};

export default Demo;
