import { describe, it, expect } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { LocaleProvider, useLocale, zhCN, enUS } from './index';
import { Pagination } from '../pagination';
import { Empty } from '../empty';
import { Popconfirm } from '../popconfirm';
import { Upload } from '../upload';
import { Select } from '../select';
import { Form } from '../form';
import { Input } from '../input';
import { Result } from '../result';
import { InputNumber } from '../input-number';
import { Alert } from '../alert';
import { Tag } from '../tag';
import { Spin } from '../spin';
import { Table } from '../table';
import { DatePicker } from '../date-picker';

function LocaleProbe() {
  const locale = useLocale();
  return (
    <div>
      <span data-testid="code">{locale.locale}</span>
      <span data-testid="common-ok">{locale.common.okText}</span>
      <span data-testid="modal-ok">{locale.modal.okText}</span>
      <span data-testid="modal-cancel">{locale.modal.cancelText}</span>
      <span data-testid="modal-close">{locale.modal.closeAriaLabel}</span>
      <span data-testid="drawer-close">{locale.drawer.closeAriaLabel}</span>
      <span data-testid="empty-desc">{locale.empty.description}</span>
      <span data-testid="popconfirm-ok">{locale.popconfirm.okText}</span>
      <span data-testid="pagination-prev">{locale.pagination.prev}</span>
    </div>
  );
}

