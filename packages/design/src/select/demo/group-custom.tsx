import React, { useState } from 'react';
import {
  Button,
  Input,
  Select,
  Space,
  Tag,
  type SelectOptionItem,
} from '@aura-react-comp/design';

const initialGroups: SelectOptionItem[] = [
  {
    label: '核心团队',
    options: [
      { label: '架构组', value: 'arch' },
      { label: '组件库组', value: 'design' },
    ],
  },
  {
    label: '业务研发',
    options: [
      { label: '增长中台', value: 'growth' },
      { label: '数据平台', value: 'data' },
      { label: '已归档团队', value: 'legacy', disabled: true },
    ],
  },
];

const Demo: React.FC = () => {
  const [options, setOptions] = useState<SelectOptionItem[]>(initialGroups);
  const [selected, setSelected] = useState<string[]>(['arch', 'design']);
  const [newName, setNewName] = useState('');

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setOptions((prev) => [
      ...prev,
      { label: trimmed, value: `custom-${Date.now()}` },
    ]);
    setNewName('');
  };

  return (
    <Space direction="vertical" style={{ width: '100%', maxWidth: 420 }}>
      <Select
        mode="multiple"
        searchable
        allowClear
        options={options}
        value={selected}
        onChange={(v) => setSelected(v as string[])}
        placeholder="支持分组选项与自定义渲染"
        optionRender={(opt) => (
          <Space size="sm" align="center" wrap>
            <span>{opt.label}</span>
            <span
              style={{
                fontSize: 'var(--aura-font-size-xs)',
                color: 'var(--aura-text-tertiary)',
              }}
            >
              ({String(opt.value)})
            </span>
          </Space>
        )}
        tagRender={({ label, closable, onClose }) => (
          <Tag
            color="primary"
            closable={closable}
            onClose={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            {label}
          </Tag>
        )}
        dropdownRender={(menu) => (
          <div>
            {menu}
            <div
              style={{
                borderTop: '1px solid var(--aura-border)',
                padding: 'var(--aura-spacing-2)',
              }}
            >
              <Space size="sm" align="center" wrap>
                <Input
                  size="sm"
                  placeholder="快速新建选项"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  style={{ width: 180 }}
                />
                <Button size="sm" onClick={handleAdd}>
                  添加
                </Button>
              </Space>
            </div>
          </div>
        )}
      />
    </Space>
  );
};

export default Demo;
