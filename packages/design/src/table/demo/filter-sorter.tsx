import React, { useState } from 'react';
import { Space, Table, Tag, type TableColumn } from '@aura-react-comp/design';

interface EngineerRow extends Record<string, unknown> {
  key: string;
  profile: { name: string; city: string };
  role: 'frontend' | 'backend' | 'design' | 'ai';
  experience: number;
  score: number;
}

const ROLE_LABELS: Record<EngineerRow['role'], string> = {
  frontend: '前端',
  backend: '后端',
  design: '设计',
  ai: '算法',
};

const dataSource: EngineerRow[] = [
  {
    key: '1',
    profile: { name: '林深', city: '上海' },
    role: 'frontend',
    experience: 6,
    score: 96,
  },
  {
    key: '2',
    profile: { name: '陈曦', city: '北京' },
    role: 'backend',
    experience: 6,
    score: 88,
  },
  {
    key: '3',
    profile: { name: '苏明', city: '杭州' },
    role: 'design',
    experience: 4,
    score: 94,
  },
  {
    key: '4',
    profile: { name: '周扬', city: '上海' },
    role: 'frontend',
    experience: 3,
    score: 85,
  },
  {
    key: '5',
    profile: { name: '赵青', city: '北京' },
    role: 'ai',
    experience: 8,
    score: 92,
  },
];

/** 树形筛选（filterMode="tree"）、搜索过滤（filterSearch）、嵌套 dataIndex 与多列排序。 */
export default () => {
  const [lastAction, setLastAction] = useState('尚未触发');

  const columns: TableColumn<EngineerRow>[] = [
    {
      key: 'name',
      title: '姓名',
      dataIndex: ['profile', 'name'],
      width: 110,
    },
    {
      key: 'city',
      title: '城市（可搜索）',
      dataIndex: ['profile', 'city'],
      filterSearch: true,
      filters: [
        { text: '上海', value: '上海' },
        { text: '北京', value: '北京' },
        { text: '杭州', value: '杭州' },
      ],
      onFilter: (value, record) => record.profile.city === value,
    },
    {
      key: 'role',
      title: '岗位（树形筛选）',
      dataIndex: 'role',
      filterMode: 'tree',
      filterSearch: true,
      filters: [
        {
          text: '研发序列',
          value: 'eng-group',
          children: [
            { text: '前端', value: 'frontend' },
            { text: '后端', value: 'backend' },
            { text: '算法', value: 'ai' },
          ],
        },
        { text: '设计序列', value: 'design' },
      ],
      onFilter: (value, record) => record.role === value,
      render: (val) => (
        <Tag variant="primary">{ROLE_LABELS[val as EngineerRow['role']]}</Tag>
      ),
    },
    {
      key: 'experience',
      title: '年限（主排序）',
      dataIndex: 'experience',
      align: 'right',
      sorter: {
        compare: (a, b) => a.experience - b.experience,
        multiple: 2,
      },
      render: (val) => `${String(val)} 年`,
    },
    {
      key: 'score',
      title: '绩效分（次排序）',
      dataIndex: 'score',
      align: 'right',
      sorter: {
        compare: (a, b) => a.score - b.score,
        multiple: 1,
      },
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <span>最近变更事件：{lastAction}</span>
      <Table<EngineerRow>
        columns={columns}
        dataSource={dataSource}
        onChange={(_pagination, filters, _sorter, extra) => {
          const activeFilterCount = Object.values(filters).filter(
            (v) => v && v.length > 0,
          ).length;
          setLastAction(
            `action=${extra.action}，当前匹配 ${extra.currentDataSource.length} 条，激活筛选列 ${activeFilterCount} 个`,
          );
        }}
      />
    </Space>
  );
};
