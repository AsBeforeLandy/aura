import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { ConfigProvider } from '../config-provider';
import { enUS } from '../locale';
import { Tree, type TreeNodeData } from './index';
import {
  buildTreeIndex,
  computeCascadeCheckedState,
  filterTreeData,
  resolveTreeFieldNames,
  toggleCascadeCheck,
} from './utils';

const sampleTree: TreeNodeData[] = [
  {
    key: '0-0',
    title: '研发中心',
    children: [
      {
        key: '0-0-0',
        title: '前端架构组',
        children: [
          { key: '0-0-0-0', title: '组件库' },
          { key: '0-0-0-1', title: '工程化' },
        ],
      },
      {
        key: '0-0-1',
        title: '后端平台组',
        disableCheckbox: true,
      },
    ],
  },
  {
    key: '0-1',
    title: '设计中心',
    disabled: true,
    children: [{ key: '0-1-0', title: '交互设计' }],
  },
];

describe('Tree utils 纯函数', () => {
  it('should compute cascade checked and halfChecked states accurately', () => {
    const fields = resolveTreeFieldNames();
    const index = buildTreeIndex(sampleTree, fields);

    // 勾选单个叶子节点：祖先全部进入 halfCheckedKeys
    const partial = computeCascadeCheckedState(['0-0-0-0'], index);
    expect(partial.checkedKeys).toContain('0-0-0-0');
    expect(partial.halfCheckedKeys).toEqual(
      expect.arrayContaining(['0-0-0', '0-0']),
    );

    // 勾选父节点：所有可勾选后代自动级联勾选
    const full = computeCascadeCheckedState(['0-0-0'], index);
    expect(full.checkedKeys).toEqual(
      expect.arrayContaining(['0-0-0', '0-0-0-0', '0-0-0-1', '0-0']),
    );
    expect(full.halfCheckedKeys).toEqual([]);

    // 取消其中一个叶子节点：父级退回 halfChecked
    const afterUncheck = toggleCascadeCheck(
      '0-0-0-1',
      false,
      full.checkedKeys,
      index,
    );
    expect(afterUncheck.checkedKeys).toEqual(['0-0-0-0']);
    expect(afterUncheck.halfCheckedKeys).toEqual(
      expect.arrayContaining(['0-0-0', '0-0']),
    );
  });

  it('should filter tree data and keep ancestor paths', () => {
    const fields = resolveTreeFieldNames();
    const { filteredData, expandedKeys } = filterTreeData(
      sampleTree,
      (node) => String(node.title).includes('工程化'),
      fields,
    );
    expect(filteredData).toHaveLength(1);
    expect(filteredData[0].key).toBe('0-0');
    expect(expandedKeys).toEqual(expect.arrayContaining(['0-0', '0-0-0']));
  });
});

