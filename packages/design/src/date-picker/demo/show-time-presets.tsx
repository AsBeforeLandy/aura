import React, { useMemo, useState } from 'react';
import {
  DatePicker,
  Space,
  type DatePickerPreset,
} from '@aura-react-comp/design';

/** 开启 showTime 精确选择时分秒，并配置左侧快捷预设。 */
export default () => {
  const [dateTimeText, setDateTimeText] = useState('2026-06-15 14:30:00');

  const presets = useMemo<DatePickerPreset[]>(
    () => [
      {
        label: '昨天',
        value: () => {
          const d = new Date();
          d.setDate(d.getDate() - 1);
          return d;
        },
      },
      {
        label: '一周前',
        value: () => {
          const d = new Date();
          d.setDate(d.getDate() - 7);
          return d;
        },
      },
      {
        label: '一月后',
        value: () => {
          const d = new Date();
          d.setMonth(d.getMonth() + 1);
          return d;
        },
      },
    ],
    [],
  );

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <DatePicker
          showTime
          aria-label="发布时间"
          value={dateTimeText || null}
          presets={presets}
          onChange={(_d, str) => setDateTimeText(str)}
        />
        <span>已选时间：{dateTimeText || '未选择'}</span>
      </Space>
      <Space align="center" wrap>
        <DatePicker
          aria-label="预设日期"
          placeholder="带快捷预设的单日选择"
          presets={presets}
        />
      </Space>
    </Space>
  );
};