describe('LocaleProvider & useLocale', () => {
  it('should fallback to zhCN by default when no provider is present', () => {
    const { getByTestId } = render(<LocaleProbe />);
    expect(getByTestId('code').textContent).toBe('zh-CN');
    expect(getByTestId('common-ok').textContent).toBe(zhCN.common.okText);
    expect(getByTestId('modal-ok').textContent).toBe('确定');
    expect(getByTestId('drawer-close').textContent).toBe('关闭抽屉');
    expect(getByTestId('empty-desc').textContent).toBe('暂无数据');
    expect(getByTestId('popconfirm-ok').textContent).toBe('确定');
    expect(getByTestId('pagination-prev').textContent).toBe('上一页');
  });

  it('should switch to enUS when full locale is provided', () => {
    const { getByTestId } = render(
      <LocaleProvider locale={enUS}>
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(getByTestId('code').textContent).toBe('en-US');
    expect(getByTestId('common-ok').textContent).toBe('OK');
    expect(getByTestId('modal-ok').textContent).toBe('OK');
    expect(getByTestId('modal-cancel').textContent).toBe('Cancel');
    expect(getByTestId('modal-close').textContent).toBe('Close dialog');
    expect(getByTestId('drawer-close').textContent).toBe('Close drawer');
    expect(getByTestId('empty-desc').textContent).toBe('No Data');
    expect(getByTestId('popconfirm-ok').textContent).toBe('OK');
    expect(getByTestId('pagination-prev').textContent).toBe('Previous');
  });

  it('should support partial override and fallback omitted keys to zhCN', () => {
    const { getByTestId } = render(
      <LocaleProvider
        locale={{
          modal: { okText: '提交' },
          empty: { description: '空空如也' },
        }}
      >
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(getByTestId('code').textContent).toBe('zh-CN');
    expect(getByTestId('modal-ok').textContent).toBe('提交');
    expect(getByTestId('modal-cancel').textContent).toBe('取消');
    expect(getByTestId('empty-desc').textContent).toBe('空空如也');
    expect(getByTestId('drawer-close').textContent).toBe('关闭抽屉');
  });

  it('should support nested LocaleProvider partial overrides', () => {
    const { getByTestId } = render(
      <LocaleProvider locale={enUS}>
        <LocaleProvider
          locale={{
            common: { okText: 'Confirm' },
            modal: { okText: 'Save Changes' },
            drawer: { closeAriaLabel: 'Dismiss drawer' },
            popconfirm: { okText: 'Yes' },
            pagination: { prev: 'Back' },
          }}
        >
          <LocaleProbe />
        </LocaleProvider>
      </LocaleProvider>,
    );
    expect(getByTestId('code').textContent).toBe('en-US');
    expect(getByTestId('common-ok').textContent).toBe('Confirm');
    expect(getByTestId('modal-ok').textContent).toBe('Save Changes');
    expect(getByTestId('modal-cancel').textContent).toBe('Cancel');
    expect(getByTestId('drawer-close').textContent).toBe('Dismiss drawer');
    expect(getByTestId('empty-desc').textContent).toBe('No Data');
    expect(getByTestId('popconfirm-ok').textContent).toBe('Yes');
    expect(getByTestId('pagination-prev').textContent).toBe('Back');
  });

  it('should keep parent locale when override is omitted', () => {
    const { getByTestId } = render(
      <LocaleProvider locale={enUS}>
        <LocaleProvider>
          <LocaleProbe />
        </LocaleProvider>
      </LocaleProvider>,
    );
    expect(getByTestId('code').textContent).toBe('en-US');
    expect(getByTestId('modal-ok').textContent).toBe('OK');
  });

  it('should support partial override for nested form.validateMessages and result.titles', () => {
    function NestedProbe() {
      const locale = useLocale();
      return (
        <div>
          <span data-testid="form-req">
            {locale.form.validateMessages.required}
          </span>
          <span data-testid="form-pat">
            {locale.form.validateMessages.pattern}
          </span>
          <span data-testid="result-404">{locale.result.titles['404']}</span>
          <span data-testid="result-aria">
            {locale.result.statusAriaLabel['404']}
          </span>
        </div>
      );
    }

    const { getByTestId } = render(
      <LocaleProvider locale={enUS}>
        <LocaleProvider
          locale={{
            form: { validateMessages: { required: 'Required field!' } },
            result: { titles: { '404': 'Missing page' } },
          }}
        >
          <NestedProbe />
        </LocaleProvider>
      </LocaleProvider>,
    );

    expect(getByTestId('form-req').textContent).toBe('Required field!');
    expect(getByTestId('form-pat').textContent).toBe('Invalid format');
    expect(getByTestId('result-404').textContent).toBe('Missing page');
    expect(getByTestId('result-aria').textContent).toBe('Not Found');
  });
});

describe('LocaleProvider full component i18n integration (enUS)', () => {
  it('should localize Pagination text and aria-labels', () => {
    const { getByRole, getByText } = render(
      <LocaleProvider locale={enUS}>
        <Pagination current={2} total={100} showSizeChanger showQuickJumper />
      </LocaleProvider>,
    );

    expect(getByRole('navigation', { name: 'Pagination' })).toBeDefined();
    expect(getByRole('button', { name: 'Previous' })).toBeDefined();
    expect(getByRole('button', { name: 'Next' })).toBeDefined();
    expect(getByRole('button', { name: 'Page 2' })).toBeDefined();
    expect(getByRole('combobox', { name: 'Items per page' })).toBeDefined();
    expect(getByText('10 / page')).toBeDefined();
    expect(getByText('Go to')).toBeDefined();
    expect(getByText('Page')).toBeDefined();
    expect(getByRole('textbox', { name: 'Go to page' })).toBeDefined();
  });

  it('should localize Empty and Empty.Preset while keeping explicit prop precedence', () => {
    const { getByText } = render(
      <LocaleProvider locale={enUS}>
        <Empty />
        <Empty description="Custom Empty" />
        <Empty.Preset type="noResult" />
        <Empty.Preset type="404" />
      </LocaleProvider>,
    );

    expect(getByText('No Data')).toBeDefined();
    expect(getByText('Custom Empty')).toBeDefined();
    expect(getByText('No matching results')).toBeDefined();
    expect(
      getByText('Sorry, the page you visited does not exist'),
    ).toBeDefined();
  });

  it('should localize Popconfirm default buttons and respect explicit overrides', () => {
    const { getByText, getAllByText } = render(
      <LocaleProvider locale={enUS}>
        <Popconfirm title="Delete item?">
          <button type="button">TriggerDefault</button>
        </Popconfirm>
        <Popconfirm title="Custom?" okText="Proceed" cancelText="Back">
          <button type="button">TriggerCustom</button>
        </Popconfirm>
      </LocaleProvider>,
    );

    fireEvent.click(getByText('TriggerDefault'));
    expect(getByText('OK')).toBeDefined();
    expect(getByText('Cancel')).toBeDefined();

    fireEvent.click(getByText('TriggerCustom'));
    expect(getAllByText('Proceed').length).toBe(1);
    expect(getAllByText('Back').length).toBe(1);
  });

  it('should localize Upload and Upload.Dragger texts and aria-labels', () => {
    const { getByRole, getByText } = render(
      <LocaleProvider locale={enUS}>
        <Upload
          defaultFileList={[{ uid: '1', name: 'report.pdf', status: 'done' }]}
        />
        <Upload.Dragger />
      </LocaleProvider>,
    );

    expect(
      getByRole('button', { name: 'Select files to upload' }),
    ).toBeDefined();
    expect(getByText('Click to Upload')).toBeDefined();
    expect(getByRole('button', { name: 'Remove report.pdf' })).toBeDefined();
    expect(
      getByRole('button', { name: 'Drag files here to upload' }),
    ).toBeDefined();
    expect(getByText('Drag files to this area to upload')).toBeDefined();
    expect(getByText('Support for a single or bulk upload')).toBeDefined();
  });

  it('should localize Select placeholder, empty, loading and clear aria-label', () => {
    const { getByText, getByRole, container, rerender } = render(
      <LocaleProvider locale={enUS}>
        <Select options={[]} aria-label="Empty select" />
      </LocaleProvider>,
    );

    expect(getByText('Please select')).toBeDefined();
    fireEvent.click(getByRole('combobox', { name: 'Empty select' }));
    expect(getByText('No matching options')).toBeDefined();

    rerender(
      <LocaleProvider locale={enUS}>
        <Select options={[]} loading aria-label="Loading select" />
      </LocaleProvider>,
    );
    expect(getByText('Loading...')).toBeDefined();

    rerender(
      <LocaleProvider locale={enUS}>
        <Select
          options={[
            { label: 'One', value: '1' },
            { label: 'Two', value: '2' },
          ]}
          multiple
          maxTagCount={1}
          value={['1', '2']}
          clearable
          aria-label="Multi select"
        />
      </LocaleProvider>,
    );
    expect(
      container.querySelector('.aura-select-clear')?.getAttribute('aria-label'),
    ).toBe('Clear');
    expect(container.querySelector('[title="1 more items"]')).not.toBeNull();
  });

  it('should localize Input clear, password toggle, search, InputNumber, Result, Alert, Tag and Spin', () => {
    const { getByRole, getByText, container } = render(
      <LocaleProvider locale={enUS}>
        <Input allowClear defaultValue="abc" aria-label="text" />
        <Input.Password defaultValue="secret" aria-label="pwd" />
        <Input.Search aria-label="query" />
        <InputNumber defaultValue={1} aria-label="qty" />
        <Result variant="404" />
        <Alert closable>Notice</Alert>
        <Tag closable>Badge</Tag>
        <Spin />
      </LocaleProvider>,
    );

    expect(getByRole('button', { name: 'Clear' })).toBeDefined();
    const pwdToggle = getByRole('button', { name: 'Show password' });
    fireEvent.click(pwdToggle);
    expect(getByRole('button', { name: 'Hide password' })).toBeDefined();
    expect(getByRole('button', { name: 'Search' })).toBeDefined();
    expect(getByRole('button', { name: 'Increase value' })).toBeDefined();
    expect(getByRole('button', { name: 'Decrease value' })).toBeDefined();
    expect(getByRole('status', { name: 'Not Found' })).toBeDefined();
    expect(
      getByText('Sorry, the page you visited does not exist'),
    ).toBeDefined();
    expect(
      container.querySelector('.aura-alert-close')?.getAttribute('aria-label'),
    ).toBe('Close');
    expect(
      container.querySelector('.aura-tag-close')?.getAttribute('aria-label'),
    ).toBe('Close');
    expect(getByRole('status', { name: 'Loading...' })).toBeDefined();
  });

  it('should localize Form default validation messages and optional mark', async () => {
    const { getByText, getByLabelText } = render(
      <LocaleProvider locale={enUS}>
        <Form requiredMark="optional">
          <Form.Item name="email" label="Email" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="code"
            label="Code"
            rules={[{ min: 4 }, { pattern: /^\d+$/ }]}
          >
            <Input />
          </Form.Item>
          <button type="submit">Submit</button>
        </Form>
      </LocaleProvider>,
    );

    expect(getByText('(optional)')).toBeDefined();
    fireEvent.change(getByLabelText(/Code/), { target: { value: 'ab' } });
    fireEvent.click(getByText('Submit'));

    await waitFor(() => {
      expect(getByText('This field is required')).toBeDefined();
      expect(getByText('Must be at least 4 characters')).toBeDefined();
      expect(getByText('Invalid format')).toBeDefined();
    });
  });

  it('should localize Table and DatePicker texts and aria-labels in enUS', () => {
    const { getByRole, getByText } = render(
      <LocaleProvider locale={enUS}>
        <Table
          columns={[
            { key: 'name', title: 'Name', dataIndex: 'name', sorter: true },
          ]}
          dataSource={[{ key: '1', name: 'Alice' }]}
          rowSelection={{}}
        />
        <Table
          columns={[{ key: 'name', title: 'Name', dataIndex: 'name' }]}
          dataSource={[]}
        />
        <DatePicker aria-label="Birth date" defaultValue="2026-05-10" />
      </LocaleProvider>,
    );

    expect(getByRole('button', { name: 'Name Sort ascending' })).toBeDefined();
    expect(getByRole('checkbox', { name: 'Select all rows' })).toBeDefined();
    expect(getByRole('checkbox', { name: 'Select row 1' })).toBeDefined();
    expect(getByText('No Data')).toBeDefined();

    const dateInput = getByRole('textbox', {
      name: 'Birth date',
    }) as HTMLInputElement;
    expect(dateInput.placeholder).toBe('Select date');
    fireEvent.click(dateInput);
    expect(getByRole('dialog', { name: 'Select date' })).toBeDefined();
    expect(getByRole('button', { name: 'Previous year' })).toBeDefined();
    expect(getByRole('button', { name: 'Next year' })).toBeDefined();
    expect(getByRole('button', { name: 'Previous month' })).toBeDefined();
    expect(getByRole('button', { name: 'Next month' })).toBeDefined();
    expect(getByRole('button', { name: 'Today' })).toBeDefined();
    expect(getByRole('button', { name: 'Clear date' })).toBeDefined();
  });
});
