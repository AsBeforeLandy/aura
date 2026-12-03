import React, { useState } from 'react';
import {
  Segmented,
  Space,
  Switch,
  Table,
  Tag,
  type TableColumn,
  type TablePaginationPosition,
  type TableSize,
} from '@aura-react-comp/design';

interface ServiceRow extends Record<string, unknown> {
  key: string;
  name: string;
  region: string;
  latency: number;
  status: 'healthy' | 'degraded';
  desc: string;
}

const columns: TableColumn<ServiceRow>[] = [
  { key: 'name', title: '服务名称', dataIndex: 'name', width: 150 },
  { key: 'region', title: '区域', dataIndex: 'region', width: 110 },
  {
    key: 'latency',
    title: '平均延迟',
    dataIndex: 'latency',
    align: 'right',
    width: 110,
    render: (v) => `${String(v)} ms`,
  },
  {
    key: 'status',
    title: '状态',
    dataIndex: 'status',
    width: 100,
    render: (v) => (
      <Tag variant={v === 'healthy' ? 'success' : 'warning'}>
        {v === 'healthy' ? '健康' : '降级'}
      </Tag>
    ),
  },
  {
    key: 'desc',
    title: '备注（超长省略）',
    dataIndex: 'desc',
    ellipsis: { showTitle: true },
  },
];

const sampleData: ServiceRow[] = [
  {
    key: '1',
    name: 'gateway-edge',
    region: '华东一区',
    latency: 18,
    status: 'healthy',
    desc: '核心边缘网关节点，承接全站 HTTPS 终结与动态路由转发任务',
  },
  {
    key: '2',
    name: 'auth-center',
    region: '华北二区',
    latency: 24,
    status: 'healthy',
    desc: '统一身份认证与令牌签发服务，支持 OIDC 与多租户鉴权',
  },
  {
    key: '3',
    name: 'search-index',
    region: '华南一区',
    latency: 76,
    status: 'degraded',
    desc: '全文检索与向量混合召回引擎，当前正在进行分片平衡迁移',
  },
  {
    key: '4',
    name: 'billing-core',
    region: '华东一区',
    latency: 31,
    status: 'healthy',
    desc: '实时计量计费与账单流水入库核心集群',
  },
];

/** 动态切换密度、边框、斑马纹、表头、加载遮罩、空态与分页位置。 */
export default () => {
  const [size, setSize] = useState<TableSize>('md');
  const [bordered, setBordered] = useState(true);
  const [striped, setStriped] = useState(false);
  const [showHeader, setShowHeader] = useState(true);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [pagePos, setPagePos] = useState<'bottomRight' | 'topRight' | 'none'>(
    'bottomRight',
  );

  const pagination =
    pagePos === 'none'
      ? false
      : {
          pageSize: 3,
          position: [pagePos] as TablePaginationPosition[],
        };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space align="center" wrap>
        <span>密度：</span>
        <Segmented
          aria-label="表格密度"
          value={size}
          onChange={(v) => setSize(v as TableSize)}
          options={[
            { label: '紧凑', value: 'sm' },
            { label: '默认', value: 'md' },
            { label: '宽松', value: 'lg' },
          ]}
        />
        <span>分页：</span>
        <Segmented
          aria-label="分页位置"
          value={pagePos}
          onChange={(v) => setPagePos(v as 'bottomRight' | 'topRight' | 'none')}
          options={[
            { label: '底部右侧', value: 'bottomRight' },
            { label: '顶部右侧', value: 'topRight' },
            { label: '隐藏', value: 'none' },
          ]}
        />
      </Space>

      <Space align="center" wrap>
        <Switch
          checked={bordered}
          onChange={setBordered}
          aria-label="切换边框"
        />
        <span>边框</span>
        <Switch
          checked={striped}
          onChange={setStriped}
          aria-label="切换斑马纹"
        />
        <span>斑马纹</span>
        <Switch
          checked={showHeader}
          onChange={setShowHeader}
          aria-label="切换表头"
        />
        <span>表头</span>
        <Switch
          checked={loading}
          onChange={setLoading}
          aria-label="切换加载中"
        />
        <span>加载遮罩</span>
        <Switch checked={empty} onChange={setEmpty} aria-label="切换空数据" />
        <span>空数据</span>
      </Space>

      <Table<ServiceRow>
        size={size}
        bordered={bordered}
        striped={striped}
        showHeader={showHeader}
        loading={
          loading ? { spinning: true, tip: '正在同步服务状态...' } : false
        }
        columns={columns}
        dataSource={empty ? [] : sampleData}
        pagination={pagination}
        tableLayout="fixed"
      />
    </Space>
  );
};
