import React, { useCallback, useEffect, useState } from 'react';
import {
  Table,
  Tag,
  type TableColumn,
  type TableFilterValue,
  type TableSortOrder,
} from '@aura-react-comp/design';

interface OrderRow extends Record<string, unknown> {
  key: string;
  orderNo: string;
  customer: string;
  channel: 'web' | 'app' | 'api';
  amount: number;
}

const MOCK_DB: OrderRow[] = Array.from({ length: 18 }, (_, i) => ({
  key: `ord-${i + 1}`,
  orderNo: `AU-2026-${String(1001 + i)}`,
  customer: ['星云科技', '极光实验室', '青禾数据', '矩阵互动'][i % 4],
  channel: (['web', 'app', 'api'] as const)[i % 3],
  amount: 1200 + ((i * 731) % 8500),
}));

const CHANNEL_LABEL: Record<OrderRow['channel'], string> = {
  web: '网页端',
  app: '移动端',
  api: '开放 API',
};

/** 模拟远程异步分页、筛选与排序，配合对象形态 loading 提示。 */
export default () => {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(MOCK_DB.length);
  const [query, setQuery] = useState<{
    page: number;
    pageSize: number;
    channels: TableFilterValue[] | null;
    amountOrder: TableSortOrder;
  }>({
    page: 1,
    pageSize: 4,
    channels: null,
    amountOrder: null,
  });

  const fetchOrders = useCallback((params: typeof query) => {
    setLoading(true);
    const timer = window.setTimeout(() => {
      let list = [...MOCK_DB];
      if (params.channels && params.channels.length > 0) {
        list = list.filter((item) => params.channels?.includes(item.channel));
      }
      if (params.amountOrder === 'ascend') {
        list.sort((a, b) => a.amount - b.amount);
      } else if (params.amountOrder === 'descend') {
        list.sort((a, b) => b.amount - a.amount);
      }
      const start = (params.page - 1) * params.pageSize;
      setTotal(list.length);
      setRows(list.slice(start, start + params.pageSize));
      setLoading(false);
    }, 260);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => fetchOrders(query), [fetchOrders, query]);

  const columns: TableColumn<OrderRow>[] = [
    { key: 'orderNo', title: '订单编号', dataIndex: 'orderNo', width: 150 },
    { key: 'customer', title: '客户', dataIndex: 'customer' },
    {
      key: 'channel',
      title: '来源渠道',
      dataIndex: 'channel',
      filters: [
        { text: '网页端', value: 'web' },
        { text: '移动端', value: 'app' },
        { text: '开放 API', value: 'api' },
      ],
      filteredValue: query.channels,
      render: (v) => (
        <Tag variant="info">{CHANNEL_LABEL[v as OrderRow['channel']]}</Tag>
      ),
    },
    {
      key: 'amount',
      title: '订单金额',
      dataIndex: 'amount',
      align: 'right',
      sorter: true,
      sortOrder: query.amountOrder,
      render: (v) => `¥ ${Number(v).toLocaleString()}`,
    },
  ];

  return (
    <Table<OrderRow>
      columns={columns}
      dataSource={rows}
      loading={loading ? { spinning: true, tip: '远程加载订单中...' } : false}
      pagination={{
        current: query.page,
        pageSize: query.pageSize,
        total,
        showTotal: (t) => `远程共 ${t} 条`,
      }}
      onChange={(pagination, filters, sorter) => {
        const single = Array.isArray(sorter) ? sorter[0] : sorter;
        setQuery({
          page: pagination.current ?? 1,
          pageSize: pagination.pageSize ?? 4,
          channels: filters.channel ?? null,
          amountOrder: single?.order ?? null,
        });
      }}
    />
  );
};
