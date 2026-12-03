import React from 'react';
import {
  Table,
  Tag,
  type TableColumn,
  type TableColumnItem,
} from '@aura-react-comp/design';

interface ChildJob extends Record<string, unknown> {
  key: string;
  step: string;
  duration: string;
  status: 'passed' | 'running';
}

interface PipelineRow extends Record<string, unknown> {
  key: string;
  pipeline: string;
  branch: string;
  triggeredBy: string;
  jobs: ChildJob[];
}

const childColumns: TableColumn<ChildJob>[] = [
  { key: 'step', title: '流水线阶段', dataIndex: 'step' },
  { key: 'duration', title: '耗时', dataIndex: 'duration', width: 120 },
  {
    key: 'status',
    title: '状态',
    dataIndex: 'status',
    width: 120,
    render: (v) => (
      <Tag variant={v === 'passed' ? 'success' : 'info'}>
        {v === 'passed' ? '通过' : '执行中'}
      </Tag>
    ),
  },
];

const parentColumns: TableColumnItem<PipelineRow>[] = [
  { key: 'pipeline', title: '发布流水线', dataIndex: 'pipeline' },
  Table.EXPAND_COLUMN,
  { key: 'branch', title: '分支', dataIndex: 'branch', width: 140 },
  { key: 'triggeredBy', title: '触发人', dataIndex: 'triggeredBy', width: 120 },
];

const dataSource: PipelineRow[] = [
  {
    key: 'p-1',
    pipeline: 'Core Design Release #412',
    branch: 'master',
    triggeredBy: '林深',
    jobs: [
      {
        key: 'j-1',
        step: 'Lint & Typecheck',
        duration: '18s',
        status: 'passed',
      },
      {
        key: 'j-2',
        step: 'Unit & Coverage',
        duration: '34s',
        status: 'passed',
      },
      {
        key: 'j-3',
        step: 'Build & Size Check',
        duration: '26s',
        status: 'passed',
      },
    ],
  },
  {
    key: 'p-2',
    pipeline: 'Charts WebGL Preview #413',
    branch: 'feat/aurora-lod',
    triggeredBy: '陈曦',
    jobs: [
      { key: 'j-4', step: 'Shader Lint', duration: '12s', status: 'passed' },
      {
        key: 'j-5',
        step: 'Browser Smoke E2E',
        duration: '41s',
        status: 'running',
      },
    ],
  },
];

/** 嵌套子表格，并通过 Table.EXPAND_COLUMN 自由调整展开图标列位置。 */
export default () => (
  <Table<PipelineRow>
    bordered
    columns={parentColumns}
    dataSource={dataSource}
    expandable={{
      defaultExpandedRowKeys: ['p-1'],
      columnTitle: '展开',
      expandedRowRender: (record) => (
        <Table<ChildJob>
          size="sm"
          columns={childColumns}
          dataSource={record.jobs}
          pagination={false}
        />
      ),
    }}
  />
);
