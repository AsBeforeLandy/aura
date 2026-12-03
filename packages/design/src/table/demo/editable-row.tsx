import React, { useState } from 'react';
import {
  Button,
  Input,
  InputNumber,
  Space,
  Table,
  type TableColumn,
} from '@aura-react-comp/design';

interface QuotaRow extends Record<string, unknown> {
  key: string;
  team: string;
  quota: number;
  note: string;
}

const initialRows: QuotaRow[] = [
  { key: '1', team: '核心前端团队', quota: 120, note: '组件库与文档基础设施' },
  {
    key: '2',
    team: 'AI 平台团队',
    quota: 240,
    note: '推理评测与 Agent 工作流',
  },
  {
    key: '3',
    team: '数据可视化团队',
    quota: 160,
    note: '2D / 3D 图表渲染引擎',
  },
];

/** 行内编辑示例：进入编辑态切换输入框，支持保存与取消。 */
export default () => {
  const [rows, setRows] = useState<QuotaRow[]>(initialRows);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuotaRow | null>(null);

  const startEdit = (record: QuotaRow) => {
    setEditingKey(record.key);
    setDraft({ ...record });
  };

  const cancelEdit = () => {
    setEditingKey(null);
    setDraft(null);
  };

  const saveEdit = () => {
    if (!draft) return;
    setRows((prev) =>
      prev.map((item) => (item.key === draft.key ? draft : item)),
    );
    cancelEdit();
  };

  const columns: TableColumn<QuotaRow>[] = [
    {
      key: 'team',
      title: '团队名称',
      dataIndex: 'team',
      width: 180,
      render: (val, record) =>
        editingKey === record.key && draft ? (
          <Input
            size="sm"
            aria-label="编辑团队名称"
            value={draft.team}
            onChange={(e) => setDraft({ ...draft, team: e.target.value })}
          />
        ) : (
          String(val)
        ),
    },
    {
      key: 'quota',
      title: '月度算力配额',
      dataIndex: 'quota',
      align: 'right',
      width: 150,
      render: (val, record) =>
        editingKey === record.key && draft ? (
          <InputNumber
            size="sm"
            min={0}
            aria-label="编辑算力配额"
            value={draft.quota}
            onChange={(v) => setDraft({ ...draft, quota: v ?? 0 })}
          />
        ) : (
          `${String(val)} GPU·h`
        ),
    },
    {
      key: 'note',
      title: '用途说明',
      dataIndex: 'note',
      render: (val, record) =>
        editingKey === record.key && draft ? (
          <Input
            size="sm"
            aria-label="编辑用途说明"
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
          />
        ) : (
          String(val)
        ),
    },
    {
      key: 'action',
      title: '操作',
      width: 140,
      render: (_, record) =>
        editingKey === record.key ? (
          <Space wrap>
            <Button size="sm" variant="primary" onClick={saveEdit}>
              保存
            </Button>
            <Button size="sm" variant="text" onClick={cancelEdit}>
              取消
            </Button>
          </Space>
        ) : (
          <Button
            size="sm"
            variant="link"
            disabled={editingKey !== null}
            onClick={() => startEdit(record)}
          >
            编辑
          </Button>
        ),
    },
  ];

  return <Table<QuotaRow> bordered columns={columns} dataSource={rows} />;
};
