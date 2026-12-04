import React, { useState } from 'react';
import {
  Space,
  TreeSelect,
  type TreeNodeData,
  type TreeSelectValue,
} from '@aura-react-comp/design';

const treeData: TreeNodeData[] = [
  {
    key: 'cn',
    title: '中国',
    children: [
      {
        key: 'zj',
        title: '浙江省',
        children: [
          { key: 'hz', title: '杭州市' },
          { key: 'nb', title: '宁波市' },
        ],
      },
      {
        key: 'gd',
        title: '广东省',
        children: [
          { key: 'sz', title: '深圳市' },
          { key: 'gz', title: '广州市' },
        ],
      },
    ],
  },
];

/** 复选框多选、标签收敛与实时搜索（保留祖先路径）。 */
export default () => {
  const [values, setValues] = useState<TreeSelectValue | undefined>([
    'hz',
    'sz',
  ]);

  return (
    <Space direction="vertical" size="sm" style={{ width: '100%' }}>
      <TreeSelect
        treeData={treeData}
        value={values}
        onChange={(next) => setValues(next)}
        treeCheckable
        showSearch
        allowClear
        treeDefaultExpandAll
        maxTagCount={2}
        placeholder="搜索并勾选目标城市"
        aria-label="搜索并勾选目标城市"
      />
    </Space>
  );
};
