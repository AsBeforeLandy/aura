import React, { useState } from 'react';
import {
  Segmented,
  Space,
  Table,
  Tag,
  type TableColumn,
} from '@aura-react-comp/design';

interface OrgNode extends Record<string, unknown> {
  key: string;
  name: string;
  head: string;
  members: number;
  summary: string;
  children?: OrgNode[];
}

const treeData: OrgNode[] = [
  {
    key: 'eng',
    name: '研发中心',
    head: '林深',
    members: 42,
    summary: '负责核心基础架构、前端组件库与 AI 平台研发。',
    children: [
      {
        key: 'eng-fe',
        name: '前端架构组',
        head: '陈曦',
        members: 18,
        summary: '维护 Aura React / Vue 组件库与可视化内核。',
        children: [
          {
            key: 'eng-fe-viz',
            name: '可视化内核小组',
            head: '周扬',
            members: 6,
            summary: '负责 2D SVG/Canvas 与 3D WebGL 图表引擎。',
          },
        ],
      },
      {
        key: 'eng-ai',
        name: 'AI 平台组',
        head: '赵青',
        members: 24,
        summary: '负责 Agent Runtime、MCP 工具链与评测系统。',
      },
    ],
  },
  {
    key: 'design',
    name: '设计体验中心',
    head: '苏明',
    members: 15,
    summary: '负责双轴设计令牌体系与交互规范制定。',
  },
];

const columns: TableColumn<OrgNode>[] = [
  { key: 'name', title: '部门 / 小组', dataIndex: 'name' },
  { key: 'head', title: '负责人', dataIndex: 'head', width: 120 },
  {
    key: 'members',
    title: '规模',
    dataIndex: 'members',
    align: 'right',
    width: 110,
    render: (val) => <Tag variant="info">{String(val)} 人</Tag>,
  },
];

/** 展开行、树形数据递归展开与单选模式切换。 */
export default () => {
  const [mode, setMode] = useState<'tree' | 'expand'>('tree');
  const [selectedKey, setSelectedKey] = useState<React.Key[]>(['eng']);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <Segmented
          aria-label="展开模式切换"
          value={mode}
          onChange={(v) => setMode(v as 'tree' | 'expand')}
          options={[
            { label: '树形数据展示', value: 'tree' },
            { label: '额外展开行（含 Radio 单选）', value: 'expand' },
          ]}
        />
        <span>
          当前单选 key：
          {selectedKey[0] !== undefined ? String(selectedKey[0]) : '无'}
        </span>
      </Space>

      {mode === 'tree' ? (
        <Table<OrgNode>
          columns={columns}
          dataSource={treeData}
          expandable={{ defaultExpandedRowKeys: ['eng'] }}
          rowSelection={{
            type: 'radio',
            selectedRowKeys: selectedKey,
            onChange: (keys) => setSelectedKey(keys),
          }}
        />
      ) : (
        <Table<OrgNode>
          columns={columns}
          dataSource={treeData}
          expandable={{
            defaultExpandedRowKeys: ['eng'],
            rowExpandable: (record) => Boolean(record.summary),
            expandedRowRender: (record) => (
              <div>
                <strong>职责简介：</strong>
                {record.summary}
              </div>
            ),
          }}
          rowSelection={{
            type: 'radio',
            selectedRowKeys: selectedKey,
            onChange: (keys) => setSelectedKey(keys),
          }}
        />
      )}
    </Space>
  );
};
