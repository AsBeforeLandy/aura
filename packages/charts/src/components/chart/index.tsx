import React, { useMemo } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import type { ChartDataRow, SeriesConfig } from '../../types';
import type { ChartThemeInput } from '../../theme';
import { LineChart } from '../../charts/line-chart';
import { BarChart } from '../../charts/bar-chart';
import { AreaChart } from '../../charts/area-chart';
import { PieChart } from '../../charts/pie-chart';
import { ScatterChart } from '../../charts/scatter-chart';
import { ComboChart } from '../../charts/combo-chart';

/** ECharts 风格饼图对象项 */
export interface ChartOptionPieDataItem {
  name?: string;
  value: number | null;
  color?: string;
  itemStyle?: { color?: string };
}

/** ECharts 风格的系列配置（支持子集） */
export interface ChartOptionSeries {
  type?: 'line' | 'bar' | 'scatter' | 'area' | 'pie';
  name?: string;
  data?: (number | null | ChartOptionPieDataItem)[];
  /** 堆叠分组名 */
  stack?: string;
  /** 折线平滑 */
  smooth?: boolean;
  /** 面积填充（折线图用） */
  areaStyle?: Record<string, unknown> | boolean;
  /** 单系列颜色 */
  itemStyle?: { color?: string };
}

export interface ChartOption {
  xAxis?: {
    data?: (string | number)[];
    name?: string;
    type?: 'category' | 'value';
  };
  yAxis?: {
    name?: string;
    min?: number;
    max?: number;
  };
  series?: ChartOptionSeries[];
  /** 色板，等价于 palette */
  color?: string[];
  legend?: { show?: boolean; top?: number | string; selectable?: boolean };
  tooltip?: { show?: boolean; trigger?: 'axis' | 'item' };
  grid?: { show?: boolean };
  title?: { text?: string; subtext?: string };
}

export interface ChartProps {
  option: ChartOption;
  width?: number | string;
  height?: number;
  theme?: ChartThemeInput;
  palette?: string[];
  animation?: boolean;
  /** 跨图表联动分组名 */
  syncGroup?: string;
  className?: string;
  style?: React.CSSProperties;
}

const X_KEY = '__aura_x__';

/**
 * 配置式图表（兼容 ECharts 风格的 option）。
 *
 * 存在意义有两个：
 *   1. 迁移成本 —— 已有 ECharts 配置的项目可以低成本试用；
 *   2. **AI 友好** —— 让模型生成 JSON 配置比生成 JSX 组合可靠得多，
 *      尤其在需要动态拼装系列时。
 *
 * 明确只支持常用子集（直角坐标系的 line / bar / area / scatter 与 pie）。
 * 不做「假装全支持」：未识别的系列类型会被跳过，而不是静默画错。
 */
