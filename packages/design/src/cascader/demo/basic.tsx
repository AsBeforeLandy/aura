import React, { useState } from 'react';
import {
  Cascader,
  Space,
  type CascaderOption,
  type CascaderValue,
} from '@aura-react-comp/design';

const options: CascaderOption[] = [
  {
    value: 'zhejiang',
    label: '浙江省',
    children: [
      {
        value: 'hangzhou',
        label: '杭州市',
        children: [
          { value: 'xihu', label: '西湖区' },
          { value: 'binjiang', label: '滨江区' },
        ],
      },
      {
        value: 'ningbo',
        label: '宁波市',
        children: [{ value: 'yinzhou', label: '鄞州区' }],
      },
    ],
  },
  {
    value: 'jiangsu',
    label: '江苏省',
    children: [
      {
        value: 'nanjing',
        label: '南京市',
        children: [{ value: 'xuanwu', label: '玄武区' }],
      },
    ],
  },
];

/** 基础三级联动选择，支持悬停展开与一键清空。 */
export default () => {
  const [value, setValue] = useState<CascaderValue>([
    'zhejiang',
    'hangzhou',
    'xihu',
  ]);

  return (
    <Space direction="vertical" size="sm" style={{ width: '100%' }}>
      <Cascader
        options={options}
        value={value}
        onChange={(next) => setValue(next)}
        expandTrigger="hover"
        allowClear
        placeholder="请选择省 / 市 / 区"
        aria-label="选择省市区"
      />
      <div style={{ fontSize: 12, opacity: 0.75 }}>
        当前路径值：{Array.isArray(value) ? value.join(' / ') || '无' : '无'}
      </div>
    </Space>
  );
};
