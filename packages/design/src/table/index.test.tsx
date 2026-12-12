import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { LocaleProvider, enUS } from '../locale';
import { Table, type TableColumn } from './index';
import {
  buildHeaderRows,
  compareTableValues,
  computeSelectionSummary,
  computeStickyOffsets,
  filterTableData,
  flattenColumns,
  getCellValue,
  getNextSortOrder,
  paginateTableData,
  resolveRowKey,
  sortTableData,
  sortTableDataMulti,
  toggleSelectAllRows,
  toggleSingleRowSelection,
} from './utils';

interface UserRow extends Record<string, unknown> {
  key?: string;
  id?: string;
  name: string;
  age: number;
  note?: string;
  disabled?: boolean;
}

const baseColumns: TableColumn<UserRow>[] = [
  { key: 'name', title: '姓名', dataIndex: 'name', sorter: true },
  {
    key: 'age',
    title: '年龄',
    dataIndex: 'age',
    align: 'right',
    sorter: (a, b) => a.age - b.age,
  },
  {
    key: 'note',
    title: '备注',
    dataIndex: 'note',
    ellipsis: true,
    render: (val, record) => `${record.name}:${String(val ?? '-')}`,
  },
];

const sampleData: UserRow[] = [
  { key: 'u1', name: '张三', age: 30, note: '架构师' },
  { key: 'u2', name: '李四', age: 24, note: '前端开发' },
  { key: 'u3', name: '王五', age: 36, note: '后端开发', disabled: true },
];

describe('table/utils 纯函数', () => {
  it('resolveRowKey 应按函数 > 字段 > key > id > index 优先级解析', () => {
    expect(resolveRowKey({ key: 'k1', id: 'i1' }, 0, (r) => `fn-${r.id}`)).toBe(
      'fn-i1',
    );
    expect(resolveRowKey({ key: 'k1', id: 'i1' }, 0, 'id')).toBe('i1');
    expect(resolveRowKey({ key: 'k1', id: 'i1' }, 0)).toBe('k1');
    expect(resolveRowKey({ id: 'i1' }, 0)).toBe('i1');
    expect(resolveRowKey({ name: 'anon' }, 3)).toBe(3);
    // 非法返回时兜底 index
    expect(
      resolveRowKey({ name: 'x' }, 2, () => undefined as unknown as string),
    ).toBe(2);
  });

  it('getNextSortOrder 与 compareTableValues 应覆盖常规与边界值', () => {
    expect(getNextSortOrder(null)).toBe('ascend');
    expect(getNextSortOrder('ascend')).toBe('descend');
    expect(getNextSortOrder('descend')).toBeNull();

    expect(compareTableValues(null, undefined)).toBe(0);
    expect(compareTableValues(null, 1)).toBeLessThan(0);
    expect(compareTableValues(1, null)).toBeGreaterThan(0);
    expect(compareTableValues(NaN, NaN)).toBe(0);
    expect(compareTableValues(NaN, 1)).toBeLessThan(0);
    expect(compareTableValues(1, NaN)).toBeGreaterThan(0);
    expect(compareTableValues(10, 2)).toBeGreaterThan(0);
    expect(
      compareTableValues(new Date(2025, 0, 1), new Date(2026, 0, 1)),
    ).toBeLessThan(0);
    expect(compareTableValues(false, true)).toBeLessThan(0);
    expect(compareTableValues('item2', 'item10')).toBeLessThan(0);
  });

  it('sortTableData 与 paginateTableData 应返回新数组且安全处理边界', () => {
    const sorted = sortTableData(sampleData, baseColumns[1], 'ascend');
    expect(sorted.map((r) => r.age)).toEqual([24, 30, 36]);
    expect(sampleData[0].age).toBe(30);

    const desc = sortTableData(sampleData, baseColumns[1], 'descend');
    expect(desc.map((r) => r.age)).toEqual([36, 30, 24]);

    expect(paginateTableData(sampleData, 1, 2)).toHaveLength(2);
    expect(paginateTableData(sampleData, 99, 2)).toHaveLength(1);
    expect(paginateTableData(sampleData, 0, -5)).toHaveLength(3);
  });

  it('行选择纯函数应跳过 disabled 行并正确计算半选状态', () => {
    const metas = sampleData.map((r, i) => ({
      key: r.key ?? i,
      record: r,
      disabled: Boolean(r.disabled),
    }));

    const summaryNone = computeSelectionSummary(metas, new Set());
    expect(summaryNone).toEqual({
      allSelected: false,
      indeterminate: false,
      selectableCount: 2,
      selectedSelectableCount: 0,
    });

    const summaryPartial = computeSelectionSummary(metas, new Set(['u1']));
    expect(summaryPartial.indeterminate).toBe(true);
    expect(summaryPartial.allSelected).toBe(false);

    // 保留原本已选中的 disabled 行，仅全选/取消全选非 disabled 行
    const selectAllRes = toggleSelectAllRows(metas, ['u3'], true);
    expect(selectAllRes.keys).toEqual(['u3', 'u1', 'u2']);

    const deselectAllRes = toggleSelectAllRows(metas, selectAllRes.keys, false);
    expect(deselectAllRes.keys).toEqual(['u3']);

    // 尝试切换 disabled 行应被忽略
    const disabledToggle = toggleSingleRowSelection(metas, ['u1'], 'u3', true);
    expect(disabledToggle.keys).toEqual(['u1']);
  });
});

