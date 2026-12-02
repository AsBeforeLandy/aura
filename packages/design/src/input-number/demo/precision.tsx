import React from 'react';
import { InputNumber, Space } from '@aura-react-comp/design';

/** 小数步长、定点精度与格式化展示。 */
export default () => (
  <Space direction="vertical">
    <InputNumber
      aria-label="小数步进"
      defaultValue={0.1}
      step={0.1}
      precision={2}
    />
    <InputNumber
      aria-label="金额输入"
      defaultValue={1000}
      prefix="¥"
      style={{ width: 180 }}
      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
      parser={(v) => (v ?? '').replace(/,/g, '')}
    />
  </Space>
);
