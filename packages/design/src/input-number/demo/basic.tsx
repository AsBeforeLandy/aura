import React, { useState } from 'react';
import { InputNumber, Space } from '@aura-react-comp/design';

/** 基础与上下界限制。 */
export default () => {
  const [val, setVal] = useState<number | null>(3);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <InputNumber
          aria-label="商品数量"
          min={0}
          max={10}
          value={val}
          onChange={setVal}
        />
        <span>当前值：{val ?? '空'}</span>
      </Space>
      <Space wrap>
        <InputNumber size="sm" defaultValue={10} aria-label="小尺寸数字输入" />
        <InputNumber
          size="md"
          defaultValue={20}
          aria-label="默认尺寸数字输入"
        />
        <InputNumber size="lg" defaultValue={30} aria-label="大尺寸数字输入" />
      </Space>
    </Space>
  );
};