describe('Table 组件', () => {
  // ── 正常 ──────────────────────────────────────────
  it('应正确渲染语义表格结构、caption、自定义 render 与 className/style', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <Table<UserRow>
        ref={ref}
        caption="用户列表"
        bordered
        striped
        sticky
        className="custom-table"
        style={{ marginTop: 8 }}
        columns={baseColumns}
        dataSource={sampleData}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(getByText('用户列表').tagName).toBe('CAPTION');
    expect(getByText('张三:架构师')).toBeDefined();
    expect(container.querySelector('.aura-table-bordered')).not.toBeNull();
    expect(container.querySelector('.aura-table-striped')).not.toBeNull();
    expect(container.querySelector('.aura-table-thead-sticky')).not.toBeNull();
    expect(container.querySelector('.custom-table')).not.toBeNull();
    expect(container.querySelectorAll('th[scope="col"]').length).toBe(3);
  });

  it('应支持点击可排序列在 ascend -> descend -> none 间循环并更新 aria-sort', () => {
    const { getByRole, container } = render(
      <Table<UserRow> columns={baseColumns} dataSource={sampleData} />,
    );

    const ageSortBtn = getByRole('button', { name: /年龄/ });
    const ageTh = ageSortBtn.closest('th') as HTMLTableCellElement;
    expect(ageTh.getAttribute('aria-sort')).toBe('none');

    const getRenderedNames = () =>
      Array.from(container.querySelectorAll('tbody tr')).map(
        (tr) => tr.querySelector('td')?.textContent,
      );

    // 升序：李四(24), 张三(30), 王五(36)
    fireEvent.click(ageSortBtn);
    expect(ageTh.getAttribute('aria-sort')).toBe('ascending');
    expect(getRenderedNames()).toEqual(['李四', '张三', '王五']);

    // 降序：王五(36), 张三(30), 李四(24)
    fireEvent.click(ageSortBtn);
    expect(ageTh.getAttribute('aria-sort')).toBe('descending');
    expect(getRenderedNames()).toEqual(['王五', '张三', '李四']);

    // 取消排序：恢复原顺序
    fireEvent.click(ageSortBtn);
    expect(ageTh.getAttribute('aria-sort')).toBe('none');
    expect(getRenderedNames()).toEqual(['张三', '李四', '王五']);

    // 切换另一列排序（内置 sorter: true）
    const nameSortBtn = getByRole('button', { name: /姓名/ });
    fireEvent.click(nameSortBtn);
    expect(nameSortBtn.closest('th')?.getAttribute('aria-sort')).toBe(
      'ascending',
    );
  });

  it('应支持非受控与受控行选择、全选、半选 indeterminate 并跳过 disabled 行', () => {
    const handleChange = vi.fn();
    const { getByRole, container } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={sampleData}
        rowSelection={{
          defaultSelectedRowKeys: ['u1'],
          onChange: handleChange,
          getCheckboxProps: (r) => ({ disabled: Boolean(r.disabled) }),
        }}
      />,
    );

    const selectAll = getByRole('checkbox', {
      name: '全选所有行',
    }) as HTMLInputElement;
    const row1 = getByRole('checkbox', {
      name: '选择第 1 行',
    }) as HTMLInputElement;
    const row2 = getByRole('checkbox', {
      name: '选择第 2 行',
    }) as HTMLInputElement;
    const row3 = getByRole('checkbox', {
      name: '选择第 3 行',
    }) as HTMLInputElement;

    expect(row1.checked).toBe(true);
    expect(row2.checked).toBe(false);
    expect(row3.disabled).toBe(true);
    // 默认仅选中 1/2 可选行，表头呈半选态
    expect(
      container.querySelector('.aura-checkbox-indeterminate'),
    ).not.toBeNull();

    // 点击全选：应选中所有非 disabled 行（u1, u2），跳过 u3
    fireEvent.click(selectAll);
    expect(handleChange).toHaveBeenLastCalledWith(
      ['u1', 'u2'],
      [sampleData[0], sampleData[1]],
    );
    expect(container.querySelector('.aura-checkbox-indeterminate')).toBeNull();

    // 再次点击全选：取消全部可选行
    fireEvent.click(selectAll);
    expect(handleChange).toHaveBeenLastCalledWith([], []);

    // 单行勾选第 2 行
    fireEvent.click(row2);
    expect(handleChange).toHaveBeenLastCalledWith(['u2'], [sampleData[1]]);
  });

  it('应支持内置前端自动分页切片与 pagination={false}', () => {
    const manyRows: UserRow[] = Array.from({ length: 12 }, (_, idx) => ({
      id: `row-${idx + 1}`,
      name: `成员${idx + 1}`,
      age: 20 + idx,
    }));

    const onPageChange = vi.fn();
    const { container, getByRole, rerender } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={manyRows}
        pagination={{ pageSize: 5, onChange: onPageChange }}
      />,
    );

    expect(container.querySelectorAll('tbody tr').length).toBe(5);
    fireEvent.click(getByRole('button', { name: '第 2 页' }));
    expect(onPageChange).toHaveBeenCalledWith(2, 5);
    expect(container.querySelectorAll('tbody tr').length).toBe(5);

    fireEvent.click(getByRole('button', { name: '第 3 页' }));
    expect(container.querySelectorAll('tbody tr').length).toBe(2);

    // 关闭分页后展示全部 12 行
    rerender(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={manyRows}
        pagination={false}
      />,
    );
    expect(container.querySelectorAll('tbody tr').length).toBe(12);
  });

  it('应支持 onRow、scroll、loading 遮罩及继承 ConfigProvider 尺寸', () => {
    const onRowClick = vi.fn();
    const { container, getByRole } = render(
      <ConfigProvider size="sm">
        <Table<UserRow>
          loading
          scroll={{ x: 900, y: 240 }}
          columns={baseColumns}
          dataSource={sampleData}
          onRow={(record) => ({
            className: `row-${record.key}`,
            onClick: () => onRowClick(record.key),
          })}
        />
      </ConfigProvider>,
    );

    expect(container.querySelector('.aura-table-sm')).not.toBeNull();
    expect(getByRole('status', { name: '加载中...' })).toBeDefined();
    const tableEl = container.querySelector('table') as HTMLTableElement;
    expect(tableEl.style.minWidth).toBe('900px');
    const scrollBox = container.querySelector(
      '.aura-table-container',
    ) as HTMLDivElement;
    expect(scrollBox.style.maxHeight).toBe('240px');

    const firstRow = container.querySelector('.row-u1') as HTMLTableRowElement;
    fireEvent.click(firstRow);
    expect(onRowClick).toHaveBeenCalledWith('u1');
  });

  // ── 边界 ──────────────────────────────────────────
  it('空数据源时应渲染 Empty 占位并支持 emptyText 与 enUS 国际化', () => {
    const { getByText, rerender } = render(
      <Table<UserRow> columns={baseColumns} dataSource={[]} />,
    );
    expect(getByText('暂无数据')).toBeDefined();

    rerender(
      <LocaleProvider locale={enUS}>
        <Table<UserRow> columns={baseColumns} dataSource={[]} />
      </LocaleProvider>,
    );
    expect(getByText('No Data')).toBeDefined();

    rerender(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={[]}
        emptyText="当前筛选无记录"
      />,
    );
    expect(getByText('当前筛选无记录')).toBeDefined();
  });

  it('服务端分页场景（total > dataSource.length）不应二次切片', () => {
    const { container } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={sampleData}
        pagination={{ current: 2, pageSize: 3, total: 30 }}
      />,
    );
    expect(container.querySelectorAll('tbody tr').length).toBe(3);
  });

  // ── 异常 ──────────────────────────────────────────
  it('空列或无 key/id 字段的数据源不应崩溃', () => {
    expect(() => render(<Table columns={[]} dataSource={[]} />)).not.toThrow();

    const { getByText } = render(
      <Table
        columns={[{ key: 'name', title: '名称' }]}
        dataSource={[{ name: '无主键行' }]}
      />,
    );
    expect(getByText('无主键行')).toBeDefined();
  });

  // ── Table 完整高级能力 ───────────────────────────────
  it('应支持纯函数嵌套取值、多级表头矩阵、固定列粘性偏移与多列排序', () => {
    expect(getCellValue({ user: { name: '林深' } }, ['user', 'name'])).toBe(
      '林深',
    );
    expect(getCellValue({ user: null }, ['user', 'name'])).toBeUndefined();

    const grouped: TableColumn[] = [
      { key: 'id', title: 'ID', fixed: true, width: 80 },
      {
        key: 'info',
        title: '基本信息',
        children: [
          { key: 'name', title: '姓名', width: 120 },
          { key: 'age', title: '年龄', width: 100 },
        ],
      },
      { key: 'op', title: '操作', fixed: 'right', width: 90 },
    ];
    const leaves = flattenColumns(grouped);
    expect(leaves.map((c) => c.key)).toEqual(['id', 'name', 'age', 'op']);

    const hdrRows = buildHeaderRows(grouped);
    expect(hdrRows).toHaveLength(2);
    expect(hdrRows[0][0].rowSpan).toBe(2);
    expect(hdrRows[0][1].colSpan).toBe(2);

    const offsets = computeStickyOffsets([
      { fixed: 'left', width: 80 },
      { width: 120 },
      { fixed: 'right', width: '90px' },
    ]);
    expect(offsets[0]).toMatchObject({
      fixed: 'left',
      offset: 0,
      isLastLeft: true,
    });
    expect(offsets[2]).toMatchObject({
      fixed: 'right',
      offset: 0,
      isFirstRight: true,
    });

    const multiRows = [
      { key: 'a', group: 2, score: 80 },
      { key: 'b', group: 1, score: 90 },
      { key: 'c', group: 1, score: 70 },
    ];
    const multiCols: TableColumn<(typeof multiRows)[number]>[] = [
      {
        key: 'group',
        title: '分组',
        dataIndex: 'group',
        sorter: { compare: (a, b) => a.group - b.group, multiple: 2 },
      },
      {
        key: 'score',
        title: '分数',
        dataIndex: 'score',
        sorter: { compare: (a, b) => a.score - b.score, multiple: 1 },
      },
    ];
    const sorted = sortTableDataMulti(multiRows, multiCols, [
      { columnKey: 'score', order: 'descend', multiple: 1 },
      { columnKey: 'group', order: 'ascend', multiple: 2 },
    ]);
    expect(sorted.map((r) => r.key)).toEqual(['b', 'c', 'a']);

    const filtered = filterTableData(
      multiRows,
      [
        {
          key: 'group',
          title: '分组',
          onFilter: (v, rec) => rec.group === v,
        },
      ],
      { group: [1] },
    );
    expect(filtered.map((r) => r.key)).toEqual(['b', 'c']);
  });

  it('应支持列筛选（多选/单选/重置/ESC/自定义浮层）并触发统一 onChange', () => {
    const onTableChange = vi.fn();
    const onOpenChange = vi.fn();

    interface Row extends Record<string, unknown> {
      key: string;
      profile: { name: string };
      city: string;
      role: string;
    }

    const rows: Row[] = [
      { key: '1', profile: { name: '林深' }, city: '上海', role: '前端' },
      { key: '2', profile: { name: '陈曦' }, city: '北京', role: '后端' },
      { key: '3', profile: { name: '苏明' }, city: '上海', role: '设计' },
    ];

    const cols: TableColumn<Row>[] = [
      { key: 'name', title: '姓名', dataIndex: ['profile', 'name'] },
      {
        key: 'city',
        title: '城市',
        dataIndex: 'city',
        filterMultiple: false,
        filters: [
          { text: '上海', value: '上海' },
          { text: '北京', value: '北京' },
        ],
        onFilter: (v, r) => r.city === v,
        onFilterDropdownOpenChange: onOpenChange,
      },
      {
        key: 'role',
        title: '岗位',
        dataIndex: 'role',
        filters: [
          { text: '前端', value: '前端' },
          { text: '设计', value: '设计' },
        ],
        onFilter: (v, r) => r.role === v,
      },
    ];

    const { container, getByRole, getByLabelText, queryByRole } = render(
      <Table<Row> columns={cols} dataSource={rows} onChange={onTableChange} />,
    );

    // 嵌套 dataIndex 渲染正常
    expect(container.textContent).toContain('林深');

    // 打开城市单选筛选并选中「上海」
    const cityFilterBtn = getByRole('button', { name: '城市 筛选' });
    fireEvent.click(cityFilterBtn);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(getByRole('dialog', { name: '城市 筛选' })).toBeDefined();

    fireEvent.click(getByLabelText('上海'));
    fireEvent.click(getByRole('button', { name: '确定' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(onTableChange).toHaveBeenCalledWith(
      expect.objectContaining({ current: 1 }),
      expect.objectContaining({ city: ['上海'] }),
      expect.anything(),
      expect.objectContaining({ action: 'filter' }),
    );

    // 打开岗位多选筛选并勾选「前端」，与城市叠加筛选
    fireEvent.click(getByRole('button', { name: '岗位 筛选' }));
    fireEvent.click(getByLabelText('前端'));
    fireEvent.click(getByRole('button', { name: '确定' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(container.textContent).toContain('林深');

    // 打开后按 Escape 关闭浮层
    fireEvent.click(getByRole('button', { name: '岗位 筛选' }));
    expect(queryByRole('dialog', { name: '岗位 筛选' })).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(queryByRole('dialog', { name: '岗位 筛选' })).toBeNull();

    // 重置城市筛选
    fireEvent.click(cityFilterBtn);
    fireEvent.click(getByRole('button', { name: '重置' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
  });

  it('应支持自定义 filterDropdown、多列排序、sortDirections 与受控 sortOrder', () => {
    const onTableChange = vi.fn();
    interface ScoreRow extends Record<string, unknown> {
      key: string;
      group: number;
      score: number;
    }
    const rows: ScoreRow[] = [
      { key: '1', group: 2, score: 80 },
      { key: '2', group: 1, score: 90 },
      { key: '3', group: 1, score: 70 },
    ];
    const cols: TableColumn<ScoreRow>[] = [
      {
        key: 'group',
        title: '分组',
        dataIndex: 'group',
        defaultSortOrder: 'ascend',
        sortDirections: ['ascend', 'descend'],
        sorter: { compare: (a, b) => a.group - b.group, multiple: 2 },
      },
      {
        key: 'score',
        title: '分数',
        dataIndex: 'score',
        sorter: { compare: (a, b) => a.score - b.score, multiple: 1 },
        onFilter: (v, r) => r.score >= Number(v),
        filterDropdown: ({ setSelectedKeys, confirm, clearFilters }) => (
          <div>
            <button
              type="button"
              onClick={() => {
                setSelectedKeys([80]);
                confirm();
              }}
            >
              仅看高分
            </button>
            <button type="button" onClick={() => clearFilters()}>
              清空草稿
            </button>
          </div>
        ),
      },
    ];

    const { container, getByRole } = render(
      <Table<ScoreRow>
        columns={cols}
        dataSource={rows}
        onChange={onTableChange}
      />,
    );

    // 默认已按分组升序排好：key 2/3 在前，1 在后
    const firstCells = () =>
      Array.from(container.querySelectorAll('tbody tr')).map((tr) =>
        tr.textContent?.trim(),
      );
    expect(firstCells()[2]).toContain('2');

    // 再点击分数列排序（ascend）形成多列排序：1-70, 1-90, 2-80
    fireEvent.click(getByRole('button', { name: '分数 点击升序排序' }));
    expect(firstCells()).toEqual(['170', '190', '280']);
    expect(onTableChange).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.any(Array),
      expect.objectContaining({ action: 'sort' }),
    );

    // 使用自定义 filterDropdown 过滤 >= 80
    fireEvent.click(getByRole('button', { name: '分数 筛选' }));
    fireEvent.click(getByRole('button', { name: '仅看高分' }));
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('应支持 rowSelection Radio 单选、onSelect、onSelectAll 与 hideSelectAll', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();

    const { getAllByRole, queryByRole } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={sampleData}
        rowSelection={{
          type: 'radio',
          onChange,
          onSelect,
          getCheckboxProps: (r) => ({ disabled: r.key === 'u3' }),
        }}
      />,
    );

    // 单选模式不渲染全选框
    expect(queryByRole('checkbox', { name: '全选所有行' })).toBeNull();
    const radios = getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect((radios[2] as HTMLInputElement).disabled).toBe(true);

    fireEvent.click(radios[0]);
    expect(onChange).toHaveBeenLastCalledWith(['u1'], [sampleData[0]]);
    expect(onSelect).toHaveBeenLastCalledWith(sampleData[0], true, [
      sampleData[0],
    ]);

    fireEvent.click(radios[1]);
    expect(onChange).toHaveBeenLastCalledWith(['u2'], [sampleData[1]]);
  });

  it('应支持 expandable 展开行、expandRowByClick 与树形 children 递归展开', () => {
    const onExpand = vi.fn();
    const { getByText, queryByText, getAllByRole } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={sampleData}
        expandable={{
          expandRowByClick: true,
          rowExpandable: (r) => r.key !== 'u3',
          expandedRowRender: (r) => <div>详情：{r.name}</div>,
          onExpand,
        }}
      />,
    );

    expect(queryByText('详情：张三')).toBeNull();
    // 点击第一行触发展开
    fireEvent.click(getByText('张三'));
    expect(getByText('详情：张三')).toBeDefined();
    expect(onExpand).toHaveBeenCalledWith(true, sampleData[0]);

    // 点击收起按钮关闭
    const collapseBtns = getAllByRole('button', { name: '收起行' });
    fireEvent.click(collapseBtns[0]);
    expect(queryByText('详情：张三')).toBeNull();

    // 树形数据模式（独立挂载验证 defaultExpandAllRows 与手动收起）
    interface TreeRow extends Record<string, unknown> {
      key: string;
      name: string;
      children?: TreeRow[];
    }
    const treeRows: TreeRow[] = [
      {
        key: 'root',
        name: '总部门',
        children: [{ key: 'child-1', name: '前端组' }],
      },
    ];
    const treeRender = render(
      <Table<TreeRow>
        columns={[{ key: 'name', title: '部门', dataIndex: 'name' }]}
        dataSource={treeRows}
        expandable={{ defaultExpandAllRows: true }}
      />,
    );
    expect(treeRender.getByText('总部门')).toBeDefined();
    expect(treeRender.getByText('前端组')).toBeDefined();
    fireEvent.click(treeRender.getByRole('button', { name: '收起行' }));
    expect(treeRender.queryByText('前端组')).toBeNull();
  });

  it('应支持表头分组、固定列、单元格合并、title/footer/Table.Summary、showHeader 与顶底分页', () => {
    interface BillRow extends Record<string, unknown> {
      key: string;
      cat: string;
      item: string;
      price: number;
    }
    const bills: BillRow[] = [
      { key: '1', cat: '计算', item: 'GPU', price: 100 },
      { key: '2', cat: '计算', item: 'CPU', price: 60 },
    ];
    const cols: TableColumn<BillRow>[] = [
      {
        key: 'cat',
        title: '分类',
        dataIndex: 'cat',
        fixed: 'left',
        width: 100,
        onCell: (_r, idx) =>
          idx === 0 ? { rowSpan: 2 } : idx === 1 ? { rowSpan: 0 } : {},
      },
      {
        key: 'detail',
        title: '明细分组',
        children: [
          { key: 'item', title: '项目', dataIndex: 'item' },
          {
            key: 'price',
            title: '费用',
            dataIndex: 'price',
            fixed: 'right',
            width: 100,
          },
        ],
      },
    ];

    const { container, getByText, rerender } = render(
      <Table<BillRow>
        bordered
        tableLayout="fixed"
        columns={cols}
        dataSource={bills}
        scroll={{ x: 600 }}
        rowClassName={(r) => `bill-${r.key}`}
        title={() => '月度账单'}
        footer={() => '账单备注'}
        pagination={{ pageSize: 10, position: ['topLeft', 'bottomCenter'] }}
        summary={(data) => (
          <Table.Summary fixed="bottom">
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={2}>
                总计
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} align="right">
                {data.reduce((s, x) => s + x.price, 0)}
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />,
    );

    expect(getByText('月度账单')).toBeDefined();
    expect(getByText('账单备注')).toBeDefined();
    expect(getByText('总计')).toBeDefined();
    expect(getByText('160')).toBeDefined();
    expect(container.querySelectorAll('thead tr')).toHaveLength(2);
    expect(
      container.querySelector('.aura-table-cell-fix-left-last'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-table-cell-fix-right-first'),
    ).not.toBeNull();
    expect(container.querySelector('.bill-1')).not.toBeNull();
    expect(
      container.querySelector('.aura-table-pagination-top'),
    ).not.toBeNull();
    expect(
      container.querySelector('.aura-table-pagination-bottom'),
    ).not.toBeNull();
    // 第一行合并 2 行，第二行跳过 cat 单元格故只剩 2 个 td
    const bodyRows = container.querySelectorAll('tbody tr');
    expect(bodyRows[0].querySelectorAll('td')).toHaveLength(3);
    expect(bodyRows[1].querySelectorAll('td')).toHaveLength(2);

    // showHeader={false} 隐藏 thead
    rerender(
      <Table<BillRow> columns={cols} dataSource={bills} showHeader={false} />,
    );
    expect(container.querySelector('thead')).toBeNull();
  });

  it('应支持 filterSearch 搜索、filterMode="tree" 树形筛选与 filterResetToDefaultFilteredValue', () => {
    interface ItemRow extends Record<string, unknown> {
      key: string;
      name: string;
      group: string;
    }
    const items: ItemRow[] = [
      { key: '1', name: '前端工程', group: 'fe' },
      { key: '2', name: '后端服务', group: 'be' },
      { key: '3', name: '设计系统', group: 'design' },
    ];
    const cols: TableColumn<ItemRow>[] = [
      { key: 'name', title: '名称', dataIndex: 'name' },
      {
        key: 'group',
        title: '归属',
        dataIndex: 'group',
        filterMode: 'tree',
        filterSearch: true,
        defaultFilteredValue: ['design'],
        filterResetToDefaultFilteredValue: true,
        filters: [
          {
            text: '研发中心',
            value: 'eng',
            children: [
              { text: '前端', value: 'fe' },
              { text: '后端', value: 'be' },
            ],
          },
          { text: '设计中心', value: 'design' },
        ],
        onFilter: (value, record) => record.group === value,
      },
    ];

    const { getByRole, getByLabelText, queryByText, getByText } = render(
      <Table<ItemRow> columns={cols} dataSource={items} />,
    );

    // 初始按 defaultFilteredValue 仅显示设计系统
    expect(getByText('设计系统')).toBeDefined();
    expect(queryByText('前端工程')).toBeNull();

    // 打开筛选浮层并搜索“前端”
    fireEvent.click(getByRole('button', { name: '归属 筛选' }));
    const searchInput = getByLabelText('在筛选项中搜索');
    fireEvent.change(searchInput, { target: { value: '前端' } });
    expect(queryByText('设计中心')).toBeNull();

    // 清空搜索，勾选树形父节点“研发中心”以同时选中 fe 与 be
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(getByRole('checkbox', { name: '研发中心' }));
    fireEvent.click(getByRole('button', { name: '确定' }));
    expect(getByText('前端工程')).toBeDefined();
    expect(getByText('后端服务')).toBeDefined();

    // 再次打开并点击重置：因为 filterResetToDefaultFilteredValue=true，恢复为 ['design']
    fireEvent.click(getByRole('button', { name: '归属 筛选' }));
    fireEvent.click(getByRole('button', { name: '重置' }));
    expect(getByText('设计系统')).toBeDefined();
    expect(queryByText('前端工程')).toBeNull();
  });

  it('应支持 rowSelection.selections 快捷下拉（全选/反选/清空/自定义）', () => {
    const onChange = vi.fn();
    const customSelect = vi.fn();
    const { getByRole } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={sampleData}
        rowSelection={{
          defaultSelectedRowKeys: ['u1'],
          onChange,
          getCheckboxProps: (r) => ({ disabled: r.key === 'u3' }),
          selections: [
            Table.SELECTION_ALL,
            Table.SELECTION_INVERT,
            Table.SELECTION_NONE,
            { key: 'custom', text: '自定义选择', onSelect: customSelect },
          ],
        }}
      />,
    );

    // 打开快捷下拉 → 反选当页（u1 -> u2，跳过 disabled 的 u3）
    fireEvent.click(getByRole('button', { name: '选择更多项' }));
    fireEvent.click(getByRole('menuitem', { name: '反选当页' }));
    expect(onChange).toHaveBeenLastCalledWith(['u2'], [sampleData[1]]);

    // 全选所有
    fireEvent.click(getByRole('button', { name: '选择更多项' }));
    fireEvent.click(getByRole('menuitem', { name: '全选所有' }));
    expect(onChange).toHaveBeenLastCalledWith(
      ['u2', 'u1'],
      [sampleData[1], sampleData[0]],
    );

    // 清空所有
    fireEvent.click(getByRole('button', { name: '选择更多项' }));
    fireEvent.click(getByRole('menuitem', { name: '清空所有' }));
    expect(onChange).toHaveBeenLastCalledWith([], []);

    // 自定义项
    fireEvent.click(getByRole('button', { name: '选择更多项' }));
    fireEvent.click(getByRole('menuitem', { name: '自定义选择' }));
    expect(customSelect).toHaveBeenCalledWith(['u1', 'u2']);
  });

  it('应支持树形数据 checkStrictly={false} 父子联动勾选与半选状态', () => {
    interface NodeRow extends Record<string, unknown> {
      key: string;
      name: string;
      children?: NodeRow[];
    }
    const treeRows: NodeRow[] = [
      {
        key: 'p1',
        name: '总部门',
        children: [
          { key: 'c1', name: '一组' },
          { key: 'c2', name: '二组' },
        ],
      },
    ];
    const onChange = vi.fn();
    const { getAllByRole } = render(
      <Table<NodeRow>
        columns={[{ key: 'name', title: '部门', dataIndex: 'name' }]}
        dataSource={treeRows}
        expandable={{ defaultExpandAllRows: true }}
        rowSelection={{
          checkStrictly: false,
          onChange,
        }}
      />,
    );

    // checkboxes: [0]=全选, [1]=p1, [2]=c1, [3]=c2
    const boxes = getAllByRole('checkbox') as HTMLInputElement[];
    // 勾选父节点 p1 → 自动级联选中 c1、c2
    fireEvent.click(boxes[1]);
    expect(onChange).toHaveBeenLastCalledWith(
      ['p1', 'c1', 'c2'],
      expect.any(Array),
    );

    // 取消其中一个子节点 c1 → 父节点 p1 自动取消并进入 indeterminate 半选
    fireEvent.click(boxes[2]);
    expect(onChange).toHaveBeenLastCalledWith(['c2'], expect.any(Array));
    expect(
      boxes[1]
        .closest('label')
        ?.classList.contains('aura-checkbox-indeterminate'),
    ).toBe(true);
  });

  it('应支持 SELECTION_COLUMN / EXPAND_COLUMN 自定义列序、JSX Table.Column、loading 对象与 ellipsis 对象', () => {
    const { container, getByText, unmount } = render(
      <Table<UserRow>
        dataSource={sampleData}
        loading={{ spinning: true, tip: '数据同步中' }}
        rowSelection={{}}
        expandable={{
          expandedRowRender: (r) => <span>详情-{r.name}</span>,
        }}
        columns={[
          {
            key: 'name',
            title: '姓名',
            dataIndex: 'name',
            ellipsis: { showTitle: false },
          },
          Table.SELECTION_COLUMN,
          Table.EXPAND_COLUMN,
          {
            key: 'age',
            title: '年龄',
            dataIndex: 'age',
            sorter: true,
            showSorterTooltip: false,
          },
        ]}
      />,
    );

    expect(getByText('数据同步中')).toBeDefined();
    // 表头列序应为：姓名 -> 选择列 -> 展开列 -> 年龄
    const ths = Array.from(container.querySelectorAll('thead th'));
    expect(ths).toHaveLength(4);
    expect(ths[0].textContent).toContain('姓名');
    expect(ths[1].className).toContain('aura-table-selection-cell');
    expect(ths[2].className).toContain('aura-table-expand-cell');
    expect(ths[3].textContent).toContain('年龄');
    // ellipsis={{ showTitle: false }} 时不渲染原生 title
    const firstDataTd = container.querySelector('tbody tr td');
    expect(firstDataTd?.getAttribute('title')).toBeNull();
    // showSorterTooltip={false} 时排序按钮无 title
    const sortBtn = container.querySelector('.aura-table-sort-btn');
    expect(sortBtn?.getAttribute('title')).toBeNull();

    // JSX 声明式列（Table.Column & Table.ColumnGroup）
    unmount();
    const jsxView = render(
      <Table<UserRow> dataSource={sampleData}>
        <Table.Column<UserRow> title="成员" dataIndex="name" key="name" />
        <Table.ColumnGroup<UserRow> title="详细信息" key="info">
          <Table.Column<UserRow> title="年龄" dataIndex="age" key="age" />
          <Table.Column<UserRow> title="部门" dataIndex="dept" key="dept" />
        </Table.ColumnGroup>
      </Table>,
    );
    expect(jsxView.getByText('详细信息')).toBeDefined();
    expect(jsxView.getByText('成员')).toBeDefined();
    expect(jsxView.getByText('张三')).toBeDefined();
    expect(jsxView.container.querySelectorAll('thead tr')).toHaveLength(2);
  });

  it('应支持 virtual 轻量纵向虚拟滚动、responsive 断点列与 showExpandColumn={false}', () => {
    const bigRows = Array.from({ length: 200 }, (_, i) => ({
      key: `row-${i + 1}`,
      name: `用户-${i + 1}`,
      age: 20 + (i % 40),
      dept: '研发',
    }));

    const { container } = render(
      <Table<UserRow>
        virtual
        rowHeight={40}
        scroll={{ y: 200 }}
        columns={baseColumns}
        dataSource={bigRows}
      />,
    );

    // 200 行在 200px 视口 + 40px 行高 + overscan=5 下仅挂载极少 DOM 行 + 底部占位
    const initialDataRows = container.querySelectorAll(
      'tbody tr.aura-table-row',
    );
    expect(initialDataRows.length).toBeGreaterThan(0);
    expect(initialDataRows.length).toBeLessThan(30);
    expect(
      container.querySelector('.aura-table-virtual-spacer'),
    ).not.toBeNull();

    // 模拟滚动到中段并触发 rAF 更新
    const scrollBox = container.querySelector(
      '.aura-table-container',
    ) as HTMLDivElement;
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        cb(0);
        return 1;
      });
    scrollBox.scrollTop = 4000;
    fireEvent.scroll(scrollBox);
    rafSpy.mockRestore();
    const afterScrollFirstRow = container.querySelector(
      'tbody tr.aura-table-row',
    );
    expect(afterScrollFirstRow?.textContent).not.toContain('用户-1');

    // 验证 responsive 断点隐藏与 showExpandColumn={false}
    const origWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 500,
    });
    const respView = render(
      <Table<UserRow>
        dataSource={sampleData}
        expandable={{
          showExpandColumn: false,
          expandRowByClick: true,
          expandedRowRender: (r) => <div>隐藏展开列详情-{r.name}</div>,
        }}
        columns={[
          { key: 'name', title: '姓名', dataIndex: 'name' },
          {
            key: 'dept',
            title: '桌面专属列',
            dataIndex: 'dept',
            responsive: ['lg'],
          },
        ]}
      />,
    );
    expect(respView.queryByText('桌面专属列')).toBeNull();
    expect(
      respView.container.querySelector('.aura-table-expand-cell'),
    ).toBeNull();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: origWidth,
    });
  });

  it('应将筛选浮层与快捷选择菜单通过 Portal 挂载并正确钳制在视口内', async () => {
    const { computeTablePopupPosition } = await import('./utils');
    // 第一列靠近左边缘：优先左对齐，绝不越过左边界
    const leftEdge = computeTablePopupPosition(
      { left: 20, right: 42, top: 100, bottom: 122 },
      { width: 220, height: 140 },
      { width: 1280, height: 800 },
    );
    expect(leftEdge.left).toBe(20);
    expect(leftEdge.top).toBe(126);

    // 最右列靠近右边缘：自动向左翻转，确保不超出右边界
    const rightEdge = computeTablePopupPosition(
      { left: 1220, right: 1242, top: 100, bottom: 122 },
      { width: 220, height: 140 },
      { width: 1280, height: 800 },
    );
    expect(rightEdge.left).toBe(1022);

    // 底部空间不足时自动向上翻转
    const bottomEdge = computeTablePopupPosition(
      { left: 200, right: 222, top: 720, bottom: 742 },
      { width: 200, height: 180 },
      { width: 1280, height: 800 },
    );
    expect(bottomEdge.top).toBe(536);
  });

  it('应支持 defaultPageSize 非受控初始页大小与 Table.Summary fixed="top" 渲染在表头下方', () => {
    const manyRows: UserRow[] = Array.from({ length: 12 }, (_, idx) => ({
      id: `r-${idx + 1}`,
      name: `用户${idx + 1}`,
      age: 20 + idx,
      city: '北京',
    }));
    const { container } = render(
      <Table<UserRow>
        columns={baseColumns}
        dataSource={manyRows}
        sticky
        pagination={{ defaultPageSize: 3 }}
        summary={() => (
          <Table.Summary fixed="top">
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={3}>
                顶部汇总
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />,
    );

    // 非受控 defaultPageSize 生效：当前页仅展示 3 行
    const bodyRows = container.querySelectorAll(
      'tbody.aura-table-tbody > tr.aura-table-row',
    );
    expect(bodyRows.length).toBe(3);

    // fixed="top" 总结栏渲染在 thead 与 主 tbody 之间
    const tableEl = container.querySelector('table');
    const sections = Array.from(tableEl?.children ?? []).map(
      (el) => `${el.tagName.toLowerCase()}.${el.className}`,
    );
    const theadIdx = sections.findIndex((s) => s.includes('aura-table-thead'));
    const topSumIdx = sections.findIndex((s) =>
      s.includes('aura-table-summary-fixed-top'),
    );
    const tbodyIdx = sections.findIndex((s) => s.includes('aura-table-tbody'));
    expect(theadIdx).toBeGreaterThanOrEqual(0);
    expect(topSumIdx).toBeGreaterThan(theadIdx);
    expect(tbodyIdx).toBeGreaterThan(topSumIdx);
  });
});