describe('Tree', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render root nodes and toggle expand/collapse', () => {
    const onExpand = vi.fn();
    const { container, getByText, queryByText } = render(
      <Tree treeData={sampleTree} onExpand={onExpand} />,
    );

    expect(getByText('研发中心')).toBeDefined();
    expect(queryByText('前端架构组')).toBeNull();

    const switcher = container.querySelector('[data-switcher="0-0"]');
    expect(switcher).not.toBeNull();
    fireEvent.click(switcher as Element);

    expect(getByText('前端架构组')).toBeDefined();
    expect(onExpand).toHaveBeenCalledWith(
      ['0-0'],
      expect.objectContaining({ expanded: true }),
    );
  });

  it('should support defaultExpandAll and single/multiple selection', () => {
    const onSelect = vi.fn();
    const { getByText, rerender } = render(
      <Tree treeData={sampleTree} defaultExpandAll onSelect={onSelect} />,
    );

    expect(getByText('组件库')).toBeDefined();
    fireEvent.click(getByText('组件库'));
    expect(onSelect).toHaveBeenLastCalledWith(
      ['0-0-0-0'],
      expect.objectContaining({ selected: true }),
    );

    // 再次点击取消选中
    fireEvent.click(getByText('组件库'));
    expect(onSelect).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ selected: false }),
    );

    // 多选模式
    rerender(
      <Tree
        treeData={sampleTree}
        defaultExpandAll
        multiple
        onSelect={onSelect}
      />,
    );
    fireEvent.click(getByText('组件库'));
    fireEvent.click(getByText('工程化'));
    expect(onSelect).toHaveBeenLastCalledWith(
      ['0-0-0-0', '0-0-0-1'],
      expect.objectContaining({ selected: true }),
    );
  });

  it('should cascade checkboxes and pass indeterminate to parent Checkbox', () => {
    const onCheck = vi.fn();
    const { container } = render(
      <Tree
        treeData={sampleTree}
        defaultExpandAll
        checkable
        onCheck={onCheck}
      />,
    );

    const leafNode = container.querySelector('[data-tree-key="0-0-0-0"]');
    const leafCheckbox = leafNode?.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    fireEvent.click(leafCheckbox);

    expect(onCheck).toHaveBeenCalledWith(
      ['0-0-0-0'],
      expect.objectContaining({
        checked: true,
        halfCheckedKeys: expect.arrayContaining(['0-0-0', '0-0']),
      }),
    );

    // 验证父节点 Checkbox 获得了半选类名
    const parentNode = container.querySelector('[data-tree-key="0-0-0"]');
    expect(
      parentNode?.querySelector('.aura-checkbox-indeterminate'),
    ).not.toBeNull();
  });

  it('should support checkStrictly mode without cascading', () => {
    const onCheck = vi.fn();
    const { container } = render(
      <Tree
        treeData={sampleTree}
        defaultExpandAll
        checkable
        checkStrictly
        onCheck={onCheck}
      />,
    );

    const parentNode = container.querySelector('[data-tree-key="0-0-0"]');
    const checkbox = parentNode?.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    fireEvent.click(checkbox);

    expect(onCheck).toHaveBeenCalledWith(
      ['0-0-0'],
      expect.objectContaining({ checked: true, halfCheckedKeys: [] }),
    );
  });

  it('should support fieldNames, showLine, showIcon, blockNode, filterTreeNode and titleRender', () => {
    const customData: TreeNodeData[] = [
      {
        id: 'dept-1',
        name: '产品部',
        items: [{ id: 'dept-1-1', name: '增长组' }],
      },
    ];
    const { container, getByText } = render(
      <Tree
        treeData={customData}
        fieldNames={{ key: 'id', title: 'name', children: 'items' }}
        defaultExpandAll
        showLine
        showIcon
        blockNode
        filterTreeNode={(node) => node.id === 'dept-1-1'}
        titleRender={(node) => `节点:${String(node.name)}`}
      />,
    );

    expect(container.querySelector('.aura-tree-show-line')).not.toBeNull();
    expect(container.querySelector('.aura-tree-block-node')).not.toBeNull();
    expect(container.querySelector('.aura-tree-icon')).not.toBeNull();
    expect(container.querySelector('.aura-tree-node-filtered')).not.toBeNull();
    expect(getByText('节点:增长组')).toBeDefined();
  });

  it('should support keyboard navigation (ArrowDown/Up/Right/Left/Enter)', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Tree treeData={sampleTree} onSelect={onSelect} />,
    );

    const rootItem = container.querySelector(
      '[data-tree-key="0-0"]',
    ) as HTMLDivElement;
    act(() => {
      rootItem.focus();
    });

    // ArrowRight 展开节点
    fireEvent.keyDown(rootItem, { key: 'ArrowRight' });
    expect(rootItem.getAttribute('aria-expanded')).toBe('true');

    // ArrowDown 移到第一个子节点 0-0-0
    fireEvent.keyDown(rootItem, { key: 'ArrowDown' });
    const childItem = container.querySelector(
      '[data-tree-key="0-0-0"]',
    ) as HTMLDivElement;
    expect(document.activeElement).toBe(childItem);

    // Enter 选中当前节点
    fireEvent.keyDown(childItem, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(
      ['0-0-0'],
      expect.objectContaining({ selected: true }),
    );

    // ArrowLeft 返回父节点并再次 ArrowLeft 收起
    fireEvent.keyDown(childItem, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(rootItem);
    fireEvent.keyDown(rootItem, { key: 'ArrowLeft' });
    expect(rootItem.getAttribute('aria-expanded')).toBe('false');

    // ArrowUp 保持安全不越界
    fireEvent.keyDown(rootItem, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(rootItem);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should render locale emptyText when treeData is empty and respect disabled', () => {
    const { getByText } = render(
      <ConfigProvider locale={enUS}>
        <Tree treeData={[]} />
      </ConfigProvider>,
    );
    expect(getByText('No Data')).toBeDefined();

    const onSelect = vi.fn();
    const { getByText: getDisabledText } = render(
      <Tree treeData={sampleTree} disabled onSelect={onSelect} />,
    );
    fireEvent.click(getDisabledText('研发中心'));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('should respect controlled expandedKeys / selectedKeys / checkedKeys', () => {
    const onExpand = vi.fn();
    const onSelect = vi.fn();
    const onCheck = vi.fn();
    const { container, getByText } = render(
      <Tree
        treeData={sampleTree}
        expandedKeys={['0-0']}
        selectedKeys={['0-0']}
        checkedKeys={['0-0-0-0']}
        checkable
        onExpand={onExpand}
        onSelect={onSelect}
        onCheck={onCheck}
      />,
    );

    expect(getByText('前端架构组')).toBeDefined();
    const switcher = container.querySelector('[data-switcher="0-0"]');
    fireEvent.click(switcher as Element);
    // 受控模式自身不收起，只回调
    expect(onExpand).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ expanded: false }),
    );
    expect(getByText('前端架构组')).toBeDefined();
  });

  // ── 异常与无障碍 ──────────────────────────────────
  it('should not crash on invalid treeData input', () => {
    expect(() =>
      render(<Tree treeData={undefined as unknown as TreeNodeData[]} />),
    ).not.toThrow();
  });

  it('should pass axe accessibility checks', async () => {
    const { container } = render(
      <Tree treeData={sampleTree} defaultExpandAll aria-label="组织架构树" />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
