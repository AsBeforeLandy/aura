import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import * as exportModule from '../../core/export';
import { DashboardGrid, DashboardPanel } from './index';
import { KpiCard } from '../kpi-card';

describe('DashboardGrid & DashboardPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('渲染栅格列数、间距、行高、主题与面板跨列/跨行属性', () => {
    const { container } = render(
      <DashboardGrid columns={8} gap={20} rowHeight={180} theme="dark">
        <DashboardPanel
          title="核心指标"
          subtitle="实时更新"
          colSpan={6}
          rowSpan={2}
          minHeight={260}
          extra={<span>刷新</span>}
        >
          <KpiCard title="订单量" value={998} />
        </DashboardPanel>
      </DashboardGrid>,
    );

    const grid = container.querySelector(
      '[data-aura-dashboard-grid]',
    ) as HTMLElement;
    expect(grid.getAttribute('data-theme')).toBe('dark');
    expect(grid.className).toContain('aura-dashboard-grid--dark');
    expect(grid.style.getPropertyValue('--aura-dashboard-cols')).toBe('8');
    expect(grid.style.gap).toBe('20px');
    expect(grid.style.gridAutoRows).toBe('180px');

    const panel = container.querySelector(
      '[data-aura-dashboard-panel]',
    ) as HTMLElement;
    expect(panel.style.getPropertyValue('--aura-panel-col-span')).toBe('6');
    expect(panel.style.getPropertyValue('--aura-panel-row-span')).toBe('2');
    expect(panel.style.minHeight).toBe('260px');
    expect(panel.getAttribute('data-wide')).toBe('true');

    expect(screen.getByText('核心指标')).toBeTruthy();
    expect(screen.getByText('实时更新')).toBeTruthy();
    expect(screen.getByText('刷新')).toBeTruthy();
  });

  it('传入 exportFilename 时渲染 PNG / SVG 导出按钮并复用 downloadChart', async () => {
    const spy = vi
      .spyOn(exportModule, 'downloadChart')
      .mockResolvedValue('data:image/png;base64,AAA');

    render(
      <DashboardGrid>
        <DashboardPanel title="营收趋势" exportFilename="revenue-report">
          <svg width="200" height="100" />
        </DashboardPanel>
      </DashboardGrid>,
    );

    const pngBtn = screen.getByRole('button', { name: '导出 PNG' });
    const svgBtn = screen.getByRole('button', { name: '导出 SVG' });

    fireEvent.click(pngBtn);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(expect.any(HTMLElement), {
        format: 'png',
        filename: 'revenue-report',
      });
    });

    fireEvent.click(svgBtn);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(expect.any(HTMLElement), {
        format: 'svg',
        filename: 'revenue-report',
      });
    });
  });

  it('loading 态渲染骨架并禁用导出按钮', () => {
    const { container } = render(
      <DashboardGrid>
        <DashboardPanel title="延迟面板" loading exportFilename="latency">
          <div>内容</div>
        </DashboardPanel>
      </DashboardGrid>,
    );

    expect(screen.queryByText('内容')).toBeNull();
    expect(
      container.querySelector('.aura-dashboard-panel__skeleton'),
    ).not.toBeNull();
    expect(
      (screen.getByRole('button', { name: '导出 PNG' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('导出失败时静默捕获不抛出未处理异常，且通过 axe 无障碍检查', async () => {
    vi.spyOn(exportModule, 'downloadChart').mockRejectedValue(
      new Error('空容器'),
    );

    const { container } = render(
      <DashboardGrid theme="light">
        <DashboardPanel title="空面板" exportFilename="empty-chart">
          <div>暂无图形</div>
        </DashboardPanel>
      </DashboardGrid>,
    );

    fireEvent.click(screen.getByRole('button', { name: '导出 SVG' }));
    await waitFor(() => {
      expect(
        (screen.getByRole('button', { name: '导出 SVG' }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
