import React, { useState } from 'react';
import { Space, Table, type TableColumn } from '@aura-react-comp/design';

interface TaskRow extends Record<string, unknown> {
  key: string;
  title: string;
  owner: string;
  score: number;
  locked?: boolean;
}

const columns: TableColumn<TaskRow>[] = [
  { key: 'title', title: '任务名称', dataIndex: 'title' },
  { key: 'owner', title: '负责人', dataIndex: 'owner', sorter: true },
  {
    key: 'score',
    title: '优先级分值',
    dataIndex: 'score',
    align: 'right',
    sorter: (a, b) => a.score - b.score,
  },
];

const dataSource: TaskRow[] = [
  { key: '1', title: '主题系统重构', owner: '林深', score: 95 },
  { key: '2', title: '表格组件开发', owner: '陈曦', score: 88 },
  { key: '3', title: '日期选择器开发', owner: '苏明', score: 92, locked: true },
  { key: '4', title: '无障碍回归验证', owner: '周扬', score: 80 },
  { key: '5', title: '构建产物体积优化', owner: '赵青', score: 76 },
];

/** 行选择、排序与前端自动分页组合示例。 */
export default () => {
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>(['1']);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <span>
        已选择 {selectedKeys.length} 项：
        {selectedKeys.length > 0 ? selectedKeys.join(', ') : '无'}
      </span>
      <Table<TaskRow>
        columns={columns}
        dataSource={dataSource}
        rowSelection={{
          selectedRowKeys: selectedKeys,
          onChange: (keys) => setSelectedKeys(keys),
          getCheckboxProps: (record) => ({ disabled: Boolean(record.locked) }),
        }}
        pagination={{
          pageSize: 3,
          showTotal: (total) => `共 ${total} 条任务`,
        }}
      />
    </Space>
  );
};
