import React, { useState } from 'react';
import {
  Button,
  Space,
  Table,
  type TableColumn,
  type TableFilterValue,
  type TableSortOrder,
} from '@aura-react-comp/design';

interface MemberRow extends Record<string, unknown> {
  key: string;
  name: string;
  age: number;
  city: string;
}

const dataSource: MemberRow[] = [
  { key: '1', name: '林深', age: 29, city: '上海' },
  { key: '2', name: '陈曦', age: 34, city: '北京' },
  { key: '3', name: '苏明', age: 26, city: '杭州' },
  { key: '4', name: '周扬', age: 31, city: '上海' },
];

/** 受控 filteredValue 与 sortOrder：由外部按钮统一控制或一键重置筛选与排序。 */
export default () => {
  const [filteredCity, setFilteredCity] = useState<TableFilterValue[] | null>(
    null,
  );
  const [ageSort, setAgeSort] = useState<TableSortOrder>(null);

  const columns: TableColumn<MemberRow>[] = [
    { key: 'name', title: '姓名', dataIndex: 'name' },
    {
      key: 'age',
      title: '年龄',
      dataIndex: 'age',
      align: 'right',
      sorter: (a, b) => a.age - b.age,
      sortOrder: ageSort,
    },
    {
      key: 'city',
      title: '城市',
      dataIndex: 'city',
      filters: [
        { text: '上海', value: '上海' },
        { text: '北京', value: '北京' },
        { text: '杭州', value: '杭州' },
      ],
      filteredValue: filteredCity,
      onFilter: (value, record) => record.city === value,
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space wrap>
        <Button
          size="sm"
          variant="default"
          onClick={() => setAgeSort('descend')}
        >
          按年龄降序
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() => setFilteredCity(['上海'])}
        >
          仅看上海
        </Button>
        <Button
          size="sm"
          variant="default"
          onClick={() => {
            setFilteredCity(null);
            setAgeSort(null);
          }}
        >
          清空筛选与排序
        </Button>
      </Space>

      <Table<MemberRow>
        columns={columns}
        dataSource={dataSource}
        onChange={(_pagination, filters, sorter) => {
          setFilteredCity(filters.city ?? null);
          const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
          setAgeSort(singleSorter?.order ?? null);
        }}
      />
    </Space>
  );
};
