import React from 'react';
import { Descriptions, Button, Tag } from '@aura-react-comp/design';
import type { DescriptionsItemType } from '@aura-react-comp/design';

const items: DescriptionsItemType[] = [
  { key: 'user', label: '姓名', children: '林语' },
  { key: 'phone', label: '联系电话', children: '138-0000-2026' },
  { key: 'city', label: '所在城市', children: '杭州' },
  {
    key: 'status',
    label: '当前状态',
    children: <Tag variant="success">在线</Tag>,
  },
  {
    key: 'address',
    label: '办公地址',
    span: 2,
    children: '浙江省杭州市西湖区云栖研发中心 B 座 12 层',
  },
];

/** 数据驱动模式的基础描述列表。 */
export default () => (
  <Descriptions
    title="成员信息"
    extra={<Button size="sm">编辑资料</Button>}
    column={{ xs: 1, sm: 2, md: 3 }}
    items={items}
  />
);
