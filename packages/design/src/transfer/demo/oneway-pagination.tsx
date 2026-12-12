import React, { useState } from 'react';
import { Transfer, type TransferItem } from '@aura-react-comp/design';

const LARGE_LIST: TransferItem[] = Array.from({ length: 18 }, (_, i) => ({
  key: `field-${i + 1}`,
  title: `数据字段 ${i + 1}`,
  description: `报表导出列配置 #${i + 1}`,
}));

/** 单向移除模式与分页展示 */
export default () => {
  const [targetKeys, setTargetKeys] = useState<string[]>([
    'field-1',
    'field-2',
    'field-3',
  ]);

  return (
    <Transfer
      dataSource={LARGE_LIST}
      targetKeys={targetKeys}
      titles={['全部字段', '导出列']}
      oneWay
      showSearch
      pagination={{ pageSize: 5 }}
      onChange={setTargetKeys}
    />
  );
};
