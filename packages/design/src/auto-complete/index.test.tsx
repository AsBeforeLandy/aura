import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider } from '../config-provider';
import { FormItemStatusContext } from '../form/statusContext';
import { Textarea } from '../textarea';
import { AutoComplete, type AutoCompleteOptionItem } from './index';
import {
  buildAutoCompleteRows,
  defaultFilterAutoCompleteOption,
  findNextEnabledIndex,
  flattenAutoCompleteOptions,
  getOptionSearchText,
  isAutoCompleteOptionGroup,
} from './utils';

const BASIC_OPTIONS: AutoCompleteOptionItem[] = [
  { value: 'Apple', label: '苹果 Apple' },
  { value: 'Banana', label: '香蕉 Banana', disabled: true },
  { value: 'Cherry', label: '樱桃 Cherry' },
];

const GROUPED_OPTIONS: AutoCompleteOptionItem[] = [
  {
    label: '水果',
    options: [
      { value: 'apple', label: '红富士苹果' },
      { value: 'apricot', label: '甜杏', disabled: true },
    ],
  },
  {
    label: '饮品',
    options: [{ value: 'americano', label: '美式咖啡' }],
  },
];

describe('AutoComplete utils', () => {
  it('should identify groups and flatten mixed option items', () => {
    expect(isAutoCompleteOptionGroup(GROUPED_OPTIONS[0])).toBe(true);
    expect(isAutoCompleteOptionGroup(BASIC_OPTIONS[0])).toBe(false);

    const flat = flattenAutoCompleteOptions([
      ...GROUPED_OPTIONS,
      { value: 'standalone' },
    ]);
    expect(flat.map((o) => o.value)).toEqual([
      'apple',
      'apricot',
      'americano',
      'standalone',
    ]);
  });

  it('should extract searchable text and filter case-insensitively', () => {
    expect(getOptionSearchText({ value: 'foo', label: 'Bar' })).toBe('foo Bar');
    expect(getOptionSearchText({ value: 'foo', label: <span>JSX</span> })).toBe(
      'foo',
    );
    expect(
      defaultFilterAutoCompleteOption('APP', {
        value: 'apple',
        label: '苹果',
      }),
    ).toBe(true);
    expect(
      defaultFilterAutoCompleteOption('', { value: 'apple', label: '苹果' }),
    ).toBe(true);
    expect(
      defaultFilterAutoCompleteOption('xyz', { value: 'apple', label: '苹果' }),
    ).toBe(false);
  });

  it('should build grouped rows with default, custom, and disabled filtering', () => {
    const defaultRes = buildAutoCompleteRows(GROUPED_OPTIONS, '美式');
    expect(defaultRes.filteredOptions).toHaveLength(1);
    expect(defaultRes.rows.map((r) => r.type)).toEqual(['group', 'option']);

    const noFilterRes = buildAutoCompleteRows(GROUPED_OPTIONS, 'zzz', false);
    expect(noFilterRes.filteredOptions).toHaveLength(3);

    const customRes = buildAutoCompleteRows(
      GROUPED_OPTIONS,
      'a',
      (_input, opt) => opt.value.startsWith('ap'),
    );
    expect(customRes.filteredOptions.map((o) => o.value)).toEqual([
      'apple',
      'apricot',
    ]);
  });

  it('should skip disabled options and wrap around in findNextEnabledIndex', () => {
    const opts = [
      { value: 'a', disabled: true },
      { value: 'b' },
      { value: 'c', disabled: true },
      { value: 'd' },
    ];
    expect(findNextEnabledIndex(opts, -1, 1)).toBe(1);
    expect(findNextEnabledIndex(opts, 1, 1)).toBe(3);
    expect(findNextEnabledIndex(opts, 3, 1)).toBe(1);
    expect(findNextEnabledIndex(opts, -1, -1)).toBe(3);
    expect(findNextEnabledIndex(opts, 1, -1)).toBe(3);
    expect(findNextEnabledIndex([], -1, 1)).toBe(-1);
    expect(
      findNextEnabledIndex(
        [
          { value: 'x', disabled: true },
          { value: 'y', disabled: true },
        ],
        -1,
        1,
      ),
    ).toBe(-1);
  });
});

