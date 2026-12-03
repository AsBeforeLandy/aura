import React from 'react';
import { Space, Table, Tag } from '@aura-react-comp/design';

interface ReleaseRow extends Record<string, unknown> {
  key: string;
  pkg: string;
  version: string;
  gzip: string;
  coverage: string;
  tags: string[];
}

const dataSource: ReleaseRow[] = [
  {
    key: '1',
    pkg: '@aura-react-comp/design',
    version: '0.5.0',
    gzip: '96 kB',
    coverage: '88.4%',
    tags: ['基础组件', '双轴主题'],
  },
  {
    key: '2',
    pkg: '@aura-react-comp/x',
    version: '0.6.0',
    gzip: '24 kB',
    coverage: '91.2%',
    tags: ['Agentic UI', 'SSE'],
  },
  {
    key: '3',
    pkg: '@aura-react-comp/charts',
    version: '0.4.1',
    gzip: '32 kB',
    coverage: '86.9%',
    tags: ['2D 引擎', '手势缩放'],
  },
];

/** 使用 JSX 声明式 <Table.Column> 与 <Table.ColumnGroup> 编排表格列结构。 */
export default () => (
  <Table<ReleaseRow> bordered dataSource={dataSource}>
    <Table.Column<ReleaseRow> title="包名" dataIndex="pkg" key="pkg" />
    <Table.ColumnGroup<ReleaseRow> title="发布指标" key="metrics">
      <Table.Column<ReleaseRow>
        title="版本"
        dataIndex="version"
        key="version"
        align="center"
      />
      <Table.Column<ReleaseRow>
        title="Gzip 体积"
        dataIndex="gzip"
        key="gzip"
        align="right"
      />
      <Table.Column<ReleaseRow>
        title="覆盖率"
        dataIndex="coverage"
        key="coverage"
        align="right"
      />
    </Table.ColumnGroup>
    <Table.Column<ReleaseRow>
      title="特性标签"
      dataIndex="tags"
      key="tags"
      render={(tags) => (
        <Space wrap>
          {(tags as string[]).map((tag) => (
            <Tag key={tag} variant="primary">
              {tag}
            </Tag>
          ))}
        </Space>
      )}
    />
  </Table>
);
