import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';
import { ConfigProvider } from '../config-provider';
import { List, ListItem, ListItemMeta } from './index';

describe('List', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('renders dataSource with header, footer, loadMore, Meta and actions', () => {
    const ref = createRef<HTMLDivElement>();
    const data = [
      { id: 'u1', title: '条目一', desc: '描述一' },
      { id: 'u2', title: '条目二', desc: '描述二' },
    ];

    const { container, getByText } = render(
      <List
        ref={ref}
        bordered
        header="列表头部"
        footer="列表底部"
        loadMore={<button type="button">加载更多</button>}
        rowKey="id"
        dataSource={data}
        className="custom-list"
        renderItem={(item) => (
          <List.Item
            actions={[<span key="a">编辑</span>, <span key="b">删除</span>]}
          >
            <List.Item.Meta
              avatar={<span>头</span>}
              title={item.title}
              description={item.desc}
            />
          </List.Item>
        )}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(
      container.firstElementChild?.classList.contains('aura-list-bordered'),
    ).toBe(true);
    expect(container.firstElementChild?.classList.contains('custom-list')).toBe(
      true,
    );
    expect(getByText('列表头部')).toBeDefined();
    expect(getByText('列表底部')).toBeDefined();
    expect(getByText('加载更多')).toBeDefined();
    expect(getByText('条目一')).toBeDefined();
    expect(getByText('描述二')).toBeDefined();
    expect(
      container.querySelectorAll('.aura-list-item-action-item'),
    ).toHaveLength(4);
  });

  it('supports vertical itemLayout, extra, ConfigProvider size inheritance and children mode', () => {
    const { container, getByText } = render(
      <ConfigProvider size="sm">
        <List itemLayout="vertical" split={false}>
          <ListItem
            actions={[<span key="1">收藏</span>]}
            extra={<div>封面图</div>}
          >
            <ListItemMeta title="竖排标题" />
            <p>竖排正文</p>
          </ListItem>
        </List>
      </ConfigProvider>,
    );

    const root = container.querySelector('.aura-list') as HTMLElement;
    expect(root.classList.contains('aura-list-sm')).toBe(true);
    expect(root.classList.contains('aura-list-vertical')).toBe(true);
    expect(root.classList.contains('aura-list-split')).toBe(false);
    expect(getByText('竖排标题')).toBeDefined();
    expect(getByText('封面图')).toBeDefined();
    expect(getByText('收藏')).toBeDefined();
  });

  it('supports client pagination, position top/both and server-side pagination', () => {
    const onChange = vi.fn();
    const items = Array.from({ length: 12 }, (_, i) => ({
      key: `k-${i + 1}`,
      name: `记录 ${i + 1}`,
    }));

    const { container, queryByText, rerender } = render(
      <List
        dataSource={items}
        pagination={{
          defaultPageSize: 5,
          position: 'both',
          align: 'center',
          onChange,
        }}
        renderItem={(item) => <List.Item>{item.name}</List.Item>}
      />,
    );

    expect(container.querySelectorAll('.aura-list-pagination')).toHaveLength(2);
    expect(queryByText('记录 1')).not.toBeNull();
    expect(queryByText('记录 6')).toBeNull();

    // 翻到第 2 页
    const page2Buttons = screen.getAllByRole('button', { name: '第 2 页' });
    fireEvent.click(page2Buttons[0]);
    expect(onChange).toHaveBeenCalledWith(2, 5);
    expect(queryByText('记录 6')).not.toBeNull();
    expect(queryByText('记录 1')).toBeNull();

    // 服务端分页（total 大于当前 dataSource 长度时，不应切片）
    rerender(
      <List
        dataSource={items.slice(0, 3)}
        pagination={{
          current: 2,
          pageSize: 3,
          total: 30,
          position: 'top',
          align: 'start',
        }}
        renderItem={(item) => <List.Item>{item.name}</List.Item>}
      />,
    );
    expect(
      container.querySelectorAll('.aura-list-pagination-top'),
    ).toHaveLength(1);
    expect(queryByText('记录 1')).not.toBeNull();
    expect(queryByText('记录 3')).not.toBeNull();
  });

  it('supports grid layout with numeric and tuple gutter and loading SpinProps', () => {
    const { container, rerender } = render(
      <List
        grid={{ gutter: [12, 16], column: 4 }}
        loading={{ spinning: true, tip: '加载列表中' }}
        rowKey={(_, idx) => `row-${idx}`}
        dataSource={['A', 'B', 'C', 'D']}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />,
    );

    const ul = container.querySelector('.aura-list-grid-items') as HTMLElement;
    expect(ul.style.gridTemplateColumns).toMatch(
      /^repeat\(4, minmax\(0(?:px)?, 1fr\)\)$/,
    );
    expect(ul.style.columnGap).toBe('12px');
    expect(ul.style.rowGap).toBe('16px');
    expect(screen.getByText('加载列表中')).toBeDefined();

    rerender(
      <List
        grid={{ gutter: 8, column: 2 }}
        loading
        dataSource={['A', 'B']}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />,
    );
    const ul2 = container.querySelector('.aura-list-grid-items') as HTMLElement;
    expect(ul2.style.columnGap).toBe('8px');
    expect(ul2.style.rowGap).toBe('8px');
  });

  it('supports virtual scrolling with requestAnimationFrame throttling', () => {
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 101;
    });
    const cancelSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    const bigData = Array.from({ length: 100 }, (_, i) => `行-${i}`);
    const { container, queryByText, unmount } = render(
      <List
        dataSource={bigData}
        virtual={{ height: 200, itemHeight: 40, overscan: 2 }}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />,
    );

    // 仅渲染视口 + overscan 切片，不渲染末尾项
    expect(queryByText('行-0')).not.toBeNull();
    expect(queryByText('行-90')).toBeNull();

    const scrollBox = container.querySelector(
      '.aura-list-virtual-container',
    ) as HTMLDivElement;

    // 触发高频连续滚动，按帧合并
    scrollBox.scrollTop = 1600;
    fireEvent.scroll(scrollBox);
    scrollBox.scrollTop = 2000;
    fireEvent.scroll(scrollBox);
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);

    act(() => {
      rafCallback?.(16);
    });

    expect(queryByText('行-50')).not.toBeNull();
    expect(queryByText('行-0')).toBeNull();

    // 再次滚动后卸载，验证取消未执行 rAF
    scrollBox.scrollTop = 2400;
    fireEvent.scroll(scrollBox);
    unmount();
    expect(cancelSpy).toHaveBeenCalledWith(101);
  });

  // ── 边界 ──────────────────────────────────────────
  it('renders default locale empty state and custom emptyText', () => {
    const { getByText, rerender } = render(<List dataSource={[]} />);
    expect(getByText('暂无数据')).toBeDefined();

    rerender(<List dataSource={[]} locale={{ emptyText: '没有匹配的记录' }} />);
    expect(getByText('没有匹配的记录')).toBeDefined();

    rerender(
      <List
        dataSource={[]}
        locale={{ emptyText: <div data-testid="custom-empty">空空如也</div> }}
      />,
    );
    expect(screen.getByTestId('custom-empty')).toBeDefined();
  });

  // ── 异常 ──────────────────────────────────────────
  it('handles invalid grid/virtual/dataSource inputs safely without throwing', () => {
    expect(() =>
      render(
        <List
          dataSource={undefined}
          grid={{ column: 0, gutter: Number.NaN }}
          virtual={{ height: -10, itemHeight: 0 }}
        />,
      ),
    ).not.toThrow();
  });
});
