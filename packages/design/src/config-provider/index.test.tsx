import { describe, it, expect, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConfigProvider, useConfig, useComponentSize } from './index';
import { useTheme } from '../theme';
import { enUS, zhCN } from '../locale';
import { Button } from '../button';
import { Input } from '../input';
import { Empty } from '../empty';

function ConfigProbe() {
  const config = useConfig();
  const size = useComponentSize();
  const { toggleMode } = useTheme();
  return (
    <div>
      <span data-testid="theme">{config.theme}</span>
      <span data-testid="palette">{config.palette}</span>
      <span data-testid="locale">{config.locale.locale}</span>
      <span data-testid="empty-desc">{config.locale.empty.description}</span>
      <span data-testid="size">{config.size ?? 'none'}</span>
      <span data-testid="hook-size">{size ?? 'none'}</span>
      <button type="button" onClick={toggleMode}>
        toggle-theme
      </button>
    </div>
  );
}

afterEach(() => {
  document.documentElement.removeAttribute('data-mode');
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-palette');
});

describe('ConfigProvider', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should provide default values when used outside ConfigProvider', () => {
    const { getByTestId } = render(<ConfigProbe />);
    expect(getByTestId('theme').textContent).toBe('light');
    expect(getByTestId('palette').textContent).toBe('violet');
    expect(getByTestId('locale').textContent).toBe('zh-CN');
    expect(getByTestId('empty-desc').textContent).toBe(zhCN.empty.description);
    expect(getByTestId('size').textContent).toBe('none');
    expect(getByTestId('hook-size').textContent).toBe('none');
  });

  it('should configure theme, palette, locale and size together', () => {
    const { getByTestId, container } = render(
      <ConfigProvider theme="dark" palette="ocean" locale={enUS} size="lg">
        <ConfigProbe />
        <Button>Save</Button>
        <Input defaultValue="hello" />
        <Empty />
      </ConfigProvider>,
    );

    expect(getByTestId('theme').textContent).toBe('dark');
    expect(getByTestId('palette').textContent).toBe('ocean');
    expect(getByTestId('locale').textContent).toBe('en-US');
    expect(getByTestId('size').textContent).toBe('lg');
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.documentElement.getAttribute('data-palette')).toBe('ocean');
    expect(
      container.querySelector('.aura-empty-description')?.textContent,
    ).toBe('No Data');
    expect(container.querySelector('.aura-btn-lg')).not.toBeNull();
    expect(container.querySelector('.aura-input-lg')).not.toBeNull();
  });

  it('should allow component-level size prop to override ConfigProvider size', () => {
    const { container } = render(
      <ConfigProvider size="lg">
        <Button size="sm">Small</Button>
        <Input size="sm" />
      </ConfigProvider>,
    );
    expect(container.querySelector('.aura-btn-sm')).not.toBeNull();
    expect(container.querySelector('.aura-input-sm')).not.toBeNull();
  });

  it('should support uncontrolled defaultTheme and defaultPalette with toggleMode', () => {
    const { getByTestId, getByText } = render(
      <ConfigProvider defaultTheme="light" defaultPalette="sunset">
        <ConfigProbe />
      </ConfigProvider>,
    );

    expect(getByTestId('theme').textContent).toBe('light');
    expect(getByTestId('palette').textContent).toBe('sunset');
    fireEvent.click(getByText('toggle-theme'));
    expect(getByTestId('theme').textContent).toBe('dark');
  });

  it('should support defaultMode and prioritize it over defaultTheme', () => {
    const { getByTestId, getByText } = render(
      <ConfigProvider defaultMode="dark" defaultTheme="light">
        <ConfigProbe />
      </ConfigProvider>,
    );

    expect(getByTestId('theme').textContent).toBe('dark');
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    fireEvent.click(getByText('toggle-theme'));
    expect(getByTestId('theme').textContent).toBe('light');
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
  });

  it('should isolate nested ConfigProvider when only defaultMode is provided', () => {
    const { getByTestId, container } = render(
      <ConfigProvider defaultMode="light" defaultPalette="violet">
        <ConfigProvider defaultMode="dark">
          <ConfigProbe />
        </ConfigProvider>
      </ConfigProvider>,
    );

    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
    expect(getByTestId('theme').textContent).toBe('dark');
    const scopeEl = container.querySelector('.aura-theme-scope');
    expect(scopeEl?.getAttribute('data-mode')).toBe('dark');
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support nested partial overrides without resetting parent theme or size', () => {
    const { getByTestId } = render(
      <ConfigProvider theme="dark" palette="ocean" size="sm" locale={enUS}>
        <ConfigProvider locale={{ empty: { description: 'Nothing here' } }}>
          <ConfigProbe />
        </ConfigProvider>
      </ConfigProvider>,
    );

    expect(getByTestId('theme').textContent).toBe('dark');
    expect(getByTestId('palette').textContent).toBe('ocean');
    expect(getByTestId('size').textContent).toBe('sm');
    expect(getByTestId('locale').textContent).toBe('en-US');
    expect(getByTestId('empty-desc').textContent).toBe('Nothing here');
  });

  it('should allow nested ConfigProvider to override palette while preserving parent mode and documentElement', () => {
    const { getByTestId, container } = render(
      <ConfigProvider theme="dark" palette="violet">
        <ConfigProvider palette="sunset" size="lg">
          <ConfigProbe />
        </ConfigProvider>
      </ConfigProvider>,
    );

    expect(getByTestId('theme').textContent).toBe('dark');
    expect(getByTestId('palette').textContent).toBe('sunset');
    expect(getByTestId('size').textContent).toBe('lg');
    expect(document.documentElement.getAttribute('data-palette')).toBe(
      'violet',
    );
    const scopeEl = container.querySelector('.aura-theme-scope');
    expect(scopeEl?.getAttribute('data-palette')).toBe('sunset');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should safely handle empty locale override and standalone components', () => {
    const { container } = render(
      <ConfigProvider locale={{}}>
        <Button>Standalone</Button>
      </ConfigProvider>,
    );
    expect(container.querySelector('.aura-btn-md')).not.toBeNull();
  });
});
