import React, { useState } from 'react';
import { Select, Space } from '@aura-react-comp/design';

const options = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '橘子', value: 'orange' },
];

const Demo: React.FC = () => {
  const [controlled, setControlled] = useState('banana');
  return (
    <Space direction="vertical" size="sm" style={{ maxWidth: 400 }}>
      <Select
        options={options}
        value={controlled}
        onChange={(v) => setControlled(v as string)}
        placeholder="受控模式"
      />
      <span
        style={{
          fontSize: 'var(--aura-font-size-xs)',
          color: 'var(--aura-text-tertiary)',
        }}
      >
        当前值：{controlled}
      </span>
      <Select
        options={options}
        defaultValue="apple"
        placeholder="非受控模式（defaultValue）"
      />
    </Space>
  );
};

export default Demo;
