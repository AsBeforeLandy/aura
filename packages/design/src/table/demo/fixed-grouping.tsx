import React from 'react';
import { Button, Table, Tag, type TableColumn } from '@aura-react-comp/design';

interface RegionMetric extends Record<string, unknown> {
  key: string;
  region: string;
  qps: number;
  p99: number;
  cpu: string;
  memory: string;
  sla: string;
}

const columns: TableColumn<RegionMetric>[] = [
  {
    key: 'region',
    title: '集群区域',
    dataIndex: 'region',
    width: 140,
    fixed: 'left',
  },
  {
    key: 'traffic',
    title: '流量与性能指标',
    children: [
      {
        key: 'qps',
        title: '峰值 QPS',
        dataIndex: 'qps',
        width: 130,
        align: 'right',
        sorter: true,
      },
      {
        key: 'p99',
        title: 'P99 延迟 (ms)',
        dataIndex: 'p99',
        width: 140,
        align: 'right',
        sorter: true,
      },
    ],
  },
  {
    key: 'resource',
    title: '资源水位',
    children: [
      {
        key: 'cpu',
        title: 'CPU',
        dataIndex: 'cpu',
        width: 120,
        align: 'center',
      },
      {
        key: 'memory',
        title: '内存',
        dataIndex: 'memory',
        width: 120,
        align: 'center',
      },
      {
        key: 'sla',
        title: '可用性',
        dataIndex: 'sla',
        width: 130,
        align: 'center',
        render: (v) => <Tag variant="success">{String(v)}</Tag>,
      },
    ],
  },
  {
    key: 'action',
    title: '操作',
    width: 100,
    align: 'center',
    fixed: 'right',
    render: () => (
      <Button size="sm" variant="link">
        详情
      </Button>
    ),
  },
];

const dataSource: RegionMetric[] = [
  {
    key: 'sha',
    region: '华东 · 上海',
    qps: 18400,
    p99: 32,
    cpu: '64%',
    memory: '71%',
    sla: '99.99%',
  },
  {
    key: 'sjc',
    region: '美西 · 硅谷',
    qps: 15200,
    p99: 41,
    cpu: '58%',
    memory: '66%',
    sla: '99.98%',
  },
  {
    key: 'fra',
    region: '欧洲 · 法兰克福',
    qps: 12900,
    p99: 38,
    cpu: '51%',
    memory: '62%',
    sla: '99.99%',
  },
  {
    key: 'sin',
    region: '亚太 · 新加坡',
    qps: 11300,
    p99: 45,
    cpu: '47%',
    memory: '58%',
    sla: '99.97%',
  },
  {
    key: 'tok',
    region: '亚太 · 东京',
    qps: 14100,
    p99: 35,
    cpu: '55%',
    memory: '63%',
    sla: '99.99%',
  },
];

/** 多级表头分组、固定表头与左右固定列双向滚动。 */
export default () => (
  <Table<RegionMetric>
    bordered
    columns={columns}
    dataSource={dataSource}
    scroll={{ x: 960, y: 240 }}
  />
);
