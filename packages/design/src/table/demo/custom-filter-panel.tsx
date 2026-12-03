import React from 'react';
import {
  Button,
  Input,
  Space,
  Table,
  type TableColumn,
} from '@aura-react-comp/design';
import { Search } from '@aura-react-comp/icons';

interface DocRow extends Record<string, unknown> {
  key: string;
  title: string;
  author: string;
  category: string;
}

const dataSource: DocRow[] = [
  { key: '1', title: '双轴设计令牌架构', author: '林深', category: '设计体系' },
  {
    key: '2',
    title: '数据表格虚拟滚动实践',
    author: '陈曦',
    category: '性能优化',
  },
  { key: '3', title: '无障碍键盘焦点规范', author: '苏明', category: '无障碍' },
  {
    key: '4',
    title: '流式对话状态机设计',
    author: '赵青',
    category: 'AI 工程',
  },
];

/** 通过 filterDropdown 与 filterIcon 实现自定义关键词搜索浮层。 */
export default () => {
  const columns: TableColumn<DocRow>[] = [
    {
      key: 'title',
      title: '文档标题',
      dataIndex: 'title',
      filterIcon: (filtered) => (
        <Search
          size={13}
          style={{
            color: filtered
              ? 'var(--aura-primary-600)'
              : 'var(--aura-text-tertiary)',
          }}
        />
      ),
      filterDropdown: ({
        setSelectedKeys,
        selectedKeys,
        confirm,
        clearFilters,
      }) => (
        <div style={{ padding: 10, width: 220 }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input
              size="sm"
              placeholder="输入标题关键词..."
              aria-label="搜索文档标题"
              value={String(selectedKeys[0] ?? '')}
              onChange={(e) =>
                setSelectedKeys(e.target.value ? [e.target.value] : [])
              }
              onPressEnter={() => confirm()}
            />
            <Space wrap>
              <Button size="sm" variant="primary" onClick={() => confirm()}>
                搜索
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() => {
                  clearFilters();
                  confirm();
                }}
              >
                重置
              </Button>
            </Space>
          </Space>
        </div>
      ),
      onFilter: (value, record) =>
        record.title.toLowerCase().includes(String(value).toLowerCase()),
    },
    { key: 'author', title: '作者', dataIndex: 'author', width: 120 },
    { key: 'category', title: '分类', dataIndex: 'category', width: 140 },
  ];

  return <Table<DocRow> columns={columns} dataSource={dataSource} />;
};
