import React, { useState } from 'react';
import { TimePicker, Space } from '@aura-react-comp/design';

/** 基础受控选择、格式切换、12 小时制与三档尺寸。 */
export default () => {
  const [time, setTime] = useState<string | null>('14:30:00');

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <TimePicker aria-label="定时执行时间" value={time} onChange={setTime} />
        <span>当前选择：{time ?? '未选择'}</span>
      </Space>

      <Space align="center" wrap>
        <TimePicker aria-label="时分格式" format="HH:mm" defaultValue="09:30" />
        <TimePicker
          aria-label="12小时制时间"
          use12Hours
          defaultValue="02:15:00 PM"
        />
      </Space>

      <Space wrap>
        <TimePicker size="sm" aria-label="小尺寸时间选择" />
        <TimePicker size="md" aria-label="默认尺寸时间选择" />
        <TimePicker size="lg" aria-label="大尺寸时间选择" />
      </Space>
    </Space>
  );
};
