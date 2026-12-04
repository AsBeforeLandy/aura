import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { ConfigProvider } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { FormItemStatusContext } from '../form/statusContext';
import { enUS } from '../locale';
import { Cascader, type CascaderOption } from './index';
import {
  filterCascaderPaths,
  findCascaderOptionPath,
  flattenCascaderPaths,
  getCascaderColumns,
  getMultipleOptionCheckState,
  resolveCascaderFieldNames,
  serializeCascaderPath,
} from './utils';

const sampleOptions: CascaderOption[] = [
  {
    value: 'zj',
    label: '浙江',
    children: [
      {
        value: 'hz',
        label: '杭州',
        children: [
          { value: 'xh', label: '西湖' },
          { value: 'yh', label: '余杭' },
        ],
      },
      {
        value: 'nb',
        label: '宁波',
        disabled: true,
        children: [{ value: 'jb', label: '江北' }],
      },
    ],
  },
  {
    value: 'js',
    label: '江苏',
    children: [
      {
        value: 'nj',
        label: '南京',
        children: [{ value: 'zhl', label: '中华门' }],
      },
    ],
  },
];

describe('Cascader utils 纯函数', () => {
  it('should compute columns, option paths, flat search and multi check states', () => {
    const fields = resolveCascaderFieldNames();

    const cols = getCascaderColumns(sampleOptions, ['zj', 'hz'], fields);
    expect(cols).toHaveLength(3);
    expect(cols[2]).toHaveLength(2);

    const optPath = findCascaderOptionPath(
      sampleOptions,
      ['zj', 'hz', 'xh'],
      fields,
    );
    expect(optPath.map((o) => o.label)).toEqual(['浙江', '杭州', '西湖']);

    const flat = flattenCascaderPaths(sampleOptions, fields, false);
    expect(flat.length).toBe(4);
    const filtered = filterCascaderPaths(flat, '西湖');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].valuePath).toEqual(['zj', 'hz', 'xh']);

    // 多选半选计算
    const selectedSet = new Set([serializeCascaderPath(['zj', 'hz', 'xh'])]);
    const hzState = getMultipleOptionCheckState(
      sampleOptions[0].children![0],
      ['zj', 'hz'],
      selectedSet,
      fields,
      false,
    );
    expect(hzState).toEqual({ checked: false, indeterminate: true });
  });
});

