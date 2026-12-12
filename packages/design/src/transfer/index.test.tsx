import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { FormItemStatusContext } from '../form/statusContext';
import { Transfer, type TransferItem } from './index';
import {
  computeMoveResult,
  computeSelectAllState,
  defaultTransferFilterOption,
  filterTransferItems,
  paginateTransferItems,
  partitionTransferData,
} from './utils';

const MOCK_ITEMS: TransferItem[] = [
  { key: '1', title: 'Alpha', description: 'First item' },
  { key: '2', title: 'Beta', description: 'Second item', disabled: true },
  { key: '3', title: 'Gamma', description: 'Third item' },
  { key: '4', title: 'Delta', description: 'Fourth item' },
];

describe('Transfer utils', () => {
  it('should partition dataSource into left and right lists', () => {
    const { leftItems, rightItems } = partitionTransferData(MOCK_ITEMS, [
      '1',
      '4',
    ]);
    expect(leftItems.map((i) => i.key)).toEqual(['2', '3']);
    expect(rightItems.map((i) => i.key)).toEqual(['1', '4']);
  });

  it('should filter items with default and custom filterOption', () => {
    expect(defaultTransferFilterOption('alp', MOCK_ITEMS[0])).toBe(true);
    expect(defaultTransferFilterOption('zzz', MOCK_ITEMS[0])).toBe(false);

    const byDefault = filterTransferItems(MOCK_ITEMS, 'second', 'left');
    expect(byDefault.map((i) => i.key)).toEqual(['2']);

    const byCustom = filterTransferItems(
      MOCK_ITEMS,
      'g',
      'right',
      (q, item, dir) =>
        dir === 'right' && (item.title ?? '').toLowerCase().startsWith(q),
    );
    expect(byCustom.map((i) => i.key)).toEqual(['3']);
  });

  it('should paginate items and clamp out-of-range pages', () => {
    const page1 = paginateTransferItems(MOCK_ITEMS, 1, 2);
    expect(page1.pageItems.map((i) => i.key)).toEqual(['1', '2']);
    expect(page1.totalPages).toBe(2);

    const overflow = paginateTransferItems(MOCK_ITEMS, 99, 2);
    expect(overflow.safePage).toBe(2);
    expect(overflow.pageItems.map((i) => i.key)).toEqual(['3', '4']);

    const empty = paginateTransferItems([], 0, 0);
    expect(empty.safePage).toBe(1);
    expect(empty.totalPages).toBe(1);
  });

  it('should compute select-all state skipping disabled items', () => {
    const partial = computeSelectAllState(MOCK_ITEMS, new Set(['1']), false);
    expect(partial.selectableKeys).toEqual(['1', '3', '4']);
    expect(partial.allChecked).toBe(false);
    expect(partial.indeterminate).toBe(true);

    const full = computeSelectAllState(
      MOCK_ITEMS,
      new Set(['1', '3', '4']),
      false,
    );
    expect(full.allChecked).toBe(true);
    expect(full.indeterminate).toBe(false);

    const allDisabled = computeSelectAllState(MOCK_ITEMS, new Set(['1']), true);
    expect(allDisabled.selectableKeys).toEqual([]);
    expect(allDisabled.allChecked).toBe(false);
  });

  it('should compute move results without duplicates', () => {
    expect(computeMoveResult(['1'], 'right', ['1', '3'])).toEqual(['1', '3']);
    expect(computeMoveResult(['1', '3', '4'], 'left', ['3'])).toEqual([
      '1',
      '4',
    ]);
  });
});

