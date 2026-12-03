import React, { useState } from 'react';
import { DatePicker, Space } from '@aura-react-comp/design';

/** 基础日期选择、自定义格式与三档尺寸。 */
export default () => {
  const [dateText, setDateText] = useState('2026-06-15');

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <DatePicker
          aria-label="计划上线日期"
          value={dateText || null}
          onChange={(_date, str) => setDateText(str)}
        />
        <span>已选日期：{dateText || '未选择'}</span>
      </Space>
      <Space align="center" wrap>
        <DatePicker
          aria-label="斜杠格式日期"
          format="YYYY/MM/DD"
          defaultValue="2026/08/20"
        />
      </Space>
      <Space wrap>
        <DatePicker size="sm" aria-label="小尺寸日期" />
        <DatePicker size="md" aria-label="默认尺寸日期" />
        <DatePicker size="lg" aria-label="大尺寸日期" />
      </Space>
    </Space>
  );
};
