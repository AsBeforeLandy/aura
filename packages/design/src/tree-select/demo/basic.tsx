import React, { useState } from 'react';
import {
  Space,
  TreeSelect,
  type TreeNodeData,
  type TreeSelectValue,
} from '@aura-react-comp/design';

const treeData: TreeNodeData[] = [
  {
    key: 'dept-tech',
    title: '技术中心',
    children: [
      {
        key: 'dept-fe',
        title: '前端工程部',
        children: [
          { key: 'team-ui', title: '组件库组' },
          { key: 'team-vis', title: '可视化组' },
        ],
      },
      { key: 'dept-be', title: '服务端架构部' },
    ],
  },
  {
    key: 'dept-design',
    title: '体验设计中心',
    children: [
      { key: 'team-ux', title: '交互设计组' },
      { key: 'team-brand', title: '品牌视觉组' },
    ],
  },
];

/** 基础单选与可清空用法。 */
export default () => {
  const [value, setValue] = useState<TreeSelectValue | undefined>('team-ui');

  return (
    <Space direction="vertical" size="sm" style={{ width: '100%' }}>
      <TreeSelect
        treeData={treeData}
        value={value}
        onChange={(next) => setValue(next)}
        treeDefaultExpandAll
        allowClear
        placeholder="请选择所属部门"
        aria-label="选择所属部门"
      />
      <div style={{ fontSize: 12, opacity: 0.75 }}>
        当前选中值：{String(value ?? '无')}
      </div>
    </Space>
  );
};
