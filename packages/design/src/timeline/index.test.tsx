import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import React, { createRef } from 'react';
import { Timeline, TimelineItem } from './index';

describe('Timeline', () => {
  // ── 正常 ──────────────────────────────────────────
  it('renders semantic ol/li list in items mode with preset and custom colors', () => {
    const ref = createRef<HTMLOListElement>();
    const { container, getByText } = render(
      <Timeline
        ref={ref}
        className="custom-timeline"
        items={[
          { key: 'a', color: 'primary', children: '步骤一' },
          { key: 'b', color: 'success', children: '步骤二' },
          { key: 'c', color: 'warning', children: '步骤三' },
          { key: 'd', color: 'error', children: '步骤四' },
          { key: 'e', color: 'gray', children: '步骤五' },
          { key: 'f', color: 'rebeccapurple', children: '步骤六' },
        ]}
      />,
    );

    expect(ref.current).toBeInstanceOf(HTMLOListElement);
    expect(
      container.firstElementChild?.classList.contains('custom-timeline'),
    ).toBe(true);
    expect(getByText('步骤一')).toBeDefined();
    expect(getByText('步骤六')).toBeDefined();

    const heads = container.querySelectorAll('.aura-timeline-item-head');
    expect(heads).toHaveLength(6);
    expect(heads[0].classList.contains('aura-timeline-item-head-primary')).toBe(
      true,
    );
    expect(heads[1].classList.contains('aura-timeline-item-head-success')).toBe(
      true,
    );
    expect(heads[2].classList.contains('aura-timeline-item-head-warning')).toBe(
      true,
    );
    expect(heads[3].classList.contains('aura-timeline-item-head-error')).toBe(
      true,
    );
    expect(heads[4].classList.contains('aura-timeline-item-head-gray')).toBe(
      true,
    );
    expect((heads[5] as HTMLElement).style.borderColor).toBe('rebeccapurple');
  });

  it('supports declarative Timeline.Item children, custom dot and alternate/right modes', () => {
    const { container, getByTestId, rerender } = render(
      <Timeline mode="alternate">
        <Timeline.Item dot={<span data-testid="custom-dot">*</span>}>
          节点 A
        </Timeline.Item>
        <Timeline.Item position="left">节点 B</Timeline.Item>
        <Timeline.Item>节点 C</Timeline.Item>
      </Timeline>,
    );

    expect(
      container.firstElementChild?.classList.contains(
        'aura-timeline-alternate',
      ),
    ).toBe(true);
    expect(getByTestId('custom-dot')).toBeDefined();

    const listItems = container.querySelectorAll('li');
    expect(listItems[0].classList.contains('aura-timeline-item-left')).toBe(
      true,
    );
    expect(listItems[1].classList.contains('aura-timeline-item-left')).toBe(
      true,
    );
    expect(listItems[2].classList.contains('aura-timeline-item-left')).toBe(
      true,
    );

    rerender(
      <Timeline mode="right">
        <Timeline.Item>右侧节点</Timeline.Item>
      </Timeline>,
    );
    expect(
      container.firstElementChild?.classList.contains('aura-timeline-right'),
    ).toBe(true);
  });

  it('supports labels, pending node, pendingDot and reverse ordering', () => {
    const { container, rerender } = render(
      <Timeline
        pending="加载中..."
        pendingDot={<span data-testid="p-dot">...</span>}
        items={[
          { key: '1', label: '10:00', children: '第一条' },
          { key: '2', label: '11:00', children: '第二条' },
        ]}
      />,
    );

    expect(
      container.firstElementChild?.classList.contains('aura-timeline-label'),
    ).toBe(true);
    const itemsBefore = Array.from(container.querySelectorAll('li')).map(
      (li) => li.textContent,
    );
    expect(itemsBefore[0]).toContain('第一条');
    expect(itemsBefore[2]).toContain('加载中...');

    rerender(
      <Timeline
        pending
        reverse
        items={[
          { key: '1', label: '10:00', children: '第一条' },
          { key: '2', label: '11:00', children: '第二条' },
        ]}
      />,
    );

    const itemsAfter = Array.from(container.querySelectorAll('li'));
    expect(itemsAfter[0].classList.contains('aura-timeline-item-pending')).toBe(
      true,
    );
    expect(itemsAfter[1].textContent).toContain('第二条');
    expect(itemsAfter[2].textContent).toContain('第一条');
  });

  // ── 边界 ──────────────────────────────────────────
  it('renders standalone TimelineItem and handles empty items/children', () => {
    const { container, rerender } = render(
      <ol>
        <TimelineItem color="teal" label="独立标签" dot={<span>D</span>}>
          独立节点
        </TimelineItem>
      </ol>,
    );
    expect(container.textContent).toContain('独立标签');
    expect(container.textContent).toContain('独立节点');

    rerender(<Timeline items={[]} />);
    expect(container.querySelectorAll('li')).toHaveLength(0);
  });

  // ── 异常 ──────────────────────────────────────────
  it('ignores non-element children safely without crashing', () => {
    const { container } = render(
      <Timeline>
        {null}
        {false}
        {'plain text'}
        <Timeline.Item>有效节点</Timeline.Item>
      </Timeline>,
    );
    expect(container.querySelectorAll('li')).toHaveLength(1);
    expect(container.textContent).toContain('有效节点');
  });
});