describe('Transfer', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render two panels and move items back and forth in uncontrolled mode', () => {
    const handleChange = vi.fn();
    const handleSelectChange = vi.fn();

    const { getByLabelText, getByRole, container } = render(
      <Transfer
        dataSource={MOCK_ITEMS}
        defaultTargetKeys={['4']}
        titles={['源列表', '目标列表']}
        operations={['右移', '左移']}
        onChange={handleChange}
        onSelectChange={handleSelectChange}
      />,
    );

    const leftPanel = container.querySelector('[data-direction="left"]')!;
    const rightPanel = container.querySelector('[data-direction="right"]')!;
    expect(leftPanel.textContent).toContain('Alpha');
    expect(rightPanel.textContent).toContain('Delta');

    // 勾选左侧 Alpha
    const alphaCheckbox = getByLabelText('Alpha') as HTMLInputElement;
    fireEvent.click(alphaCheckbox);
    expect(handleSelectChange).toHaveBeenCalledWith(['1'], []);

    // 点击右移按钮
    const moveRightBtn = getByRole('button', { name: '移至右侧' });
    fireEvent.click(moveRightBtn);
    expect(handleChange).toHaveBeenCalledWith(['4', '1'], 'right', ['1']);
    expect(rightPanel.textContent).toContain('Alpha');

    // 勾选右侧 Delta 并左移
    const deltaCheckbox = getByLabelText('Delta') as HTMLInputElement;
    fireEvent.click(deltaCheckbox);
    const moveLeftBtn = getByRole('button', { name: '移至左侧' });
    fireEvent.click(moveLeftBtn);
    expect(handleChange).toHaveBeenLastCalledWith(['1'], 'left', ['4']);
    expect(leftPanel.textContent).toContain('Delta');
  });

  it('should handle select-all with indeterminate and skip disabled items', () => {
    const handleSelectChange = vi.fn();
    const { container } = render(
      <Transfer dataSource={MOCK_ITEMS} onSelectChange={handleSelectChange} />,
    );

    const leftPanel = container.querySelector('[data-direction="left"]')!;
    const selectAllInput = leftPanel.querySelector(
      '.aura-transfer-list-header input[type="checkbox"]',
    ) as HTMLInputElement;

    // 勾选第一项 Alpha -> 半选态
    const itemInputs = leftPanel.querySelectorAll<HTMLInputElement>(
      '.aura-transfer-list-content input[type="checkbox"]',
    );
    fireEvent.click(itemInputs[0]);
    expect(selectAllInput.indeterminate).toBe(true);
    expect(selectAllInput.checked).toBe(false);

    // 点击全选 -> 应选中 1, 3, 4（跳过 disabled 的 2）
    fireEvent.click(selectAllInput);
    expect(handleSelectChange).toHaveBeenLastCalledWith(['1', '3', '4'], []);
    expect(selectAllInput.checked).toBe(true);
    expect(selectAllInput.indeterminate).toBe(false);

    // 再次点击全选 -> 清空左侧选择
    fireEvent.click(selectAllInput);
    expect(handleSelectChange).toHaveBeenLastCalledWith([], []);
  });

  it('should support controlled targetKeys and selectedKeys', () => {
    const handleChange = vi.fn();
    const handleSelectChange = vi.fn();

    const { getByRole, container } = render(
      <Transfer
        dataSource={MOCK_ITEMS}
        targetKeys={['4']}
        selectedKeys={['1']}
        onChange={handleChange}
        onSelectChange={handleSelectChange}
      />,
    );

    fireEvent.click(getByRole('button', { name: '移至右侧' }));
    expect(handleChange).toHaveBeenCalledWith(['4', '1'], 'right', ['1']);
    expect(handleSelectChange).toHaveBeenCalledWith([], []);

    // 受控模式未改 props 时 DOM 保持原状
    const rightPanel = container.querySelector('[data-direction="right"]')!;
    expect(rightPanel.textContent).not.toContain('Alpha');
  });

  it('should support showSearch, custom render, footer, and listStyle function', () => {
    const handleSearch = vi.fn();
    const { container, getAllByPlaceholderText, getByText } = render(
      <Transfer
        dataSource={MOCK_ITEMS}
        defaultTargetKeys={['4']}
        showSearch
        searchPlaceholder="筛选关键词"
        render={(item) => ({
          label: <span>{`${item.title} - 自定义`}</span>,
          value: item.title ?? item.key,
        })}
        footer={({ direction }) => <div>footer-{direction}</div>}
        listStyle={({ direction }) => ({
          width: direction === 'left' ? 280 : 260,
        })}
        onSearch={handleSearch}
      />,
    );

    const searchInputs = getAllByPlaceholderText('筛选关键词');
    fireEvent.change(searchInputs[0], { target: { value: 'Gamma' } });
    expect(handleSearch).toHaveBeenCalledWith('left', 'Gamma');

    const leftPanel = container.querySelector(
      '[data-direction="left"]',
    ) as HTMLElement;
    expect(leftPanel.style.width).toBe('280px');
    expect(leftPanel.textContent).toContain('Gamma - 自定义');
    expect(leftPanel.textContent).not.toContain('Alpha - 自定义');
    expect(getByText('footer-left')).toBeDefined();
    expect(getByText('footer-right')).toBeDefined();
  });

  it('should support oneWay mode and pagination', () => {
    const handleChange = vi.fn();
    const manyItems: TransferItem[] = Array.from({ length: 7 }, (_, i) => ({
      key: `k${i + 1}`,
      title: `Item ${i + 1}`,
    }));

    const { container, getByRole, queryByRole } = render(
      <Transfer
        dataSource={manyItems}
        defaultTargetKeys={['k1']}
        oneWay
        pagination={{ pageSize: 3 }}
        onChange={handleChange}
      />,
    );

    // 单向模式无左移按钮
    expect(queryByRole('button', { name: '移至左侧' })).toBeNull();

    // 左侧分页：共 6 条，每页 3 条 -> 2 页
    const leftPanel = container.querySelector('[data-direction="left"]')!;
    expect(leftPanel.textContent).toContain('1 / 2');
    expect(leftPanel.textContent).toContain('Item 2');
    expect(leftPanel.textContent).not.toContain('Item 5');

    // 切换到第 2 页
    const nextPageBtn = leftPanel.querySelector(
      'button[aria-label="下一页"]',
    ) as HTMLButtonElement;
    fireEvent.click(nextPageBtn);
    expect(leftPanel.textContent).toContain('2 / 2');
    expect(leftPanel.textContent).toContain('Item 5');

    // 点击右侧单项删除按钮直接移回左侧
    const removeBtn = getByRole('button', { name: '移至左侧 Item 1' });
    fireEvent.click(removeBtn);
    expect(handleChange).toHaveBeenCalledWith([], 'left', ['k1']);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support pagination=true, right search, right select-all, and object listStyle', () => {
    const handleSearch = vi.fn();
    const manyItems: TransferItem[] = Array.from({ length: 12 }, (_, i) => ({
      key: `p${i + 1}`,
      title: `Entry ${i + 1}`,
    }));
    const { container, getAllByPlaceholderText } = render(
      <Transfer
        dataSource={manyItems}
        defaultTargetKeys={['p1', 'p2', 'p3']}
        pagination
        showSearch
        listStyle={{ width: 250 }}
        onSearch={handleSearch}
      />,
    );

    const leftPanel = container.querySelector(
      '[data-direction="left"]',
    ) as HTMLElement;
    const rightPanel = container.querySelector(
      '[data-direction="right"]',
    ) as HTMLElement;
    expect(leftPanel.style.width).toBe('250px');

    // 右侧全选与反选
    const rightSelectAll = rightPanel.querySelector(
      '.aura-transfer-list-header input[type="checkbox"]',
    ) as HTMLInputElement;
    fireEvent.click(rightSelectAll);
    expect(rightSelectAll.checked).toBe(true);
    fireEvent.click(rightSelectAll);
    expect(rightSelectAll.checked).toBe(false);

    // 右侧搜索
    const inputs = getAllByPlaceholderText('请输入搜索内容');
    fireEvent.change(inputs[1], { target: { value: 'Entry 2' } });
    expect(handleSearch).toHaveBeenCalledWith('right', 'Entry 2');
    expect(rightPanel.textContent).toContain('Entry 2');
    expect(rightPanel.textContent).not.toContain('Entry 1');

    // 上一页按钮覆盖（先跳第 2 页再回第 1 页）
    const nextBtn = leftPanel.querySelector(
      'button[aria-label="下一页"]',
    ) as HTMLButtonElement | null;
    if (nextBtn) {
      fireEvent.click(nextBtn);
      const prevBtn = leftPanel.querySelector(
        'button[aria-label="上一页"]',
      ) as HTMLButtonElement;
      fireEvent.click(prevBtn);
      expect(leftPanel.textContent).toContain('1 / 2');
    }
  });

  it('should inherit ConfigProvider disabled and Form.Item status and render empty state', () => {
    const { container } = render(
      <ConfigProvider componentDisabled>
        <FormItemStatusContext.Provider value={{ status: 'warning' }}>
          <Transfer
            dataSource={[]}
            locale={{ notFoundContent: '空空如也' }}
            className="custom-transfer"
          />
        </FormItemStatusContext.Provider>
      </ConfigProvider>,
    );

    const root = container.querySelector('.aura-transfer') as HTMLDivElement;
    expect(root.classList.contains('aura-transfer-disabled')).toBe(true);
    expect(root.classList.contains('aura-transfer-warning')).toBe(true);
    expect(root.classList.contains('custom-transfer')).toBe(true);
    expect(root.textContent).toContain('空空如也');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not crash when receiving invalid dataSource or targetKeys', () => {
    expect(() =>
      render(
        <Transfer
          dataSource={null as unknown as TransferItem[]}
          targetKeys={undefined}
          selectedKeys={undefined}
        />,
      ),
    ).not.toThrow();
  });
});
