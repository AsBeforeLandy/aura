import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React, { createRef } from 'react';
import { Row, Col } from './index';

describe('Grid (Row & Col)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── 正常 ──────────────────────────────────────────
  it('should render basic 24-column grid with default classes', () => {
    const { container, getByText } = render(
      <Row>
        <Col span={12}>左列</Col>
        <Col span={12}>右列</Col>
      </Row>,
    );

    const row = container.firstChild as HTMLDivElement;
    expect(row.classList.contains('aura-row')).toBe(true);
    expect(row.classList.contains('aura-row-no-wrap')).toBe(false);
    expect(getByText('左列').classList.contains('aura-col-12')).toBe(true);
    expect(getByText('右列').classList.contains('aura-col-12')).toBe(true);
  });

  it('should forward ref and merge custom className / style / HTML attributes', () => {
    const rowRef = createRef<HTMLDivElement>();
    const colRef = createRef<HTMLDivElement>();

    const { getByTestId } = render(
      <Row
        ref={rowRef}
        data-testid="grid-row"
        className="custom-row"
        style={{ background: 'transparent' }}
      >
        <Col
          ref={colRef}
          data-testid="grid-col"
          span={8}
          className="custom-col"
          style={{ minHeight: 40 }}
        >
          内容
        </Col>
      </Row>,
    );

    expect(rowRef.current).toBe(getByTestId('grid-row'));
    expect(colRef.current).toBe(getByTestId('grid-col'));
    expect(rowRef.current?.classList.contains('custom-row')).toBe(true);
    expect(colRef.current?.classList.contains('custom-col')).toBe(true);
    expect(colRef.current?.style.minHeight).toBe('40px');
  });

  it('should apply numeric and tuple gutter to Row and Col', () => {
    const { container, getByText, rerender } = render(
      <Row gutter={16}>
        <Col span={12}>A</Col>
        <Col span={12}>B</Col>
      </Row>,
    );

    const row = container.firstChild as HTMLDivElement;
    const colA = getByText('A');
    expect(row.style.marginLeft).toBe('-8px');
    expect(row.style.marginRight).toBe('-8px');
    expect(colA.style.paddingLeft).toBe('8px');
    expect(colA.style.paddingRight).toBe('8px');

    rerender(
      <Row gutter={[24, 12]}>
        <Col span={12}>A</Col>
        <Col span={12}>B</Col>
      </Row>,
    );
    expect(row.style.marginLeft).toBe('-12px');
    expect(row.style.rowGap).toBe('12px');
    expect(colA.style.paddingLeft).toBe('12px');
  });

  it('should support responsive object gutter via matchMedia', () => {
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

    const { container, getByText } = render(
      <Row gutter={{ xs: 8, sm: 16, md: 24, lg: 32 }}>
        <Col span={12}>响应式列</Col>
      </Row>,
    );

    const row = container.firstChild as HTMLDivElement;
    expect(row.style.marginLeft).toBe('-12px');
    expect(getByText('响应式列').style.paddingLeft).toBe('12px');

    vi.stubGlobal('matchMedia', originalMatchMedia);
  });

  it('should support align, justify and wrap=false', () => {
    const { container } = render(
      <Row align="middle" justify="space-between" wrap={false}>
        <Col span={6}>1</Col>
      </Row>,
    );
    const row = container.firstChild as HTMLDivElement;
    expect(row.classList.contains('aura-row-middle')).toBe(true);
    expect(row.classList.contains('aura-row-space-between')).toBe(true);
    expect(row.classList.contains('aura-row-no-wrap')).toBe(true);
  });

  it('should support offset, order, push, pull and flex on Col', () => {
    const { getByText } = render(
      <Row>
        <Col span={6} offset={2} order={3} push={4} pull={1}>
          偏移列
        </Col>
        <Col flex={2}>数字弹性</Col>
        <Col flex="120px">定宽弹性</Col>
        <Col flex="auto">自动弹性</Col>
        <Col flex="none">不可伸缩</Col>
        <Col flex="1 0 200px">复合弹性</Col>
      </Row>,
    );

    const offsetCol = getByText('偏移列');
    expect(offsetCol.classList.contains('aura-col-6')).toBe(true);
    expect(offsetCol.classList.contains('aura-col-offset-2')).toBe(true);
    expect(offsetCol.classList.contains('aura-col-order-3')).toBe(true);
    expect(offsetCol.classList.contains('aura-col-push-4')).toBe(true);
    expect(offsetCol.classList.contains('aura-col-pull-1')).toBe(true);

    expect(getByText('数字弹性').style.flex).toBe('2 2 auto');
    expect(getByText('定宽弹性').style.flex).toBe('0 0 120px');
    expect(getByText('自动弹性').style.flex).toBe('1 1 auto');
    expect(getByText('不可伸缩').style.flex).toBe('0 0 auto');
    expect(getByText('复合弹性').style.flex).toBe('1 0 200px');
  });

  it('should generate responsive breakpoint classes for number and object configs', () => {
    const { getByText } = render(
      <Row>
        <Col
          xs={24}
          sm={{ span: 12, offset: 2 }}
          md={{ span: 8, order: 1, push: 2, pull: 1 }}
          lg={6}
          xl={4}
          xxl={3}
        >
          全断点列
        </Col>
      </Row>,
    );

    const col = getByText('全断点列');
    expect(col.classList.contains('aura-col-xs-24')).toBe(true);
    expect(col.classList.contains('aura-col-sm-12')).toBe(true);
    expect(col.classList.contains('aura-col-sm-offset-2')).toBe(true);
    expect(col.classList.contains('aura-col-md-8')).toBe(true);
    expect(col.classList.contains('aura-col-md-order-1')).toBe(true);
    expect(col.classList.contains('aura-col-md-push-2')).toBe(true);
    expect(col.classList.contains('aura-col-md-pull-1')).toBe(true);
    expect(col.classList.contains('aura-col-lg-6')).toBe(true);
    expect(col.classList.contains('aura-col-xl-4')).toBe(true);
    expect(col.classList.contains('aura-col-xxl-3')).toBe(true);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should handle span=0, out-of-range span and large order safely', () => {
    const { getByText } = render(
      <Row gutter={0}>
        <Col span={0}>隐藏列</Col>
        <Col span={30}>超限列</Col>
        <Col span={-4} order={100}>
          负值列
        </Col>
      </Row>,
    );

    expect(getByText('隐藏列').classList.contains('aura-col-0')).toBe(true);
    expect(getByText('超限列').classList.contains('aura-col-24')).toBe(true);
    const negativeCol = getByText('负值列');
    expect(negativeCol.classList.contains('aura-col-0')).toBe(true);
    expect(negativeCol.style.order).toBe('100');
  });

  it('should render standalone Col without Row context cleanly', () => {
    const { getByText } = render(<Col span={12}>独立列</Col>);
    const col = getByText('独立列');
    expect(col.classList.contains('aura-col-12')).toBe(true);
    expect(col.style.paddingLeft).toBe('');
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not crash on invalid gutter or NaN numeric props', () => {
    expect(() =>
      render(
        <Row gutter={[-16, Number.NaN]}>
          <Col span={Number.NaN} flex={Number.NaN}>
            异常输入
          </Col>
        </Row>,
      ),
    ).not.toThrow();
  });
});
