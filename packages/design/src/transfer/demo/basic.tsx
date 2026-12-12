import React, { useState } from 'react';
import { Transfer, type TransferItem } from '@aura-react-comp/design';

const DATA_SOURCE: TransferItem[] = Array.from({ length: 8 }, (_, idx) => ({
  key: String(idx + 1),
  title: `权限项 ${idx + 1}`,
  description: `系统模块权限描述 #${idx + 1}`,
  disabled: idx === 2,
}));

/** 基础双栏穿梭 */
export default () => {
  const [targetKeys, setTargetKeys] = useState<string[]>(['1', '4']);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  return (
    <Transfer
      dataSource={DATA_SOURCE}
      titles={['待选权限', '已授权限']}
      targetKeys={targetKeys}
      selectedKeys={selectedKeys}
      onChange={(nextKeys) => setTargetKeys(nextKeys)}
      onSelectChange={(source, target) =>
        setSelectedKeys([...source, ...target])
      }
    />
  );
};
