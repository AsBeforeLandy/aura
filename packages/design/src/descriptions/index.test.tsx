import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React, { createRef } from 'react';
import { ConfigProvider } from '../config-provider';
import { Descriptions, DescriptionsItem } from './index';

describe('Descriptions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('should render data-driven items with title, extra and semantic table', () => {
    const { container, getByText } = render(
      <Descriptions
        title="用户信息"
        extra={<button type="button">编辑</button>}
        items={[
          { key: 'name', label: '姓名', children: '林语' },
          { key: 'role', label: '角色', children: '系统架构师' },
          { key: 'city', label: '城市', children: '杭州' },
        ]}
      />,
    );

    expect(getByText('用户信息')).toBeDefined();
    expect(getByText('编辑')).toBeDefined();
    expect(getByText('姓名')).toBeDefined();
    expect(getByText('林语')).toBeDefined();
    expect(getByText('系统架构师')).toBeDefined();
    expect(container.querySelector('table')).not.toBeNull();
    expect(
      getByText('姓名').classList.contains(
        'aura-descriptions-item-label-colon',
      ),
    ).toBe(true);
  });

  it('should support declarative Descriptions.Item children mode', () => {
    const { getByText } = render(
      <Descriptions title="订单详情" column={2}>
        <Descriptions.Item label="订单号">ORD-2026001</Descriptions.Item>
        <DescriptionsItem label="状态">已发货</DescriptionsItem>
        <Descriptions.Item label="备注" span={2}>
          请优先派送
        </Descriptions.Item>
      </Descriptions>,
    );

    expect(getByText('订单号')).toBeDefined();
    expect(getByText('ORD-2026001')).toBeDefined();
    expect(getByText('已发货')).toBeDefined();
    expect(getByText('请优先派送')).toBeDefined();
  });

  it('should support bordered mode, vertical layout and colon control', () => {
    const { container, rerender } = render(
      <Descriptions
        bordered
        column={2}
        items={[
          { key: '1', label: '产品名', children: 'Aura Design' },
          { key: '2', label: '版本', children: 'v2.0' },
          {
            key: '3',
            label: '说明',
            children: '企业级设计系统',
            span: 'filled',
          },
        ]}
      />,
    );

    const root = container.firstChild as HTMLDivElement;
    expect(root.classList.contains('aura-descriptions-bordered')).toBe(true);
    const ths = container.querySelectorAll('th');
    expect(ths.length).toBe(3);
    // bordered 默认不带冒号
    expect(
      ths[0].classList.contains('aura-descriptions-item-label-colon'),
    ).toBe(false);
    // filled 占满整行（2 列 * 2 - 1 = 3）
    const tds = container.querySelectorAll('td');
    expect(tds[2].getAttribute('colspan')).toBe('3');

    rerender(
      <Descriptions
        layout="vertical"
        colon={false}
        column={2}
        items={[
          { key: '1', label: '字段一', children: '值一' },
          { key: '2', label: '字段二', children: '值二' },
        ]}
      />,
    );
    expect(root.classList.contains('aura-descriptions-vertical')).toBe(true);
    // 垂直布局单逻辑行渲染为 2 个 tr（label 行 + content 行）
    expect(container.querySelectorAll('tbody tr').length).toBe(2);
    expect(
      container
        .querySelector('th')
        ?.classList.contains('aura-descriptions-item-label-colon'),
    ).toBe(false);
  });

  it('should inherit size from ConfigProvider and allow prop override', () => {
    const { container, rerender } = render(
      <ConfigProvider size="sm">
        <Descriptions items={[{ key: '1', label: 'A', children: '1' }]} />
      </ConfigProvider>,
    );

    expect(
      container
        .querySelector('.aura-descriptions')
        ?.classList.contains('aura-descriptions-sm'),
    ).toBe(true);

    rerender(
      <ConfigProvider size="sm">
        <Descriptions
          size="lg"
          items={[{ key: '1', label: 'A', children: '1' }]}
        />
      </ConfigProvider>,
    );
    expect(
      container
        .querySelector('.aura-descriptions')
        ?.classList.contains('aura-descriptions-lg'),
    ).toBe(true);
  });

  it('should forward ref and merge custom className, style, labelStyle and contentStyle', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText } = render(
      <Descriptions
        ref={ref}
        className="custom-desc"
        style={{ marginTop: 12 }}
        labelStyle={{ fontWeight: 600 }}
        contentStyle={{ letterSpacing: '1px' }}
        items={[
          {
            key: 'k1',
            label: '标签',
            children: '内容值',
            contentStyle: { fontWeight: 700 },
          },
        ]}
      />,
    );

    expect(ref.current?.classList.contains('custom-desc')).toBe(true);
    expect(ref.current?.style.marginTop).toBe('12px');
    expect(getByText('标签').style.fontWeight).toBe('600');
    expect(getByText('内容值').style.fontWeight).toBe('700');
  });

  it('should resolve responsive column object via matchMedia', () => {
    const originalMatchMedia = window.matchMedia;
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches:
          query === '(min-width: 768px)' || query === '(min-width: 576px)',
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(
      <Descriptions
        column={{ xs: 1, sm: 2, md: 2, lg: 4 }}
        items={[
          { key: '1', label: '一', children: '1' },
          { key: '2', label: '二', children: '2' },
          { key: '3', label: '三', children: '3' },
          { key: '4', label: '四', children: '4' },
        ]}
      />,
    );

    // 命中 md=2，4 项应排成 2 行
    expect(container.querySelectorAll('tbody tr').length).toBe(2);

    vi.stubGlobal('matchMedia', originalMatchMedia);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should wrap row and pad remaining columns when item span exceeds remaining space', () => {
    const { container } = render(
      <Descriptions
        column={3}
        items={[
          { key: '1', label: 'A', children: '1', span: 2 },
          { key: '2', label: 'B', children: '2', span: 2 },
          { key: '3', label: 'C', children: '3', span: 5 },
        ]}
      />,
    );

    const rows = container.querySelectorAll('tbody tr');
    expect(rows.length).toBe(3);
    // 第一行只有 A（原 span 2 + 补齐 1 = 3）
    expect(rows[0].querySelector('td')?.getAttribute('colspan')).toBe('3');
    // 第二行 B（原 span 2 + 补齐 1 = 3）
    expect(rows[1].querySelector('td')?.getAttribute('colspan')).toBe('3');
    // 第三行 C 超限钳制为 3
    expect(rows[2].querySelector('td')?.getAttribute('colspan')).toBe('3');
  });

  it('should handle empty items and items without label cleanly', () => {
    const { container, rerender } = render(<Descriptions items={[]} />);
    expect(container.querySelectorAll('tbody tr').length).toBe(0);

    rerender(
      <Descriptions
        bordered
        column={2}
        items={[{ key: 'only-content', children: '无标签内容' }]}
      />,
    );
    expect(container.querySelectorAll('th').length).toBe(0);
    expect(container.querySelector('td')?.getAttribute('colspan')).toBe('4');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not crash on invalid column or span values', () => {
    expect(() =>
      render(
        <Descriptions
          column={0}
          items={[
            {
              key: 'bad',
              label: '异常',
              children: '安全兜底',
              span: Number.NaN,
            },
          ]}
        />,
      ),
    ).not.toThrow();
  });
});
