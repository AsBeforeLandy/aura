import React from 'react';
import { Avatar, Button, List } from '@aura-react-comp/design';

interface MemberItem {
  id: string;
  name: string;
  role: string;
}

const members: MemberItem[] = [
  { id: '1', name: '林语', role: '前端架构师 · 负责设计系统与组件底座' },
  { id: '2', name: '周辰', role: '交互设计师 · 负责多主题色板与无障碍规范' },
  { id: '3', name: '苏晴', role: '质量工程师 · 负责自动化测试与门禁体系' },
];

/** 带边框、头尾区、List.Item.Meta 与操作区的基础列表。 */
export default () => (
  <List<MemberItem>
    bordered
    header="项目核心成员"
    footer={`共 ${members.length} 位成员`}
    rowKey="id"
    dataSource={members}
    renderItem={(item) => (
      <List.Item
        actions={[
          <Button key="edit" size="sm" variant="link">
            编辑
          </Button>,
          <Button key="more" size="sm" variant="link">
            详情
          </Button>,
        ]}
      >
        <List.Item.Meta
          avatar={<Avatar variant="primary">{item.name.slice(0, 1)}</Avatar>}
          title={item.name}
          description={item.role}
        />
      </List.Item>
    )}
  />
);
