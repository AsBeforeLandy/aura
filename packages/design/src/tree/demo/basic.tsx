import React, { useState } from 'react';
import { Tree, type TreeNodeData } from '@aura-react-comp/design';

const treeData: TreeNodeData[] = [
  {
    key: 'org-1',
    title: '技术研发中心',
    children: [
      {
        key: 'org-1-1',
        title: '前端架构部',
        children: [
          { key: 'org-1-1-1', title: '设计系统组' },
          { key: 'org-1-1-2', title: '可视化引擎组' },
        ],
      },
      {
        key: 'org-1-2',
        title: '平台基础设施部',
        children: [{ key: 'org-1-2-1', title: '云原生团队' }],
      },
    ],
  },
  {
    key: 'org-2',
    title: '产品设计中心',
    children: [
      { key: 'org-2-1', title: '体验设计部' },
      { key: 'org-2-2', title: '用户研究部', disabled: true },
    ],
  },
];

/** 基础树形展示与节点选择。 */
export default () => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['org-1-1-1']);

  return (
    <div>
      <Tree
        treeData={treeData}
        defaultExpandedKeys={['org-1', 'org-1-1']}
        selectedKeys={selectedKeys}
        onSelect={(keys) => setSelectedKeys(keys)}
        blockNode
      />
    </div>
  );
};
