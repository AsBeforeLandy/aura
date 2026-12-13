import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import type {
  AxisConfig,
  BaseChartProps,
  SeriesType,
  TooltipPayload,
} from '../types';
import type { SceneNode } from '../scene/types';
import { SvgScene } from '../scene/svg';
import { paintScene } from '../scene/canvas';
import { createBandScale, createLinearScale, linearTicks } from '../core/scale';
import { computeLayout, suggestTickCount } from '../core/layout';
import { estimateTextWidth, formatNumber } from '../core/format';
import { sampleSeriesIndices } from '../core/sampling';
import { linePath, roundedRectPath, type CurvePoint } from '../core/shape';
import { withAlpha } from '../theme';
import { useChartTheme } from '../hooks/useChartTheme';
import { useElementSize } from '../hooks/useElementSize';
import { useChartTransition } from '../hooks/useChartTransition';
import { usePlotPointer } from '../hooks/usePlotPointer';
import { resolveAnimation, staggerProgress } from '../core/animation';
import { useChartSync } from '../core/sync';
import {
  applyStacking,
  assignDefaultStack,
  buildTooltipItems,
  resolveSeries,
  resolveXValues,
  resolveYDomain,
} from './model';
import { Legend } from '../components/Legend';
import { Tooltip } from '../components/Tooltip';
import '../components/chart.less';

/** Canvas 切换阈值：超过这个图元数量，SVG 的 DOM 开销会明显拖慢滚动 */
const CANVAS_THRESHOLD = 2000;

/** 单系列默认最大点数：超过后降采样。800 在 1000px 宽的图上约每像素 0.8 个点 */
const DEFAULT_SAMPLING = 800;

/**
 * 无障碍数据表最多渲染多少行。
 * 读屏器不会去听 8000 行数据，全量渲染只会让 DOM 白白膨胀。
 */
const A11Y_ROW_LIMIT = 200;

export interface CartesianChartProps extends BaseChartProps {
  /** 系列默认类型，由各图表组件注入 */
  defaultType: SeriesType;
  /** 是否开启堆叠（等价于给每个系列设置同一个 stack id） */
  stack?: boolean;
}

function CanvasScene({
  nodes,
  width,
  height,
}: {
  nodes: SceneNode[];
  width: number;
  height: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) paintScene(ref.current, nodes, { dpr: undefined });
  }, [nodes, width, height]);

  return (
    <canvas
      ref={ref}
      className={prefixCls('chart__canvas')}
      style={{ width, height }}
      // 无障碍由外层的隐藏数据表承担，canvas 本身对读屏器无意义
      aria-hidden="true"
    />
  );
}

/**
 * 直角坐标系图表内核。
 *
 * 折线 / 柱状 / 面积 / 折柱混合全部由它渲染 —— 差异只在 series.type。
 * 这样组合图（一个系列折线、一个系列柱子）天然支持，无需额外组件。
 */
