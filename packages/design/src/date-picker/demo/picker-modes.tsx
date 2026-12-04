import React, { useState } from 'react';
import { DatePicker, Space } from '@aura-react-comp/design';

/** 支持日、月、季、年四种粒度，以及面板顶部点击年月快速切换视图。 */
export default () => {
  const [monthVal, setMonthVal] = useState('2026-05');
  const [quarterVal, setQuarterVal] = useState('2026-Q2');
  const [yearVal, setYearVal] = useState('2026');

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space wrap align="center">
        <DatePicker
          picker="month"
          aria-label="选择月份"
          placeholder="请选择月份"
          value={monthVal || null}
          onChange={(_d, str) => setMonthVal(str)}
        />
        <DatePicker
          picker="quarter"
          aria-label="选择季度"
          placeholder="请选择季度"
          value={quarterVal || null}
          onChange={(_d, str) => setQuarterVal(str)}
        />
        <DatePicker
          picker="year"
          aria-label="选择年份"
          placeholder="请选择年份"
          value={yearVal || null}
          onChange={(_d, str) => setYearVal(str)}
        />
      </Space>
      <span style={{ color: 'var(--aura-text-secondary)' }}>
        当前值：月份 {monthVal || '-'} / 季度 {quarterVal || '-'} / 年份{' '}
        {yearVal || '-'}
      </span>
    </Space>
  );
};
