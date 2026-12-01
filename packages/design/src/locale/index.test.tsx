import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { LocaleProvider, useLocale, zhCN, enUS } from './index';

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
});
