import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { LocaleProvider, enUS } from '../locale';
import { Table, type TableColumn } from './index';
import {
  compareTableValues,
  computeSelectionSummary,
  getNextSortOrder,
  paginateTableData,
  resolveRowKey,
  sortTableData,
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
});