describe('Cascader', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should expand cascade columns on click and select leaf option', () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = render(
      <Cascader
        options={sampleOptions}
        onChange={onChange}
        aria-label="选择省市区"
      />,
    );

    const combobox = getByRole('combobox');
    fireEvent.click(combobox);
    fireEvent.click(getByText('浙江'));
    fireEvent.click(getByText('杭州'));
    fireEvent.click(getByText('西湖'));

    expect(onChange).toHaveBeenCalledWith(
      ['zj', 'hz', 'xh'],
      expect.arrayContaining([expect.objectContaining({ value: 'xh' })]),
    );
    expect(getByText('浙江 / 杭州 / 西湖')).toBeDefined();
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  it('should support expandTrigger="hover" and changeOnSelect', () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = render(
      <Cascader
        options={sampleOptions}
        expandTrigger="hover"
        changeOnSelect
        onChange={onChange}
        aria-label="悬停展开"
      />,
    );

    fireEvent.click(getByRole('combobox'));
    fireEvent.mouseEnter(getByText('浙江'));
    expect(getByText('杭州')).toBeDefined();

    // 中间层可直接选中
    fireEvent.click(getByText('杭州'));
    expect(onChange).toHaveBeenCalledWith(['zj', 'hz'], expect.any(Array));
  });

  it('should support multiple mode with checkboxes, tags and clear', () => {
    const onChange = vi.fn();
    const { getByRole, getByText, getByLabelText, container } = render(
      <Cascader
        options={sampleOptions}
        multiple
        allowClear
        maxTagCount={1}
        defaultValue={[
          ['zj', 'hz', 'xh'],
          ['js', 'nj', 'zhl'],
        ]}
        onChange={onChange}
        aria-label="多选地区"
      />,
    );

    expect(getByText('浙江 / 杭州 / 西湖')).toBeDefined();
    expect(getByText('+1...')).toBeDefined();

    // 删除单个标签
    const closeBtn = container.querySelector(
      '.aura-cascader-tag-close',
    ) as HTMLButtonElement;
    fireEvent.click(closeBtn);
    expect(onChange).toHaveBeenCalledWith(
      [['js', 'nj', 'zhl']],
      expect.any(Array),
    );

    // 打开面板勾选父级复选框（浙江 -> 级联勾选杭州下所有可用叶子）
    fireEvent.click(getByRole('combobox'));
    const zjCheckbox = document.querySelector(
      '.aura-cascader-checkbox input[type="checkbox"]',
    ) as HTMLInputElement;
    fireEvent.click(zjCheckbox);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        ['js', 'nj', 'zhl'],
        ['zj', 'hz', 'xh'],
        ['zj', 'hz', 'yh'],
      ]),
      expect.any(Array),
    );

    // 一键清空
    fireEvent.click(getByLabelText('清空选择'));
    expect(onChange).toHaveBeenLastCalledWith([], []);
  });

  it('should support flat path search via showSearch and displayRender', () => {
    const onChange = vi.fn();
    const { getByRole, getByText } = render(
      <Cascader
        options={sampleOptions}
        showSearch
        displayRender={(labels) => labels.join(' > ')}
        onChange={onChange}
        aria-label="搜索地区"
      />,
    );

    fireEvent.click(getByRole('combobox'));
    const input = document.querySelector(
      '.aura-cascader-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '中华门' } });

    const matched = getByText('江苏 > 南京 > 中华门');
    expect(matched).toBeDefined();
    fireEvent.click(matched);
    expect(onChange).toHaveBeenCalledWith(
      ['js', 'nj', 'zhl'],
      expect.any(Array),
    );

    // 再次打开测试无匹配
    fireEvent.click(getByRole('combobox'));
    const input2 = document.querySelector(
      '.aura-cascader-search-input',
    ) as HTMLInputElement;
    fireEvent.change(input2, { target: { value: '火星基地' } });
    expect(getByText('无匹配选项')).toBeDefined();
  });

  it('should support fieldNames and controlled open', () => {
    const onOpenChange = vi.fn();
    const customOptions: CascaderOption[] = [
      {
        code: 'cn',
        name: '中国',
        items: [{ code: 'bj', name: '北京' }],
      },
    ];
    const { getByText } = render(
      <Cascader
        options={customOptions}
        fieldNames={{ value: 'code', label: 'name', children: 'items' }}
        open={true}
        onOpenChange={onOpenChange}
        defaultValue={['cn', 'bj']}
        aria-label="自定义字段"
      />,
    );

    expect(getByText('中国 / 北京')).toBeDefined();
    expect(getByText('中国')).toBeDefined();
    expect(getByText('北京')).toBeDefined();
  });

  // ── 边界 ──────────────────────────────────────────
  it('should integrate ConfigProvider, FormDisabledContext and FormItemStatusContext', () => {
    const onOpenChange = vi.fn();
    const { container, getByText, getByRole } = render(
      <ConfigProvider locale={enUS} size="lg">
        <FormDisabledContext.Provider value={true}>
          <FormItemStatusContext.Provider value={{ status: 'warning' }}>
            <Cascader
              options={sampleOptions}
              onOpenChange={onOpenChange}
              aria-label="联动测试"
            />
          </FormItemStatusContext.Provider>
        </FormDisabledContext.Provider>
      </ConfigProvider>,
    );

    expect(getByText('Please select')).toBeDefined();
    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-cascader-lg')).toBe(true);
    expect(root.classList.contains('aura-cascader-disabled')).toBe(true);
    expect(root.classList.contains('aura-cascader-warning')).toBe(true);

    fireEvent.click(getByRole('combobox'));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('should close on outside click and Escape key', () => {
    const { getByRole } = render(
      <Cascader options={sampleOptions} aria-label="按键关闭" />,
    );

    const combobox = getByRole('combobox');
    fireEvent.keyDown(combobox, { key: 'Enter' });
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(combobox.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(combobox);
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    fireEvent.mouseDown(document.body);
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
  });

  // ── 异常与无障碍 ──────────────────────────────────
  it('should not crash on invalid options', () => {
    expect(() =>
      render(
        <Cascader
          options={undefined as unknown as CascaderOption[]}
          aria-label="空数据源"
        />,
      ),
    ).not.toThrow();
  });

  it('should pass axe accessibility checks', async () => {
    const { container } = render(
      <Cascader options={sampleOptions} aria-label="选择省市区" />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
