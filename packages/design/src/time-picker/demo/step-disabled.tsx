import React from 'react';
import { TimePicker, Space } from '@aura-react-comp/design';

/** 步长间隔、禁用非工作时间以及校验状态与禁用态展示。 */
export default () => (
  <Space direction="vertical" style={{ width: '100%' }}>
    <Space align="center" wrap>
      <TimePicker
        aria-label="步长选择"
        hourStep={2}
        minuteStep={15}
        secondStep={10}
        defaultValue="10:30:00"
      />
      <TimePicker
        aria-label="工作时间段"
        format="HH:mm"
        disabledTime={() => ({
          disabledHours: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 19, 20, 21, 22, 23],
          disabledMinutes: (hour: number) =>
            hour === 12 ? [0, 15, 30, 45] : [],
        })}
      />
    </Space>

    <Space align="center" wrap>
      <TimePicker
        aria-label="错误状态"
        status="error"
        defaultValue="11:20:00"
      />
      <TimePicker
        aria-label="警告状态"
        status="warning"
        defaultValue="18:00:00"
      />
      <TimePicker aria-label="禁用状态" disabled defaultValue="09:00:00" />
    </Space>
  </Space>
);
