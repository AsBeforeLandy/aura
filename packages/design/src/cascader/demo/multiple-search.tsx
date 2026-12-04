import React, { useState } from 'react';
import {
  Cascader,
  Space,
  type CascaderOption,
  type CascaderValue,
} from '@aura-react-comp/design';

const options: CascaderOption[] = [
  {
    value: 'product',
    label: '产品线',
    children: [
      {
        value: 'cloud',
        label: '云计算',
        children: [
          { value: 'ecs', label: '弹性计算' },
          { value: 'oss', label: '对象存储' },
        ],
      },
      {
        value: 'ai',
        label: '智能平台',
        children: [
          { value: 'model', label: '模型服务' },
          { value: 'agent', label: '智能体编排' },
        ],
      },
    ],
  },
  {
    value: 'ops',
    label: '运维治理',
    children: [
      { value: 'monitor', label: '可观测监控' },
      { value: 'security', label: '安全审计' },
    ],
  },
];

/** 多选标签展示与扁平路径搜索。 */
export default () => {
  const [values, setValues] = useState<CascaderValue>([
    ['product', 'ai', 'agent'],
    ['ops', 'monitor'],
  ]);

  return (
    <Space direction="vertical" size="sm" style={{ width: '100%' }}>
      <Cascader
        options={options}
        value={values}
        onChange={(next) => setValues(next)}
        multiple
        showSearch
        allowClear
        maxTagCount={2}
        placeholder="搜索或勾选多个业务线路径"
        aria-label="搜索或勾选多个业务线路径"
      />
    </Space>
  );
};
