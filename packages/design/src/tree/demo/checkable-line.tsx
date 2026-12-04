import React, { useState } from 'react';
import { Space, Tree, type TreeNodeData } from '@aura-react-comp/design';

const treeData: TreeNodeData[] = [
  {
    key: 'perm-1',
    title: '系统管理',
    children: [
      {
        key: 'perm-1-1',
        title: '用户权限',
        children: [
          { key: 'perm-1-1-1', title: '查看用户' },
          { key: 'perm-1-1-2', title: '编辑角色' },
        ],
      },
      { key: 'perm-1-2', title: '审计日志' },
    ],
  },
  {
    key: 'perm-2',
    title: '内容中心',
    children: [
      { key: 'perm-2-1', title: '文档管理' },
      { key: 'perm-2-2', title: '模板市场' },
    ],
  },
];

/** 复选框父子级联、连接线与图标展示。 */
export default () => {
  const [checkedKeys, setCheckedKeys] = useState<string[]>(['perm-1-1-1']);

  return (
    <Space direction="vertical" size="sm" style={{ width: '100%' }}>
      <Tree
        treeData={treeData}
        defaultExpandAll
        checkable
        showLine
        showIcon
        checkedKeys={checkedKeys}
        onCheck={(keys) => setCheckedKeys(keys)}
      />
      <div style={{ fontSize: 12, opacity: 0.75 }}>
        已勾选节点：{checkedKeys.join(', ') || '无'}
      </div>
    </Space>
  );
};
