import React from 'react';
import { Table, type TableColumn } from '@aura-react-comp/design';

interface OrderItem extends Record<string, unknown> {
  key: string;
  category: string;
  product: string;
  quantity: number;
  amount: number;
}

const dataSource: OrderItem[] = [
  {
    key: '1',
    category: '计算资源',
    product: 'GPU 推理节点',
    quantity: 4,
    amount: 12800,
  },
  {
    key: '2',
    category: '计算资源',
    product: '弹性容器集群',
    quantity: 6,
    amount: 5400,
  },
  {
    key: '3',
    category: '存储服务',
    product: '对象存储 OSS',
    quantity: 2,
    amount: 1600,
  },
  {
    key: '4',
    category: '网络分发',
    product: '全球 CDN 加速',
    quantity: 3,
    amount: 2700,
  },
];

const columns: TableColumn<OrderItem>[] = [
  {
    key: 'category',
    title: '资源分类（行合并）',
    dataIndex: 'category',
    onCell: (_record, index) => {
      if (index === 0) return { rowSpan: 2 };
      if (index === 1) return { rowSpan: 0 };
      return {};
    },
  },
  { key: 'product', title: '服务项', dataIndex: 'product' },
  { key: 'quantity', title: '实例数', dataIndex: 'quantity', align: 'right' },
  {
    key: 'amount',
    title: '月度费用 (¥)',
    dataIndex: 'amount',
    align: 'right',
    render: (v) => `¥${Number(v).toLocaleString()}`,
  },
];

/** 表格标题栏、脚注栏、单元格行列合并与 Table.Summary 总结栏。 */
export default () => (
  <Table<OrderItem>
    bordered
    columns={columns}
    dataSource={dataSource}
    title={() => '2026 年 12 月云资源账单明细'}
    footer={() => '说明：账单按小时计费，月底汇总出账。'}
    summary={(pageData) => {
      const totalQty = pageData.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = pageData.reduce((sum, item) => sum + item.amount, 0);
      return (
        <Table.Summary fixed="bottom">
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={2}>
              本页合计
            </Table.Summary.Cell>
            <Table.Summary.Cell index={2} align="right">
              {totalQty}
            </Table.Summary.Cell>
            <Table.Summary.Cell index={3} align="right">
              ¥{totalAmount.toLocaleString()}
            </Table.Summary.Cell>
          </Table.Summary.Row>
        </Table.Summary>
      );
    }}
  />
);
