import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { ConfigProvider } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';
import { enUS } from '../locale';
import type { TreeNodeData } from '../tree';
import { TreeSelect } from './index';

const sampleTreeData: TreeNodeData[] = [
  {
    key: 'tech',
    title: '技术中心',
    children: [
      {
        key: 'fe',
        title: '前端团队',
        children: [
          { key: 'design-sys', title: '组件库组' },
          { key: 'infra', title: '构建工具组' },
        ],
      },
      { key: 'be', title: '后端团队' },
    ],
  },
  {
    key: 'product',
    title: '产品中心',
    children: [{ key: 'pm', title: '产品策划组' }],
  },
];

describe('TreeSelect', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should open dropdown and select single node', () => {
    const onChange = vi.fn();
    const { getByRole, getByText, queryByText } = render(
      <TreeSelect
        treeData={sampleTreeData}
        treeDefaultExpandAll
        onChange={onChange}
        aria-label="选择部门"
      />,
    );

    const combobox = getByRole('combobox');
    expect(getByText('请选择')).toBeDefined();
    expect(queryByText('组件库组')).toBeNull();

    fireEvent.click(combobox);
    expect(getByText('组件库组')).toBeDefined();

    fireEvent.click(getByText('组件库组'));
    expect(onChange).toHaveBeenCalledWith(
      'design-sys',
      ['组件库组'],
      expect.objectContaining({
        triggerNode: expect.objectContaining({ key: 'design-sys' }),
      }),
    );
    // 单选后自动收起下拉
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  it('should support multiple, treeCheckable, treeCheckStrictly and maxTagCount', () => {
    const onChange = vi.fn();
    const { getByRole, getByText, container } = render(
      <TreeSelect
        treeData={sampleTreeData}
        treeDefaultExpandAll
        treeCheckable
        maxTagCount={1}
        defaultValue={['design-sys', 'be']}
        onChange={onChange}
        aria-label="多选部门"
      />,
    );

    expect(getByText('组件库组')).toBeDefined();
    expect(getByText('+1...')).toBeDefined();

    // 删除第一个标签
    const tagClose = container.querySelector(
      '.aura-tree-select-tag-close',
    ) as HTMLButtonElement;
    fireEvent.click(tagClose);
    expect(onChange).toHaveBeenCalledWith(
      ['be'],
      ['后端团队'],
      expect.objectContaining({ checked: false }),
    );

    // 打开面板勾选复选框
    fireEvent.click(getByRole('combobox'));
    const checkbox = document.querySelector(
      '[data-tree-key="infra"] input[type="checkbox"]',
    ) as HTMLInputElement;
    expect(checkbox).not.toBeNull();
    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining(['be', 'infra']),
      expect.any(Array),
      expect.objectContaining({ checked: true }),
    );
  });

  it('should filter tree nodes on search and preserve ancestor paths', () => {
    const onSearch = vi.fn();
    const { getByRole, getByText, queryByText } = render(
      <TreeSelect
        treeData={sampleTreeData}
        showSearch
        onSearch={onSearch}
        aria-label="搜索部门"
      />,
    );

    fireEvent.click(getByRole('combobox'));
    const searchInput = document.querySelector(
      '.aura-tree-select-search-input',
    ) as HTMLInputElement;
    expect(searchInput).not.toBeNull();

    // 搜索深层叶子“构建工具组”：祖先“技术中心”“前端团队”应自动保留并展开
    fireEvent.change(searchInput, { target: { value: '构建工具' } });
    expect(onSearch).toHaveBeenCalledWith('构建工具');
    expect(getByText('技术中心')).toBeDefined();
    expect(getByText('前端团队')).toBeDefined();
    expect(getByText('构建工具组')).toBeDefined();
    expect(queryByText('产品中心')).toBeNull();

    // 无匹配时展示 notFoundContent
    fireEvent.change(searchInput, { target: { value: '不存在的团队' } });
    expect(getByText('无匹配节点')).toBeDefined();
  });

  it('should support allowClear and fieldNames', () => {
    const onChange = vi.fn();
    const customTree: TreeNodeData[] = [
      {
        code: 'c-1',
        name: '自定义根',
        subs: [{ code: 'c-1-1', name: '自定义子' }],
      },
    ];
    const { getByText, getByLabelText } = render(
      <TreeSelect
        treeData={customTree}
        fieldNames={{ key: 'code', title: 'name', children: 'subs' }}
        defaultValue="c-1-1"
        allowClear
        onChange={onChange}
        aria-label="自定义字段"
      />,
    );

    expect(getByText('自定义子')).toBeDefined();
    fireEvent.click(getByLabelText('清空选择'));
    expect(onChange).toHaveBeenCalledWith(undefined, []);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should integrate ConfigProvider size, locale, FormDisabledContext and FormItemStatusContext', () => {
    const onOpenChange = vi.fn();
    const { container, getByText, getByRole } = render(
      <ConfigProvider locale={enUS} size="sm">
        <FormDisabledContext.Provider value={true}>
          <FormItemStatusContext.Provider value={{ status: 'error' }}>
            <TreeSelect
              treeData={sampleTreeData}
              onOpenChange={onOpenChange}
              aria-label="表单联动"
            />
          </FormItemStatusContext.Provider>
        </FormDisabledContext.Provider>
      </ConfigProvider>,
    );

    expect(getByText('Please select')).toBeDefined();
    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-tree-select-sm')).toBe(true);
    expect(root.classList.contains('aura-tree-select-disabled')).toBe(true);
    expect(root.classList.contains('aura-tree-select-error')).toBe(true);

    fireEvent.click(getByRole('combobox'));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('should close popup on outside click and Escape key', () => {
    const onOpenChange = vi.fn();
    const { getByRole } = render(
      <div>
        <button type="button">外部按钮</button>
        <TreeSelect
          treeData={sampleTreeData}
          onOpenChange={onOpenChange}
          aria-label="外部关闭"
        />
      </div>,
    );

    const combobox = getByRole('combobox');
    fireEvent.click(combobox);
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    fireEvent.mouseDown(document.body);
    expect(combobox.getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  // ── 异常与无障碍 ──────────────────────────────────
  it('should not crash on invalid treeData', () => {
    expect(() =>
      render(
        <TreeSelect
          treeData={undefined as unknown as TreeNodeData[]}
          aria-label="异常数据"
        />,
      ),
    ).not.toThrow();
  });

  it('should pass axe accessibility checks', async () => {
    const { container } = render(
      <TreeSelect treeData={sampleTreeData} aria-label="选择组织节点" />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
