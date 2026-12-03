import React, { useMemo } from 'react';
import { Space, Table, Tag, type TableColumn } from '@aura-react-comp/design';

interface LogRow extends Record<string, unknown> {
  key: string;
  index: number;
  service: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  latency: number;
}

const columns: TableColumn<LogRow>[] = [
  { key: 'index', title: '#', dataIndex: 'index', width: 72, align: 'right' },
  { key: 'service', title: '服务节点', dataIndex: 'service', width: 150 },
  {
    key: 'level',
    title: '级别',
    dataIndex: 'level',
    width: 96,
    render: (v) => (
      <Tag
        variant={v === 'ERROR' ? 'error' : v === 'WARN' ? 'warning' : 'success'}
      >
        {String(v)}
      </Tag>
    ),
  },
  {
    key: 'message',
    title: '日志详情',
    dataIndex: 'message',
    ellipsis: true,
  },
  {
    key: 'latency',
    title: '耗时 (ms)',
    dataIndex: 'latency',
    width: 110,
    align: 'right',
    sorter: (a, b) => a.latency - b.latency,
  },
];

/** 开启 virtual + 数值型 scroll.y，仅渲染可见窗口行，轻松承载千行大数据。 */
export default () => {
  const dataSource = useMemo<LogRow[]>(
    () =>
      Array.from({ length: 1000 }, (_, i) => ({
        key: `log-${i + 1}`,
        index: i + 1,
        service: ['edge-router', 'query-worker', 'cache-proxy', 'auth-guard'][
          i % 4
        ],
        level: i % 17 === 0 ? 'ERROR' : i % 7 === 0 ? 'WARN' : 'INFO',
        message: `Trace #${10000 + i} 完成请求处理并回写遥测指标`,
        latency: 8 + ((i * 29) % 180),
      })),
    [],
  );

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <span>
        共 {dataSource.length.toLocaleString()} 条日志（虚拟滚动仅挂载可视区
        DOM）
      </span>
      <Table<LogRow>
        virtual
        size="sm"
        bordered
        tableLayout="fixed"
        columns={columns}
        dataSource={dataSource}
        scroll={{ y: 320 }}
      />
    </Space>
  );
};