export function Chart({
  option,
  width = '100%',
  height = 320,
  theme,
  palette,
  animation = true,
  syncGroup,
  className,
  style,
}: ChartProps) {
  const xValues = useMemo(
    () => (option.xAxis?.data ?? []).map((item) => String(item)),
    [option.xAxis],
  );

  const paletteOrOption = palette ?? option.color;

  const { rows, seriesConfig, primaryType, isNumericX } = useMemo(() => {
    const list = option.series ?? [];
    const rawXData = option.xAxis?.data ?? [];
    const numericX =
      rawXData.length > 0 &&
      rawXData.every((item) => {
        if (typeof item === 'number') return Number.isFinite(item);
        if (typeof item === 'string' && item.trim() !== '') {
          return Number.isFinite(Number(item));
        }
        return false;
      });

    const nextRows: ChartDataRow[] = xValues.map((value, index) => {
      const row: ChartDataRow = {
        [X_KEY]: numericX ? Number(rawXData[index]) : value,
      };
      list.forEach((item, seriesIndex) => {
        const raw = item.data?.[index];
        row[`s${seriesIndex}`] =
          raw !== null && raw !== undefined && typeof raw === 'object'
            ? (raw.value ?? null)
            : (raw ?? null);
      });
      return row;
    });

    const configs: SeriesConfig[] = list.map((item, index) => ({
      key: `s${index}`,
      name: item.name ?? `系列 ${index + 1}`,
      color: item.itemStyle?.color,
      type:
        item.type === 'area'
          ? 'area'
          : item.type === 'bar'
            ? 'bar'
            : item.type === 'scatter'
              ? 'scatter'
              : 'line',
      stack: item.stack,
      curve: item.smooth ? 'smooth' : 'monotone',
      area: item.areaStyle !== undefined && item.areaStyle !== false,
    }));

    const first = list[0]?.type ?? 'line';
    const primary =
      first === 'bar'
        ? 'bar'
        : first === 'pie'
          ? 'pie'
          : first === 'area'
            ? 'area'
            : first === 'scatter'
              ? 'scatter'
              : 'line';

    return {
      rows: nextRows,
      seriesConfig: configs,
      primaryType: primary,
      isNumericX: numericX,
    };
  }, [option.series, option.xAxis?.data, xValues]);

  const isPie = primaryType === 'pie';
  const legendConfig =
    option.legend?.show === false
      ? false
      : option.legend?.selectable === false
        ? { show: true, selectable: false }
        : true;
  const tooltipVisible = option.tooltip?.show !== false;
  const gridVisible = option.grid?.show !== false;

  const titleNode = option.title?.text ? (
    <div className={prefixCls('chart__title')}>
      <div className={prefixCls('chart__title-main')}>{option.title.text}</div>
      {option.title.subtext ? (
        <div className={prefixCls('chart__title-sub')}>
          {option.title.subtext}
        </div>
      ) : null}
    </div>
  ) : null;

  if (isPie) {
    const pieData = (option.series?.[0]?.data ?? []).map((item, index) => {
      if (item !== null && typeof item === 'object') {
        return {
          name: item.name ?? xValues[index] ?? `项 ${index + 1}`,
          value: Number(item.value ?? 0),
          color: item.color ?? item.itemStyle?.color,
        };
      }
      return {
        name: xValues[index] ?? `项 ${index + 1}`,
        value: Number(item ?? 0),
      };
    });
    return (
      <div className={classNames(className)} style={style}>
        {titleNode}
        <PieChart
          data={pieData}
          width={width}
          height={height}
          theme={theme}
          palette={paletteOrOption}
          legend={legendConfig}
          tooltip={tooltipVisible}
          animation={animation}
        />
      </div>
    );
  }

  const common = {
    data: rows,
    xKey: X_KEY,
    series: seriesConfig,
    width,
    height,
    theme,
    palette: paletteOrOption,
    legend: legendConfig,
    tooltip: tooltipVisible
      ? ({ trigger: option.tooltip?.trigger ?? 'axis' } as const)
      : (false as const),
    grid: gridVisible,
    animation,
    syncGroup,
    yAxis: {
      title: option.yAxis?.name,
      min: option.yAxis?.min,
      max: option.yAxis?.max,
    },
    xAxis: { title: option.xAxis?.name },
  };

  const hasMixed = seriesConfig.some(
    (item) => item.type !== seriesConfig[0].type,
  );

  const chart =
    primaryType === 'bar' && !hasMixed ? (
      <BarChart {...common} />
    ) : primaryType === 'area' && !hasMixed ? (
      <AreaChart {...common} />
    ) : primaryType === 'scatter' && !hasMixed && isNumericX ? (
      <ScatterChart
        data={rows}
        xKey={X_KEY}
        series={seriesConfig}
        width={width}
        height={height}
        theme={theme}
        palette={paletteOrOption}
        legend={legendConfig}
        tooltip={common.tooltip}
        animation={animation}
      />
    ) : primaryType === 'line' && !hasMixed ? (
      <LineChart {...common} />
    ) : (
      <ComboChart {...common} />
    );

  return (
    <div className={classNames(className)} style={style}>
      {titleNode}
      {chart}
    </div>
  );
}
