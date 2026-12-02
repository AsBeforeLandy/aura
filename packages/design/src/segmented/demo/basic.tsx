import React, { useState } from 'react';
import { Segmented, Space, type SegmentedValue } from '@aura-react-comp/design';

/** 基础与受控用法。 */
export default () => {
  const [period, setPeriod] = useState<SegmentedValue>('周视图');

  return (
    <Space direction="vertical">
      <Segmented
        aria-label="统计周期"
        options={['日视图', '周视图', '月视图', '年视图']}
        value={period}
        onChange={setPeriod}
      />
      <span>当前选中：{period}</span>
    </Space>
  );
};
