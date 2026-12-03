import { useCallback, useRef } from 'react';
import {
  downloadChart,
  exportChartDataUrl,
  exportChartSvg,
  type DownloadChartOptions,
  type ExportChartOptions,
} from '../core/export';

/** useChartExport 返回值 */
export interface UseChartExportResult<T extends HTMLElement = HTMLDivElement> {
  /** 绑定到图表外层容器的 ref（同时兼容 React 18 与 React 19） */
  containerRef: { current: T | null };
  /** 导出独立 SVG 字符串 */
  exportSvg: (options?: ExportChartOptions) => string;
  /** 导出 DataURL（支持 png / jpeg / svg） */
  exportDataUrl: (options?: ExportChartOptions) => Promise<string>;
  /** 触发浏览器下载图表文件 */
  download: (options?: DownloadChartOptions) => Promise<string>;
}

/**
 * 图表导出轻量 Hook。
 * 将返回的 `containerRef` 挂载到图表外层容器，即可一键调用 SVG / PNG / JPEG 导出与下载。
 */
export function useChartExport<
  T extends HTMLElement = HTMLDivElement,
>(): UseChartExportResult<T> {
  const containerRef = useRef<T | null>(null);

  const exportSvg = useCallback((options?: ExportChartOptions) => {
    const el = containerRef.current;
    if (!el) throw new Error('图表导出失败：containerRef 尚未挂载');
    return exportChartSvg(el, options);
  }, []);

  const exportDataUrl = useCallback((options?: ExportChartOptions) => {
    const el = containerRef.current;
    if (!el) {
      return Promise.reject(new Error('图表导出失败：containerRef 尚未挂载'));
    }
    return exportChartDataUrl(el, options);
  }, []);

  const download = useCallback((options?: DownloadChartOptions) => {
    const el = containerRef.current;
    if (!el) {
      return Promise.reject(new Error('图表导出失败：containerRef 尚未挂载'));
    }
    return downloadChart(el, options);
  }, []);

  return { containerRef, exportSvg, exportDataUrl, download };
}
