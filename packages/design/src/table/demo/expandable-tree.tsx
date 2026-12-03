import React, { useState } from 'react';
import {
  Segmented,
  Space,
  Switch,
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
        summary: '维护 Aura 组件库与可视化内核。',
        children: [
          {
            key: 'eng-fe-viz',
            name: '可视化内核小组',
            head: '周扬',
            members: 6,
            summary: '负责 2D SVG/Canvas 与 3D WebGL 图表引擎。',
          },
          {
            key: 'eng-fe-ui',
            name: '基础组件小组',
            head: '许诺',
            members: 12,
            summary: '负责设计令牌、无障碍规范与基础控件研发。',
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

/** 树形数据父子联动勾选（checkStrictly）、额外展开行与单选模式切换。 */
export default () => {
  const [mode, setMode] = useState<'tree' | 'expand'>('tree');
  const [checkStrictly, setCheckStrictly] = useState(false);
  const [treeSelectedKeys, setTreeSelectedKeys] = useState<React.Key[]>([
    'eng-fe-viz',
  ]);
  const [radioKey, setRadioKey] = useState<React.Key[]>(['eng']);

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
        {mode === 'tree' ? (
          <>
            <Switch
              checked={!checkStrictly}
              onChange={(checked) => setCheckStrictly(!checked)}
              aria-label="父子联动勾选"
            />
            <span>父子联动勾选（checkStrictly={String(checkStrictly)}）</span>
            <span>已选：{treeSelectedKeys.join(', ') || '无'}</span>
          </>
        ) : (
          <span>
            当前单选 key：
            {radioKey[0] !== undefined ? String(radioKey[0]) : '无'}
          </span>
        )}
      </Space>

      {mode === 'tree' ? (
        <Table<OrgNode>
          columns={columns}
          dataSource={treeData}
          expandable={{ defaultExpandedRowKeys: ['eng', 'eng-fe'] }}
          rowSelection={{
            checkStrictly,
            selectedRowKeys: treeSelectedKeys,
            onChange: (keys) => setTreeSelectedKeys(keys),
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
            selectedRowKeys: radioKey,
            onChange: (keys) => setRadioKey(keys),
          }}
        />
      )}
    </Space>
  );
};
