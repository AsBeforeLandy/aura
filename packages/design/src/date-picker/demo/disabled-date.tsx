import React from 'react';
import { DatePicker, Space } from '@aura-react-comp/design';

/** 禁用范围、禁止选择周末与校验状态。 */
export default () => (
  <Space direction="vertical" style={{ width: '100%' }}>
    <DatePicker
      aria-label="预约日期"
      defaultValue="2026-05-12"
      minDate="2026-05-05"
      maxDate="2026-05-25"
      disabledDate={(d) => d.getDay() === 0 || d.getDay() === 6}
    />
    <Space wrap>
      <DatePicker status="error" aria-label="错误状态日期" />
      <DatePicker status="warning" aria-label="警告状态日期" />
    </Space>
    <Space wrap>
      <DatePicker disabled defaultValue="2026-05-10" aria-label="禁用日期" />
      <DatePicker readOnly defaultValue="2026-05-10" aria-label="只读日期" />
    </Space>
  </Space>
);