export function CartesianChart(props: CartesianChartProps) {
  const {
    data = [],
    xKey = 'x',
    series: seriesConfig = [],
    width = '100%',
    height = 320,
    theme: themeInput,
    palette,
    legend = true,
    tooltip = true,
    grid = true,
    animation = true,
    renderer = 'auto',
    xAxis,
    yAxis,
    yAxisRight,
    dataZoom,
    defaultZoom,
    zoom,
    onZoomChange,
    sampling,
    className,
    style,
    ariaLabel,
    emptyText = '暂无数据',
    onPointClick,
    valueFormatter,
    syncGroup,
    defaultType,
    stack = false,
  } = props;

  const theme = useChartTheme(themeInput, palette);
  const { ref: plotRef, size } = useElementSize<HTMLDivElement>();
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [localActiveIndex, setLocalActiveIndex] = useState<number | null>(null);
  const {
    synced: syncedPayload,
    emit: emitSync,
    clear: clearSync,
  } = useChartSync(syncGroup);

  const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys]);

  // ---- dataZoom 窗口 ----
  const [innerZoom, setInnerZoom] = useState<[number, number]>(
    defaultZoom ?? [0, 1],
  );
  const zoomRange = zoom ?? innerZoom;
  const zoomEnabled = dataZoom !== undefined && dataZoom !== false;
  const zoomOptions = typeof dataZoom === 'object' ? dataZoom : {};

  const allXValues = useMemo(() => resolveXValues(data, xKey), [data, xKey]);

  const windowed = useMemo(() => {
    const total = allXValues.length;
    if (!zoomEnabled || total <= 1) {
      return { data, xValues: allXValues, from: 0, to: Math.max(0, total - 1) };
    }
    const from = Math.min(
      total - 1,
      Math.max(0, Math.floor(zoomRange[0] * (total - 1))),
    );
    // 至少保留两个点，否则折线没有意义
    const to = Math.min(
      total - 1,
      Math.max(from + 1, Math.ceil(zoomRange[1] * (total - 1))),
    );
    return {
      data: data.slice(from, to + 1),
      xValues: allXValues.slice(from, to + 1),
      from,
      to,
    };
  }, [data, allXValues, zoomEnabled, zoomRange]);

  /**
   * 降采样：只对窗口内的点做，且多系列共用同一套下标
   * （各自采样会让折线错位，看起来像两列数据互相穿插）。
   */
  const sampledIndices = useMemo(() => {
    const threshold = sampling === false ? 0 : (sampling ?? DEFAULT_SAMPLING);
    const total = windowed.xValues.length;
    if (!threshold || total <= threshold) return null;

    const matrix = seriesConfig.map((config) =>
      windowed.data.map((row) => {
        const raw = row[config.key];
        return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
      }),
    );
    return sampleSeriesIndices(matrix, threshold);
  }, [windowed, seriesConfig, sampling]);

  const viewData = useMemo(
    () =>
      sampledIndices
        ? sampledIndices.map((index) => windowed.data[index])
        : windowed.data,
    [sampledIndices, windowed.data],
  );

  const xValues = useMemo(
    () =>
      sampledIndices
        ? sampledIndices.map((index) => windowed.xValues[index])
        : windowed.xValues,
    [sampledIndices, windowed.xValues],
  );

  const applyZoom = useCallback(
    (next: [number, number]) => {
      const start = Math.max(0, Math.min(1, next[0]));
      const end = Math.max(0, Math.min(1, next[1]));
      // 最小窗口 2%，再窄就只剩一两个点，窗口本身也抓不住
      if (end - start < 0.02) return;
      if (!zoom) setInnerZoom([start, end]);
      onZoomChange?.([start, end]);
    },
    [zoom, onZoomChange],
  );

  const zoomTrackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: 'start' | 'end' | 'move';
    startX: number;
    initial: [number, number];
  } | null>(null);
  // 拖拽回调里要用最新窗口，放进 ref 避免事件闭包拿到旧值
  const zoomRef = useRef<[number, number]>(zoomRange);
  zoomRef.current = zoomRange;

  const beginDrag =
    (mode: 'start' | 'end' | 'move') => (event: React.PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      dragRef.current = {
        mode,
        startX: event.clientX,
        initial: zoomRef.current,
      };
    };

  useEffect(() => {
    if (!zoomEnabled) return undefined;

    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      const track = zoomTrackRef.current;
      if (!drag || !track) return;

      const width = track.getBoundingClientRect().width || 1;
      const delta = (event.clientX - drag.startX) / width;
      const [from, to] = drag.initial;
      const span = to - from;

      if (drag.mode === 'move') {
        const start = Math.min(1 - span, Math.max(0, from + delta));
        applyZoom([start, start + span]);
      } else if (drag.mode === 'start') {
        applyZoom([Math.max(0, Math.min(to - 0.02, from + delta)), to]);
      } else {
        applyZoom([from, Math.max(from + 0.02, Math.min(1, to + delta))]);
      }
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [zoomEnabled, applyZoom]);

  const resolved = useMemo(() => {
    const list = resolveSeries({
      data: viewData,
      series: seriesConfig,
      theme,
      defaultType,
      hidden: hiddenSet,
    });
    if (stack) assignDefaultStack(list, true);
    applyStacking(list);
    return list;
  }, [viewData, seriesConfig, theme, defaultType, hiddenSet, stack]);

  const visibleSeries = useMemo(
    () => resolved.filter((item) => item.visible),
    [resolved],
  );
  const hasVisibleSeries = visibleSeries.length > 0;
  const isEmpty = data.length === 0 || seriesConfig.length === 0;

  /**
   * 右轴配置。
   * 只有「显式开启 yAxisRight」且「确有系列声明了 yAxisIndex: 1」时才真正启用，
   * 否则多留一条空轴只会增加噪声。
   */
  // 用 useMemo 固定引用：它是 scene 的依赖，条件表达式每次渲染都会产出新对象
  const rightConfig = useMemo<AxisConfig | undefined>(
    () => (!yAxisRight ? undefined : yAxisRight === true ? {} : yAxisRight),
    [yAxisRight],
  );
  const hasRightAxis = useMemo(
    () =>
      Boolean(rightConfig) &&
      resolved.some(
        (item) => item.visible && (item.config.yAxisIndex ?? 0) === 1,
      ),
    [rightConfig, resolved],
  );

  // 值域：柱状图必须含 0 基线，折线图允许裁剪
  const yDomain = useMemo(
    () =>
      resolveYDomain(resolved, {
        startFromZero: yAxis?.startFromZero ?? defaultType === 'bar',
        min: yAxis?.min,
        max: yAxis?.max,
        includeBase: resolved.some(
          (item) => item.visible && Boolean(item.stackId),
        ),
        // 有右轴时，左轴只统计属于左轴的系列
        yAxisIndex: hasRightAxis ? 0 : undefined,
      }),
    [
      resolved,
      yAxis?.startFromZero,
      yAxis?.min,
      yAxis?.max,
      defaultType,
      hasRightAxis,
    ],
  );

  const yDomainRight = useMemo<[number, number]>(
    () =>
      hasRightAxis
        ? resolveYDomain(resolved, {
            startFromZero: rightConfig?.startFromZero ?? false,
            min: rightConfig?.min,
            max: rightConfig?.max,
            yAxisIndex: 1,
          })
        : [0, 1],
    [
      resolved,
      hasRightAxis,
      rightConfig?.startFromZero,
      rightConfig?.min,
      rightConfig?.max,
    ],
  );

  // 刻度数量先按估算高度定，再用它算 margin —— 避免「先算布局再算刻度」的循环依赖
  const estimatedPlotHeight = Math.max(60, height - 48);
  const tickCount = yAxis?.tickCount ?? suggestTickCount(estimatedPlotHeight);
  const yTicks = useMemo(
    () => linearTicks(yDomain[0], yDomain[1], tickCount),
    [yDomain, tickCount],
  );

  const decimals = useMemo(() => {
    if (yTicks.length < 2) return 0;
    const step = Math.abs(yTicks[1] - yTicks[0]);
    if (step === 0) return 0;
    return Math.min(4, Math.max(0, -Math.floor(Math.log10(step))));
  }, [yTicks]);

  const formatValue = useCallback(
    (value: number) =>
      valueFormatter?.(value) ?? formatNumber(value, { decimals }),
    [valueFormatter, decimals],
  );

  const yLabels = useMemo(
    () => yTicks.map((tick) => formatValue(tick)),
    [yTicks, formatValue],
  );

  const yTicksRight = useMemo(
    () =>
      hasRightAxis
        ? linearTicks(yDomainRight[0], yDomainRight[1], tickCount)
        : [],
    [hasRightAxis, yDomainRight, tickCount],
  );

  const decimalsRight = useMemo(() => {
    if (yTicksRight.length < 2) return 0;
    const step = Math.abs(yTicksRight[1] - yTicksRight[0]);
    if (step === 0) return 0;
    return Math.min(4, Math.max(0, -Math.floor(Math.log10(step))));
  }, [yTicksRight]);

  const rightFormatter = rightConfig?.formatter;
  const yLabelsRight = useMemo(
    () =>
      yTicksRight.map((tick) =>
        rightFormatter
          ? rightFormatter(tick)
          : formatNumber(tick, { decimals: decimalsRight }),
      ),
    [yTicksRight, rightFormatter, decimalsRight],
  );

  const layout = useMemo(
    () =>
      computeLayout({
        width: Math.max(size.width, 0),
        height: Math.max(size.height, 0),
        yLabels,
        xLabels: xValues,
        theme,
        showXAxis: xAxis?.show !== false,
        showYAxis: yAxis?.show !== false,
        margin: hasRightAxis
          ? {
              right:
                Math.ceil(
                  Math.max(
                    0,
                    ...yLabelsRight.map((label) =>
                      estimateTextWidth(label, theme.font.size),
                    ),
                  ),
                ) +
                theme.axis.tickSize +
                10,
            }
          : undefined,
      }),
    [
      size.width,
      size.height,
      yLabels,
      xValues,
      theme,
      xAxis?.show,
      yAxis?.show,
      hasRightAxis,
      yLabelsRight,
    ],
  );

  const { plot } = layout;

  const yScale = useMemo(
    () =>
      createLinearScale({
        domain: yDomain,
        range: [plot.y + plot.height, plot.y],
      }),
    [yDomain, plot.y, plot.height],
  );

  const yScaleRight = useMemo(
    () =>
      createLinearScale({
        domain: yDomainRight,
        range: [plot.y + plot.height, plot.y],
      }),
    [yDomainRight, plot.y, plot.height],
  );

  const hasBar = resolved.some((item) => item.visible && item.type === 'bar');

  const xScale = useMemo(
    () =>
      createBandScale({
        domain: xValues,
        range: [plot.x, plot.x + plot.width],
        // 柱子需要更紧的组内间距，纯折线则留更宽的呼吸空间
        paddingInner: hasBar ? 0.26 : 0.42,
        paddingOuter: 0.12,
      }),
    [xValues, plot.x, plot.width, hasBar],
  );

  /** 柱子的槽位分配：堆叠组共用一个槽位，未堆叠的系列各占一个 */
  const barSlots = useMemo(() => {
    const map = new Map<string, number>();
    let count = 0;
    for (const item of resolved) {
      if (!item.visible || item.type !== 'bar') continue;
      const slotId = item.stackId ?? `__solo__${item.key}`;
      if (!map.has(slotId)) {
        map.set(slotId, count);
        count += 1;
      }
    }
    return { count: Math.max(1, count), map };
  }, [resolved]);

  // 动画配置的引用可能每次渲染都变，用序列化值做依赖避免无谓重建
  const animationKey =
    typeof animation === 'object'
      ? JSON.stringify(animation)
      : String(animation);
  const animConfig = useMemo(
    () => resolveAnimation(animation),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animationKey],
  );

  const matrix = useMemo(() => resolved.map((item) => item.top), [resolved]);
  const transition = useChartTransition(matrix, animConfig);
  const progress = transition.progress;

  // 收到同组其他图表联动广播时，优先由外部联动索引接管展示
  useEffect(() => {
    if (syncedPayload && syncedPayload.index !== null) {
      setLocalActiveIndex(null);
    }
  }, [syncedPayload]);

  const syncedActiveIndex = useMemo(() => {
    const payload = syncedPayload;
    if (!payload || payload.index === null || xValues.length === 0) return null;
    if (payload.label !== undefined) {
      const target = String(payload.label);
      if (xValues[payload.index] === target) return payload.index;
      const byLabel = xValues.indexOf(target);
      if (byLabel !== -1) return byLabel;
    }
    return payload.index >= 0 && payload.index < xValues.length
      ? payload.index
      : null;
  }, [syncedPayload, xValues]);

  const activeIndex =
    localActiveIndex !== null ? localActiveIndex : syncedActiveIndex;

  // 动画原点：绘图区底部。所有图元由此「长」到目标位置
  const animBaseY = plot.y + plot.height;

  const scene = useMemo<SceneNode[]>(() => {
    if (isEmpty || plot.width <= 0 || plot.height <= 0) return [];
    const nodes: SceneNode[] = [];
    /** 位置插值：local=0 贴基线，local=1 到目标位置 */
    const animY = (target: number, local = progress) =>
      animBaseY + (target - animBaseY) * local;

    // ---- 网格线 ----
    if (grid !== false && yAxis?.grid !== false) {
      const dash = theme.grid.dash.join(' ');
      for (const tick of yTicks) {
        const y = yScale.scale(tick);
        nodes.push({
          kind: 'line',
          key: `grid-${tick}`,
          x1: plot.x,
          y1: y,
          x2: plot.x + plot.width,
          y2: y,
          stroke: theme.grid.line,
          strokeWidth: theme.grid.lineWidth,
          strokeDasharray: dash || undefined,
        });
      }
    }

    // ---- 坐标轴 ----
    if (xAxis?.show !== false) {
      nodes.push({
        kind: 'line',
        key: 'x-axis-line',
        x1: plot.x,
        y1: plot.y + plot.height,
        x2: plot.x + plot.width,
        y2: plot.y + plot.height,
        stroke: xAxis?.lineColor ?? theme.axis.line,
        strokeWidth: theme.axis.lineWidth,
      });

      const { interval, rotate, fontSize } = layout.xAxis;
      xValues.forEach((value, index) => {
        if (interval > 0 && index % interval !== 0) return;
        const cx = xScale.center(value);
        if (cx === undefined) return;
        nodes.push({
          kind: 'text',
          key: `x-label-${index}`,
          x: cx,
          y: rotate
            ? plot.y + plot.height + theme.axis.tickSize + fontSize + 2
            : plot.y + plot.height + theme.axis.tickSize + fontSize,
          text: value,
          fill: xAxis?.labelColor ?? theme.axis.label,
          fontSize,
          anchor: rotate ? 'end' : 'middle',
          rotate: rotate || undefined,
          fontFamily: theme.font.family,
        });
      });
    }

    if (yAxis?.show !== false) {
      nodes.push({
        kind: 'line',
        key: 'y-axis-line',
        x1: plot.x,
        y1: plot.y,
        x2: plot.x,
        y2: plot.y + plot.height,
        stroke: yAxis?.lineColor ?? theme.axis.line,
        strokeWidth: theme.axis.lineWidth,
      });

      yTicks.forEach((tick, index) => {
        nodes.push({
          kind: 'text',
          key: `y-label-${index}`,
          x: plot.x - theme.axis.tickSize - 4,
          y: yScale.scale(tick),
          text: yLabels[index],
          fill: yAxis?.labelColor ?? theme.axis.label,
          fontSize: theme.font.size,
          anchor: 'end',
          baseline: 'middle',
          fontFamily: theme.font.family,
        });
      });
    }

    // ---- 右侧第二根 y 轴 ----
    if (hasRightAxis && rightConfig?.show !== false) {
      const axisX = plot.x + plot.width;

      nodes.push({
        kind: 'line',
        key: 'y-axis-right-line',
        x1: axisX,
        y1: plot.y,
        x2: axisX,
        y2: plot.y + plot.height,
        stroke: rightConfig?.lineColor ?? theme.axis.line,
        strokeWidth: theme.axis.lineWidth,
      });

      yTicksRight.forEach((tick, index) => {
        const y = yScaleRight.scale(tick);
        nodes.push({
          kind: 'text',
          key: `y-right-label-${index}`,
          x: axisX + theme.axis.tickSize + 4,
          y,
          text: yLabelsRight[index],
          fill: rightConfig?.labelColor ?? theme.axis.label,
          fontSize: theme.font.size,
          anchor: 'start',
          baseline: 'middle',
          fontFamily: theme.font.family,
        });
      });
    }

    // ---- 数据图元 ----
    const barSlotWidth =
      barSlots.count > 0 ? xScale.bandWidth / barSlots.count : xScale.bandWidth;

    let seriesIndex = -1;
    for (const item of resolved) {
      seriesIndex += 1;
      if (!item.visible) continue;
      // 更新阶段这里是从旧值插值来的当前值；入场阶段即目标值
      const row = transition.values[seriesIndex] ?? item.top;
      // 该系列归属哪根 y 轴（双轴图表里右轴系列用右轴比例尺）
      const yS =
        item.config.yAxisIndex === 1 && hasRightAxis ? yScaleRight : yScale;

      if (item.type === 'bar') {
        // 堆叠组内成员：用来判断某一段是不是「最远端」
        const stackMembers = item.stackId
          ? resolved.filter(
              (other) => other.visible && other.stackId === item.stackId,
            )
          : [];
        const slotId = item.stackId ?? `__solo__${item.key}`;
        const slotIndex = barSlots.map.get(slotId) ?? 0;
        const barWidth = Math.max(
          1,
          Math.min(barSlotWidth * 0.72, item.config.barMaxWidth ?? 48),
        );

        row.forEach((value, index) => {
          if (value === null) return;
          const bandLeft = xScale.scale(xValues[index]);
          if (bandLeft === undefined) return;

          // 错峰：整排柱子从左到右依次生长，而不是同时弹起
          const local = staggerProgress(
            progress,
            index,
            xValues.length,
            animConfig.stagger,
          );
          const base = item.base[index] ?? 0;
          const topY = animY(yS.scale(value), local);
          const baseY = animY(yS.scale(base), local);
          const y = Math.min(topY, baseY);
          const h = Math.max(1, Math.abs(baseY - topY));
          const x =
            bandLeft + barSlotWidth * slotIndex + (barSlotWidth - barWidth) / 2;

          /**
           * 圆角只加在「整柱最远端」。
           *
           * 堆叠柱每一段都圆角会在段与段之间留下月牙形缺口，
           * 看起来像三根柱子叠在一起而不是一根柱子。
           * 判断依据：有没有同组系列的基线正好落在我的顶端 ——
           * 有就说明上面还叠着一段，我这一端不该圆。
           */
          const hasStackedBeyond = stackMembers.some((other) => {
            if (other === item) return false;
            const otherBase = other.base[index] ?? 0;
            return Math.abs(otherBase - (item.top[index] ?? 0)) < 1e-6;
          });
          const roundFarEnd = !hasStackedBeyond;
          const isPositive = value >= base;
          const radius =
            item.config.barMaxWidth === 0 ? 0 : theme.series.barRadius;

          nodes.push({
            kind: 'path',
            key: `bar-${item.key}-${index}`,
            d: roundedRectPath(
              x,
              y,
              barWidth,
              h,
              radius,
              isPositive
                ? { tl: roundFarEnd, tr: roundFarEnd, bl: false, br: false }
                : { tl: false, tr: false, bl: roundFarEnd, br: roundFarEnd },
            ),
            fill: item.color,
            opacity: activeIndex === null || activeIndex === index ? 1 : 0.55,
            pointerEvents: 'none',
          });
        });
        continue;
      }

      if (item.type === 'scatter') {
        row.forEach((value, index) => {
          if (value === null) return;
          const cx = xScale.center(xValues[index]);
          if (cx === undefined) return;
          const local = staggerProgress(
            progress,
            index,
            xValues.length,
            animConfig.stagger,
          );
          nodes.push({
            kind: 'circle',
            key: `dot-${item.key}-${index}`,
            cx,
            cy: animY(yS.scale(value), local),
            r:
              activeIndex === index
                ? theme.series.symbolSize * 0.75
                : theme.series.symbolSize * 0.55,
            fill: item.color,
            opacity: activeIndex === null || activeIndex === index ? 0.9 : 0.4,
            pointerEvents: 'none',
          });
        });
        continue;
      }

      // line / area
      const points: CurvePoint[] = row.map((value, index) => {
        if (value === null) return null;
        const cx = xScale.center(xValues[index]);
        if (cx === undefined) return null;
        // 逐点错峰：线条像被画笔从左往右扫出来，而不是整条同时抬起
        const local = staggerProgress(
          progress,
          index,
          xValues.length,
          animConfig.stagger,
        );
        return { x: cx, y: animY(yS.scale(value), local) };
      });

      const curve = item.config.curve ?? 'monotone';
      const wantArea = item.type === 'area' || item.config.area === true;

      if (wantArea) {
        const baselineY = yS.scale(
          Math.max(
            (item.config.yAxisIndex === 1 ? yDomainRight : yDomain)[0],
            0,
          ),
        );
        const safeBaseline = Math.min(
          Math.max(baselineY, plot.y),
          plot.y + plot.height,
        );
        const basePoints: CurvePoint[] | undefined = item.stackId
          ? row.map((value, index) => {
              if (value === null) return null;
              const cx = xScale.center(xValues[index]);
              if (cx === undefined) return null;
              const local = staggerProgress(
                progress,
                index,
                xValues.length,
                animConfig.stagger,
              );
              const baseVal = item.base[index] ?? 0;
              return { x: cx, y: animY(yS.scale(baseVal), local) };
            })
          : undefined;
        nodes.push({
          kind: 'path',
          key: `area-${item.key}`,
          d: areaPathOf(points, safeBaseline, curve, basePoints),
          fill: withAlpha(
            item.color,
            item.config.areaOpacity ?? theme.series.areaOpacity,
          ),
          pointerEvents: 'none',
        });
      }

      nodes.push({
        kind: 'path',
        key: `line-${item.key}`,
        d: linePath(points, curve),
        fill: 'none',
        stroke: item.color,
        strokeWidth: theme.series.lineWidth,
        linecap: 'round',
        linejoin: 'round',
        opacity: activeIndex === null ? 1 : 0.9,
        pointerEvents: 'none',
      });

      // 数据点：默认在点数不多时显示，避免密集折线变成「毛毛虫」
      const showSymbol = item.config.showSymbol ?? xValues.length <= 24;
      if (showSymbol) {
        row.forEach((value, index) => {
          if (value === null) return;
          const cx = xScale.center(xValues[index]);
          if (cx === undefined) return;
          const active = activeIndex === index;
          const local = staggerProgress(
            progress,
            index,
            xValues.length,
            animConfig.stagger,
          );
          nodes.push({
            kind: 'circle',
            key: `symbol-${item.key}-${index}`,
            cx,
            cy: animY(yS.scale(value), local),
            r: active
              ? theme.series.symbolSize * 0.85
              : theme.series.symbolSize * 0.55,
            fill: theme.tooltip.background,
            stroke: item.color,
            strokeWidth: active ? theme.series.emphasisWidth : 2,
            pointerEvents: 'none',
          });
        });
      }
    }

    // ---- 高亮指示线 ----
    if (activeIndex !== null) {
      const cx = xScale.center(xValues[activeIndex]);
      if (cx !== undefined) {
        nodes.push({
          kind: 'line',
          key: 'indicator',
          x1: cx,
          y1: plot.y,
          x2: cx,
          y2: plot.y + plot.height,
          stroke: theme.axis.line,
          strokeWidth: 1,
          strokeDasharray: '3 3',
          pointerEvents: 'none',
        });
      }
    }

    return nodes;
  }, [
    isEmpty,
    plot,
    yTicks,
    yLabels,
    yScale,
    xScale,
    xValues,
    resolved,
    theme,
    grid,
    xAxis,
    yAxis,
    layout.xAxis,
    activeIndex,
    barSlots,
    animBaseY,
    progress,
    transition.values,
    animConfig.stagger,
    yDomain,
    yDomainRight,
    yScaleRight,
    hasRightAxis,
    yTicksRight,
    yLabelsRight,
    rightConfig,
  ]);

  // ---- 交互 ----
  const indexFromClientX = useCallback(
    (clientX: number): number | null => {
      const element = plotRef.current;
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const localX = clientX - rect.left;
      if (localX < plot.x - 8 || localX > plot.x + plot.width + 8) return null;

      let nearest: number | null = null;
      let minDistance = Infinity;
      xValues.forEach((value, index) => {
        const cx = xScale.center(value);
        if (cx === undefined) return;
        const distance = Math.abs(cx - localX);
        if (distance < minDistance) {
          minDistance = distance;
          nearest = index;
        }
      });
      return nearest;
    },
    [plotRef, plot.x, plot.width, xValues, xScale],
  );

  const updateHighlight = useCallback(
    (next: number | null) => {
      setLocalActiveIndex(next);
      if (next !== null) {
        emitSync(next, xValues[next]);
      } else {
        clearSync();
      }
    },
    [emitSync, clearSync, xValues],
  );

  const pointerHandlers = usePlotPointer({
    disabled: (tooltip === false && !syncGroup) || isEmpty,
    onMove: (clientX) => updateHighlight(indexFromClientX(clientX)),
    onLeave: () => updateHighlight(null),
  });

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!onPointClick) return;
      const index = indexFromClientX(event.clientX);
      if (index === null) return;
      const payload = buildTooltipItems(resolved, index);
      const label = xValues[index] ?? '';
      if (payload.length === 0) return;
      onPointClick({
        label,
        row: viewData[index] ?? null,
        series: payload,
        seriesKey: payload[0].key,
      });
    },
    [onPointClick, indexFromClientX, resolved, xValues, viewData],
  );

  const tooltipPayload: TooltipPayload | null = useMemo(() => {
    if (activeIndex === null || !hasVisibleSeries) return null;
    return {
      label: xValues[activeIndex] ?? '',
      row: viewData[activeIndex] ?? null,
      series: buildTooltipItems(resolved, activeIndex),
    };
  }, [activeIndex, hasVisibleSeries, xValues, viewData, resolved]);

  const tooltipPosition = useMemo(() => {
    if (activeIndex === null) return { x: 0, y: 0 };
    const cx = xScale.center(xValues[activeIndex]) ?? plot.x;
    let top = plot.y + plot.height;
    for (const item of resolved) {
      if (!item.visible) continue;
      const value = item.top[activeIndex];
      if (value === null || value === undefined) continue;
      const yScaleOfItem =
        item.config.yAxisIndex === 1 && hasRightAxis ? yScaleRight : yScale;
      top = Math.min(top, yScaleOfItem.scale(value));
    }
    return { x: cx, y: Math.max(top, plot.y + 8) };
  }, [
    activeIndex,
    xScale,
    xValues,
    plot,
    resolved,
    yScale,
    yScaleRight,
    hasRightAxis,
  ]);

  const totalPoints = resolved.reduce(
    (sum, item) => sum + item.values.length,
    0,
  );
  const useCanvas =
    renderer === 'canvas' ||
    (renderer === 'auto' && totalPoints > CANVAS_THRESHOLD);

  const legendItems = resolved.map((item) => ({
    key: item.key,
    name: item.name,
    color: item.color,
    visible: item.visible,
  }));

  const toggleSeries = useCallback((key: string) => {
    setHiddenKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }, []);

  const autoAriaLabel =
    ariaLabel ??
    `图表：${seriesConfig.map((item) => item.name ?? item.key).join('、') || '数据'}`;

  return (
    <div
      className={classNames(prefixCls('chart'), className)}
      style={{ width, height, ...style }}
      data-aura-chart="cartesian"
    >
      <Legend
        items={legendItems}
        theme={theme}
        config={legend}
        onToggle={toggleSeries}
      />

      <div
        ref={plotRef}
        className={prefixCls('chart__plot')}
        {...pointerHandlers}
        onClick={handleClick}
      >
        {isEmpty || !hasVisibleSeries ? (
          <div className={prefixCls('chart__empty')}>{emptyText}</div>
        ) : size.width > 0 && size.height > 0 ? (
          useCanvas ? (
            <CanvasScene
              nodes={scene}
              width={size.width}
              height={size.height}
            />
          ) : (
            <SvgScene
              nodes={scene}
              width={size.width}
              height={size.height}
              ariaLabel={autoAriaLabel}
            />
          )
        ) : null}

        <Tooltip
          payload={tooltipPayload}
          x={tooltipPosition.x}
          y={tooltipPosition.y}
          containerWidth={size.width}
          containerHeight={size.height}
          theme={theme}
          config={tooltip}
        />
      </div>

      {zoomEnabled && zoomOptions.show !== false ? (
        <div
          className={prefixCls('chart__zoom')}
          style={{ height: zoomOptions.height ?? 26 }}
        >
          <div
            ref={zoomTrackRef}
            className={prefixCls('chart__zoom-track')}
            onPointerDown={(event) => {
              // 点击轨道空白处：把窗口整体平移到点击位置并保持跨度
              const track = zoomTrackRef.current;
              if (!track) return;
              const rect = track.getBoundingClientRect();
              const ratio = (event.clientX - rect.left) / (rect.width || 1);
              const span = zoomRef.current[1] - zoomRef.current[0];
              const start = Math.min(1 - span, Math.max(0, ratio - span / 2));
              applyZoom([start, start + span]);
            }}
          >
            <div
              className={prefixCls('chart__zoom-window')}
              style={{
                left: `${zoomRange[0] * 100}%`,
                width: `${(zoomRange[1] - zoomRange[0]) * 100}%`,
              }}
              onPointerDown={beginDrag('move')}
            >
              <span
                className={classNames(
                  prefixCls('chart__zoom-handle'),
                  prefixCls('chart__zoom-handle--start'),
                )}
                onPointerDown={beginDrag('start')}
              />
              <span
                className={classNames(
                  prefixCls('chart__zoom-handle'),
                  prefixCls('chart__zoom-handle--end'),
                )}
                onPointerDown={beginDrag('end')}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/*
        无障碍数据表：读屏器与 SEO 到此读取真实数值。
        必须套一层 div —— table 的 display 会忽略 height/overflow，
        直接给 table 加 1px 高度挡不住它撑开文档滚动高度。
      */}
      <div className={prefixCls('chart__a11y')}>
        <table className={prefixCls('chart__a11y-table')}>
          <caption>{autoAriaLabel}</caption>
          <thead>
            <tr>
              <th scope="col">{xKey}</th>
              {visibleSeries.map((item) => (
                <th key={item.key} scope="col">
                  {item.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* 用当前视图数据：窗口缩放与采样后表格要和图上看到的一致 */}
            {viewData.slice(0, A11Y_ROW_LIMIT).map((row, rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row">{xValues[rowIndex]}</th>
                {visibleSeries.map((item) => (
                  <td key={item.key}>{item.values[rowIndex] ?? '—'}</td>
                ))}
              </tr>
            ))}
            {viewData.length > A11Y_ROW_LIMIT ? (
              <tr>
                <td colSpan={visibleSeries.length + 1}>
                  {`另有 ${viewData.length - A11Y_ROW_LIMIT} 行数据未列出`}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** 面积填充路径（支持 null 断点与堆叠下边界），与 linePath 保持同步的分段逻辑 */
function areaPathOf(
  points: readonly CurvePoint[],
  baseline: number,
  curve: Parameters<typeof linePath>[1],
  basePoints?: readonly CurvePoint[],
): string {
  const segments: {
    top: { x: number; y: number }[];
    base: { x: number; y: number }[];
  }[] = [];
  let currentTop: { x: number; y: number }[] = [];
  let currentBase: { x: number; y: number }[] = [];

  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    const basePoint = basePoints?.[i] ?? null;
    if (point && (!basePoints || basePoint)) {
      currentTop.push(point);
      if (basePoint) currentBase.push(basePoint);
    } else if (currentTop.length) {
      segments.push({ top: currentTop, base: currentBase });
      currentTop = [];
      currentBase = [];
    }
  }
  if (currentTop.length) {
    segments.push({ top: currentTop, base: currentBase });
  }

  return segments
    .map(({ top: topSeg, base: baseSeg }) => {
      if (!topSeg.length) return '';
      const top = linePath(topSeg, curve);
      if (basePoints && baseSeg.length === topSeg.length) {
        const bottom = linePath(baseSeg.slice().reverse(), curve);
        const reversed = bottom.startsWith('M')
          ? `L${bottom.slice(1)}`
          : bottom;
        return `${top}${reversed}Z`;
      }
      const last = topSeg[topSeg.length - 1];
      const first = topSeg[0];
      return `${top}L${last.x},${baseline}L${first.x},${baseline}Z`;
    })
    .filter(Boolean)
    .join('');
}
