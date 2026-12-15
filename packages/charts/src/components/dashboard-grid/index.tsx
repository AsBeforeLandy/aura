import React, { useCallback, useRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { downloadChart, type ChartExportFormat } from '../../core/export';
import './index.less';

/** 大屏栅格容器属性 */
export interface DashboardGridProps {
  /** 栅格列数，默认 `12` */
  columns?: number;
  /** 网格间距，默认 `16` */
  gap?: number | string;
  /** 单行默认高度（映射为 `gridAutoRows`） */
  rowHeight?: number | string;
  /** 大屏主题覆盖，默认 `'auto'`（继承页面主题） */
  theme?: 'auto' | 'dark' | 'light';
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/** 大屏面板属性 */
export interface DashboardPanelProps {
  /** 面板标题 */
  title?: React.ReactNode;
  /** 面板副标题 */
  subtitle?: React.ReactNode;
  /** 面板头部右侧附加内容 */
  extra?: React.ReactNode;
  /** 跨越列数，默认 `4` */
  colSpan?: number;
  /** 跨越行数，默认 `1` */
  rowSpan?: number;
  /** 面板最小高度 */
  minHeight?: number | string;
  /** 加载骨架态 */
  loading?: boolean;
  /** 传入文件名后，在头部渲染一键导出 PNG / SVG 按钮（复用 `downloadChart`） */
  exportFilename?: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

type CssVarStyle = React.CSSProperties &
  Record<string, string | number | undefined>;

function toCssSize(value?: number | string): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

/**
 * 大屏响应式栅格容器（DashboardGrid）。
 *
 * 默认 12 列网格布局；在平板（<= 1024px）自动降级为 2 列、
 * 移动端（<= 640px）自动降级为单列，避免监控大屏在窄屏横向溢出。
 */
export function DashboardGrid({
  columns = 12,
  gap = 16,
  rowHeight,
  theme = 'auto',
  children,
  className,
  style,
}: DashboardGridProps) {
  const safeCols =
    Number.isFinite(columns) && columns >= 1 ? Math.floor(columns) : 12;

  const mergedStyle: CssVarStyle = {
    '--aura-dashboard-cols': safeCols,
    gap: toCssSize(gap),
    ...(rowHeight !== undefined
      ? { gridAutoRows: toCssSize(rowHeight) }
      : null),
    ...style,
  };

  return (
    <div
      className={classNames(
        prefixCls('dashboard-grid'),
        theme === 'dark' && prefixCls('dashboard-grid--dark'),
        theme === 'light' && prefixCls('dashboard-grid--light'),
        className,
      )}
      style={mergedStyle}
      data-aura-dashboard-grid=""
      data-theme={theme === 'auto' ? undefined : theme}
    >
      {children}
    </div>
  );
}

DashboardGrid.displayName = 'DashboardGrid';

/**
 * 大屏内容面板（DashboardPanel）。
 *
 * 承载单张图表或指标内容，支持跨列/跨行排布、骨架加载态，
 * 并内置一键导出面板内图表为 PNG / SVG 的快捷操作。
 */
export function DashboardPanel({
  title,
  subtitle,
  extra,
  colSpan = 4,
  rowSpan = 1,
  minHeight,
  loading = false,
  exportFilename,
  children,
  className,
  style,
}: DashboardPanelProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<ChartExportFormat | null>(null);

  const safeColSpan =
    Number.isFinite(colSpan) && colSpan >= 1 ? Math.floor(colSpan) : 4;
  const safeRowSpan =
    Number.isFinite(rowSpan) && rowSpan >= 1 ? Math.floor(rowSpan) : 1;
  const trimmedFilename = exportFilename?.trim() || '';
  const hasExport = trimmedFilename.length > 0;
  const hasHeader = Boolean(title || subtitle || extra || hasExport);

  const handleExport = useCallback(
    async (format: ChartExportFormat) => {
      const container = bodyRef.current;
      if (!container || !trimmedFilename || exporting) return;
      setExporting(format);
      try {
        await downloadChart(container, {
          format,
          filename: trimmedFilename,
        });
      } catch {
        // 容器内尚无可导出图元（如空数据或骨架态）时静默忽略
      } finally {
        setExporting(null);
      }
    },
    [trimmedFilename, exporting],
  );

  const mergedStyle: CssVarStyle = {
    '--aura-panel-col-span': safeColSpan,
    '--aura-panel-row-span': safeRowSpan,
    ...(minHeight !== undefined ? { minHeight: toCssSize(minHeight) } : null),
    ...style,
  };

  return (
    <section
      className={classNames(prefixCls('dashboard-panel'), className)}
      style={mergedStyle}
      data-aura-dashboard-panel=""
      data-wide={safeColSpan >= 6 ? 'true' : undefined}
      aria-busy={loading || undefined}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      {hasHeader ? (
        <header className={prefixCls('dashboard-panel__header')}>
          <div className={prefixCls('dashboard-panel__heading')}>
            {title ? (
              <h3 className={prefixCls('dashboard-panel__title')}>{title}</h3>
            ) : null}
            {subtitle ? (
              <div className={prefixCls('dashboard-panel__subtitle')}>
                {subtitle}
              </div>
            ) : null}
          </div>

          <div className={prefixCls('dashboard-panel__actions')}>
            {extra}
            {hasExport ? (
              <>
                <button
                  type="button"
                  className={prefixCls('dashboard-panel__export-btn')}
                  disabled={loading || exporting !== null}
                  aria-label="导出 PNG"
                  onClick={() => {
                    void handleExport('png');
                  }}
                >
                  PNG
                </button>
                <button
                  type="button"
                  className={prefixCls('dashboard-panel__export-btn')}
                  disabled={loading || exporting !== null}
                  aria-label="导出 SVG"
                  onClick={() => {
                    void handleExport('svg');
                  }}
                >
                  SVG
                </button>
              </>
            ) : null}
          </div>
        </header>
      ) : null}

      <div ref={bodyRef} className={prefixCls('dashboard-panel__body')}>
        {loading ? (
          <div className={prefixCls('dashboard-panel__skeleton')}>
            <span
              className={classNames(
                prefixCls('dashboard-panel__skeleton-bar'),
                prefixCls('dashboard-panel__skeleton-bar--lg'),
              )}
            />
            <span
              className={classNames(
                prefixCls('dashboard-panel__skeleton-bar'),
                prefixCls('dashboard-panel__skeleton-bar--sm'),
              )}
            />
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

DashboardPanel.displayName = 'DashboardPanel';
