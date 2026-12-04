import React, { useMemo, useState } from 'react';
import { Select, Space } from '@aura-react-comp/design';

const tagOptions = [
  { label: 'React', value: 'React' },
  { label: 'TypeScript', value: 'TypeScript' },
  { label: 'Design Token', value: 'Design Token' },
  { label: 'Accessibility', value: 'Accessibility' },
];

const Demo: React.FC = () => {
  const [tags, setTags] = useState<string[]>(['React', 'TypeScript']);
  const [virtualVal, setVirtualVal] = useState<string>('item-0');

  const largeOptions = useMemo(
    () =>
      Array.from({ length: 1000 }, (_, i) => ({
        label: `虚拟滚动节点 #${i + 1}`,
        value: `item-${i}`,
      })),
    [],
  );

  return (
    <Space direction="vertical" style={{ width: '100%', maxWidth: 420 }}>
      <Select
        mode="tags"
        allowClear
        options={tagOptions}
        value={tags}
        onChange={(v) => setTags(v as string[])}
        placeholder="输入任意关键词回车创建标签"
      />
      <Space wrap>
        <Select
          status="error"
          options={tagOptions}
          placeholder="错误校验状态"
          style={{ width: 196 }}
        />
        <Select
          status="warning"
          options={tagOptions}
          placeholder="警告校验状态"
          style={{ width: 196 }}
        />
      </Space>
      <Select
        virtual
        searchable
        allowClear
        options={largeOptions}
        value={virtualVal}
        onChange={(v) => setVirtualVal(v as string)}
        placeholder="1000 条数据虚拟滚动"
      />
    </Space>
  );
};

export default Demo;