describe('AutoComplete', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render input with ARIA attributes and filter options on typing', () => {
    const handleChange = vi.fn();
    const handleSearch = vi.fn();
    const handleSelect = vi.fn();
    const { getByRole, getByText, queryByText } = render(
      <AutoComplete
        options={BASIC_OPTIONS}
        placeholder="搜索水果"
        getPopupContainer={false}
        onChange={handleChange}
        onSearch={handleSearch}
        onSelect={handleSelect}
      />,
    );

    const input = getByRole('combobox') as HTMLInputElement;
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-expanded')).toBe('false');

    fireEvent.focus(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(getByRole('listbox')).toBeDefined();

    fireEvent.change(input, { target: { value: 'che' } });
    expect(handleChange).toHaveBeenCalledWith('che');
    expect(handleSearch).toHaveBeenCalledWith('che');
    expect(getByText('樱桃 Cherry')).toBeDefined();
    expect(queryByText('苹果 Apple')).toBeNull();

    fireEvent.click(getByText('樱桃 Cherry'));
    expect(handleSelect).toHaveBeenCalledWith(
      'Cherry',
      expect.objectContaining({ value: 'Cherry' }),
    );
    expect(input.value).toBe('Cherry');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('should support controlled value and controlled open', () => {
    const handleOpenChange = vi.fn();
    const handleChange = vi.fn();
    const { getByRole, rerender, queryByRole } = render(
      <AutoComplete
        value="Apple"
        open={false}
        options={BASIC_OPTIONS}
        getPopupContainer={false}
        onChange={handleChange}
        onDropdownVisibleChange={handleOpenChange}
      />,
    );

    const input = getByRole('combobox') as HTMLInputElement;
    expect(input.value).toBe('Apple');
    expect(queryByRole('listbox')).toBeNull();

    fireEvent.focus(input);
    expect(handleOpenChange).toHaveBeenCalledWith(true);
    // 受控 open=false 时不自行展开
    expect(queryByRole('listbox')).toBeNull();

    rerender(
      <AutoComplete
        value="Apple"
        open
        options={BASIC_OPTIONS}
        getPopupContainer={false}
        onChange={handleChange}
        onDropdownVisibleChange={handleOpenChange}
      />,
    );
    expect(getByRole('listbox')).toBeDefined();
  });

  it('should support keyboard navigation skipping disabled options and backfill', () => {
    const handleSelect = vi.fn();
    const { getByRole } = render(
      <AutoComplete
        options={BASIC_OPTIONS}
        backfill
        getPopupContainer={false}
        onSelect={handleSelect}
      />,
    );

    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.focus(input);

    // 第一次 ArrowDown 选中 Apple (index 0)
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('Apple');
    expect(input.getAttribute('aria-activedescendant')).toContain('-opt-0');

    // 第二次 ArrowDown 跳过 disabled 的 Banana，直接到 Cherry (index 2)
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('Cherry');
    expect(input.getAttribute('aria-activedescendant')).toContain('-opt-2');

    // ArrowUp 跳过 Banana 回到 Apple
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('Apple');

    // Enter 确认选中
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(handleSelect).toHaveBeenCalledWith(
      'Apple',
      expect.objectContaining({ value: 'Apple' }),
    );
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('should close dropdown on Escape and outside mousedown and restore backfill', () => {
    const { getByRole, queryByRole } = render(
      <div>
        <AutoComplete
          defaultValue="init"
          options={[{ value: 'init-1' }, { value: 'init-2' }]}
          backfill
          getPopupContainer={false}
        />
        <button type="button">outside</button>
      </div>,
    );

    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('init-1');

    // Escape 关闭并撤销临时 backfill
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(queryByRole('listbox')).toBeNull();
    expect(input.value).toBe('init');

    // 再次展开后点击外部关闭
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(getByRole('listbox')).toBeDefined();
    fireEvent.mouseDown(document.body);
    expect(queryByRole('listbox')).toBeNull();
  });

  it('should support allowClear and grouped options', () => {
    const handleChange = vi.fn();
    const handleSearch = vi.fn();
    const { getByRole, getByText } = render(
      <AutoComplete
        defaultValue="app"
        options={GROUPED_OPTIONS}
        allowClear
        getPopupContainer={false}
        onChange={handleChange}
        onSearch={handleSearch}
      />,
    );

    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.focus(input);
    expect(getByText('水果')).toBeDefined();
    expect(getByText('红富士苹果')).toBeDefined();

    const clearBtn = getByRole('button', { name: '清除输入' });
    fireEvent.mouseDown(clearBtn);
    fireEvent.click(clearBtn);
    expect(input.value).toBe('');
    expect(handleChange).toHaveBeenCalledWith('');
    expect(handleSearch).toHaveBeenCalledWith('');

    // 悬停选项与鼠标按下不触发失焦关闭
    const appleOpt = getByText('红富士苹果');
    fireEvent.mouseEnter(appleOpt);
    fireEvent.mouseDown(appleOpt);
    expect(
      appleOpt.classList.contains('aura-auto-complete-option-active'),
    ).toBe(true);
  });

  it('should forward object and callback refs and inherit ConfigProvider getPopupContainer', () => {
    const popupHost = document.createElement('div');
    document.body.appendChild(popupHost);
    const fnRef = vi.fn();
    const { getByRole, rerender } = render(
      <ConfigProvider getPopupContainer={() => popupHost}>
        <AutoComplete ref={fnRef} options={BASIC_OPTIONS} />
      </ConfigProvider>,
    );
    expect(fnRef).toHaveBeenCalled();
    fireEvent.focus(getByRole('combobox'));
    expect(popupHost.querySelector('[role="listbox"]')).not.toBeNull();

    const objRef = React.createRef<HTMLDivElement>();
    rerender(
      <ConfigProvider getPopupContainer={() => popupHost}>
        <AutoComplete ref={objRef} options={BASIC_OPTIONS} />
      </ConfigProvider>,
    );
    expect(objRef.current).not.toBeNull();
    document.body.removeChild(popupHost);
  });

  it('should support custom input element via children cloning', () => {
    const childOnChange = vi.fn();
    const childOnFocus = vi.fn();
    const childOnBlur = vi.fn();
    const childOnKeyDown = vi.fn();
    const handleSelect = vi.fn();

    const { getByRole, getByText } = render(
      <AutoComplete
        options={BASIC_OPTIONS}
        getPopupContainer={false}
        onSelect={handleSelect}
      >
        <Textarea
          rows={2}
          placeholder="自定义输入"
          onChange={childOnChange}
          onFocus={childOnFocus}
          onBlur={childOnBlur}
          onKeyDown={childOnKeyDown}
        />
      </AutoComplete>,
    );

    const textarea = getByRole('combobox') as HTMLTextAreaElement;
    expect(textarea.tagName).toBe('TEXTAREA');
    fireEvent.focus(textarea);
    expect(childOnFocus).toHaveBeenCalledTimes(1);

    fireEvent.change(textarea, { target: { value: 'app' } });
    expect(childOnChange).toHaveBeenCalledTimes(1);
    expect(getByText('苹果 Apple')).toBeDefined();

    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(childOnKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(handleSelect).toHaveBeenCalledWith(
      'Apple',
      expect.objectContaining({ value: 'Apple' }),
    );

    fireEvent.blur(textarea);
    expect(childOnBlur).toHaveBeenCalledTimes(1);
  });

  it('should inherit ConfigProvider size/disabled and Form.Item status', () => {
    const { container, getByRole } = render(
      <ConfigProvider size="lg" componentDisabled>
        <FormItemStatusContext.Provider value={{ status: 'error' }}>
          <AutoComplete
            options={BASIC_OPTIONS}
            className="custom-ac"
            style={{ width: 240 }}
          />
        </FormItemStatusContext.Provider>
      </ConfigProvider>,
    );

    const root = container.querySelector(
      '.aura-auto-complete',
    ) as HTMLDivElement;
    expect(root.classList.contains('aura-auto-complete-lg')).toBe(true);
    expect(root.classList.contains('aura-auto-complete-disabled')).toBe(true);
    expect(root.classList.contains('aura-auto-complete-error')).toBe(true);
    expect(root.classList.contains('custom-ac')).toBe(true);
    expect((getByRole('combobox') as HTMLInputElement).disabled).toBe(true);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should not select disabled option and handle notFoundContent', () => {
    const handleSelect = vi.fn();
    const { getByRole, getByText, queryByRole, rerender } = render(
      <AutoComplete
        options={BASIC_OPTIONS}
        notFoundContent="自定义空提示"
        getPopupContainer={false}
        onSelect={handleSelect}
      />,
    );

    const input = getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.click(getByText('香蕉 Banana'));
    expect(handleSelect).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '不存在的词' } });
    expect(getByText('自定义空提示')).toBeDefined();

    // notFoundContent={null} 时不展示空面板
    rerender(
      <AutoComplete
        options={BASIC_OPTIONS}
        notFoundContent={null}
        getPopupContainer={false}
        onSelect={handleSelect}
      />,
    );
    expect(queryByRole('listbox')).toBeNull();
  });

  it('should ignore keyboard and focus when disabled', () => {
    const handleOpen = vi.fn();
    const { getByRole, queryByRole } = render(
      <AutoComplete
        disabled
        options={BASIC_OPTIONS}
        getPopupContainer={false}
        onDropdownVisibleChange={handleOpen}
      />,
    );

    const input = getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(handleOpen).not.toHaveBeenCalled();
    expect(queryByRole('listbox')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not crash on invalid options or value input', () => {
    expect(() =>
      render(
        <AutoComplete
          value={undefined as never}
          options={null as unknown as AutoCompleteOptionItem[]}
          getPopupContainer={false}
        />,
      ),
    ).not.toThrow();
  });
});
