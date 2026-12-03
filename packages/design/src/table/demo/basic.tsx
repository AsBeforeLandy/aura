import React from 'react';
import { Table, Tag, type TableColumn } from '@aura-react-comp/design';

interface MemberRow extends Record<string, unknown> {
  id: string;
  name: string;
  role: string;
  department: string;
  status: 'active' | 'pending';
}

const columns: TableColumn<MemberRow>[] = [
  { key: 'name', title: '姓名', dataIndex: 'name', width: 140 },
  { key: 'role', title: '角色', dataIndex: 'role' },
  {
    key: 'department',
    title: '部门',
    dataIndex: 'department',
    ellipsis: true,
  },
  {
    key: 'status',
    title: '状态',
    dataIndex: 'status',
    align: 'center',
    render: (val) =>
      val === 'active' ? (
        <Tag variant="success">在职</Tag>
      ) : (
        <Tag variant="warning">待入职</Tag>
      ),
  },
];

const dataSource: MemberRow[] = [
  {
    id: 'u-1',
    name: '林深',
    role: '前端架构师',
    department: '平台基础架构部',
    status: 'active',
  },
  {
    id: 'u-2',
    name: '苏明',
    role: '交互设计师',
    department: '设计体验中心',
    status: 'active',
  },
  {
    id: 'u-3',
    name: '周扬',
    role: '后端工程师',
    department: '数据服务研发组',
    status: 'pending',
  },
];

/** 基础数据表格示例。 */
export default () => (
  <Table<MemberRow>
    rowKey="id"
    bordered
    striped
    caption="团队成员列表"
    columns={columns}
    dataSource={dataSource}
  />
);
