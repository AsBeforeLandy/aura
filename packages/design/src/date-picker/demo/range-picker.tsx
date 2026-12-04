import React, { useMemo, useState } from 'react';
import {
  DatePicker,
  Space,
  type DateRangeValue,
} from '@aura-react-comp/design';

/** 日期范围选择、悬停区间预览与区间快捷预设。 */
export default () => {
  const [rangeText, setRangeText] = useState<[string, string]>([
    '2026-06-05',
    '2026-06-18',
  ]);

  const presets = useMemo(
    () => [
      {
        label: '近 7 天',
        value: (): [Date, Date] => {
          const end = new Date();
          const start = new Date();
          start.setDate(end.getDate() - 6);
          return [start, end];
        },
      },
      {
        label: '近 30 天',
        value: (): [Date, Date] => {
          const end = new Date();
          const start = new Date();
          start.setDate(end.getDate() - 29);
          return [start, end];
        },
      },
      {
        label: '本月',
        value: (): [Date, Date] => {
          const now = new Date();
          return [
            new Date(now.getFullYear(), now.getMonth(), 1),
            new Date(now.getFullYear(), now.getMonth() + 1, 0),
          ];
        },
      },
    ],
    [],
  );

  const handleChange = (
    _dates: DateRangeValue | null,
    strs: [string, string],
  ) => {
    setRangeText(strs);
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <DatePicker.RangePicker
          aria-label="活动时间范围"
          defaultValue={['2026-06-05', '2026-06-18']}
          presets={presets}
          onChange={handleChange}
        />
        <span>
          已选区间：
          {rangeText[0] && rangeText[1]
            ? `${rangeText[0]} ~ ${rangeText[1]}`
            : '未选择'}
        </span>
      </Space>
      <Space wrap>
        <DatePicker.RangePicker
          aria-label="受限区间"
          minDate="2026-06-01"
          maxDate="2026-06-30"
          placeholder={['限定开始', '限定结束']}
        />
        <DatePicker.RangePicker
          aria-label="错误状态区间"
          status="error"
          size="sm"
        />
      </Space>
    </Space>
  );
};
