import React from 'react';
import { InputNumber, Space } from '@aura-react-comp/design';

/** 校验状态、前后缀、隐藏步进按钮与禁用。 */
export default () => (
  <Space direction="vertical">
    <Space wrap>
      <InputNumber
        aria-label="隐藏步进"
        controls={false}
        defaultValue={100}
        suffix="%"
      />
      <InputNumber aria-label="错误状态" status="error" defaultValue={-1} />
      <InputNumber aria-label="警告状态" status="warning" defaultValue={99} />
    </Space>
    <Space wrap>
      <InputNumber aria-label="禁用态" disabled defaultValue={5} />
      <InputNumber aria-label="只读态" readOnly defaultValue={8} />
    </Space>
  </Space>
);
