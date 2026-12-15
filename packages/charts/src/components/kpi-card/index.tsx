import React, { useId, useMemo } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { formatNumber } from '../../core/format';
import { extentOf } from '../../core/scale';
import { areaPath, linePath } from '../../core/shape';
import './index.less';

/** 指标趋势方向 */
export type KpiTrend = 'up' | 'down' | 'flat';

/** 迷你趋势图形态 */
export type KpiSparklineType = 'line' | 'area' | 'bar';

/** 指标卡语义状态 */
export type KpiCardStatus = 'default' | 'success' | 'warning' | 'danger';

/** KpiCard 核心指标卡属性 */
export interface KpiCardProps {
  /** 指标标题 */
  title: React.ReactNode;
  /** 核心指标值（数字将自动千分位格式化，字符串原样输出） */
  value: number | string;
  /** 指标前缀（如货币符号） */
  prefix?: React.ReactNode;
  /** 指标后缀 */
  suffix?: React.ReactNode;
  /** 指标单位 */
  unit?: string;
  /** 同比 / 环比变化值 */
  delta?: string | number;
  /** 变化值说明标签（如“较昨日”） */
  deltaLabel?: string;
  /** 趋势方向；缺省时按 delta 正负自动推导 */
  trend?: KpiTrend;
  /** 迷你趋势数值序列（纯 SVG 渲染） */
  sparkline?: number[];
  /** 迷你趋势图形态，默认 `'area'` */
  sparklineType?: KpiSparklineType;
  /** 目标完成进度（0~100） */
  progress?: number;
  /** 语义状态，默认 `'default'` */
  status?: KpiCardStatus;
  /** 加载骨架态 */
  loading?: boolean;
  /** 选中高亮态 */
  active?: boolean;
  /** 点击交互回调 */
  onClick?: () => void;
  /** 右上角附加区域 */
  extra?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const SPARK_W = 96;
const SPARK_H = 36;
const SPARK_PAD = 2;

const STATUS_COLOR: Record<KpiCardStatus, string> = {
  default: 'var(--aura-primary-600, #7c3aed)',
  success: 'var(--aura-success, #10b981)',
  warning: 'var(--aura-warning, #f59e0b)',
  danger: 'var(--aura-danger, #ef4444)',
};

const TREND_SYMBOL: Record<KpiTrend, string> = {
  up: '▲',
  down: '▼',
  flat: '—',
};

const TREND_LABEL: Record<KpiTrend, string> = {
  up: '上升',
  down: '下降',
  flat: '持平',
};

/** 缺省时根据 delta 正负自动推导趋势 */
function inferTrend(delta?: string | number): KpiTrend {
  if (delta === undefined || delta === null) return 'flat';
  if (typeof delta === 'number') {
    if (!Number.isFinite(delta) || delta === 0) return 'flat';
    return delta > 0 ? 'up' : 'down';
  }
  const text = delta.trim();
  if (!text) return 'flat';
  if (text.startsWith('-') || text.startsWith('−')) return 'down';
  if (text.startsWith('+')) return 'up';
  const matched = /-?\d+(?:\.\d+)?/.exec(text);
  if (!matched) return 'flat';
  const parsed = Number(matched[0]);
  if (!Number.isFinite(parsed) || parsed === 0) return 'flat';
  return parsed > 0 ? 'up' : 'down';
}

/** 格式化变化值展示文案 */
function formatDelta(delta: string | number): string {
  if (typeof delta === 'number') {
    if (!Number.isFinite(delta)) return '0';
    return delta > 0 ? `+${formatNumber(delta)}` : formatNumber(delta);
  }
  return delta;
}

/** 零依赖纯 SVG 迷你趋势图 */
function MiniSparkline({
  data,
  type,
  color,
}: {
  data: number[];
  type: KpiSparklineType;
  color: string;
}) {
  const gradId = useId();

  const geometry = useMemo(() => {
    const valid = data.filter((v) => Number.isFinite(v));
    if (!valid.length) return null;
    const [min, max] = extentOf(valid);
    const span = max - min || 1;
    const innerW = SPARK_W - SPARK_PAD * 2;
    const innerH = SPARK_H - SPARK_PAD * 2;
    const points = valid.map((val, idx) => ({
      x:
        valid.length === 1
          ? SPARK_W / 2
          : SPARK_PAD + (idx / (valid.length - 1)) * innerW,
      y: SPARK_PAD + innerH - ((val - min) / span) * innerH,
    }));
    return {
      points,
      lineD: linePath(points, 'smooth'),
      areaD: areaPath(points, SPARK_H - SPARK_PAD, 'smooth'),
    };
  }, [data]);

  if (!geometry) return null;

  const { points, lineD, areaD } = geometry;
  const barSlot = SPARK_W / Math.max(points.length, 1);
  const barWidth = Math.max(2, Math.min(10, barSlot * 0.62));
  const bottomY = SPARK_H - SPARK_PAD;

  return (
    <svg
      className={prefixCls('kpi-card__sparkline')}
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      role="img"
      aria-label={`迷你趋势图，共 ${points.length} 个数据点`}
    >
      {type === 'area' ? (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
      ) : null}

      {type === 'bar' ? (
        points.map((pt, idx) => {
          const barHeight = Math.max(2, bottomY - pt.y);
          return (
            <rect
              key={idx}
              x={idx * barSlot + (barSlot - barWidth) / 2}
              y={bottomY - barHeight}
              width={barWidth}
              height={barHeight}
              rx={1.5}
              fill={color}
              opacity={idx === points.length - 1 ? 1 : 0.72}
            />
          );
        })
      ) : (
        <>
          {type === 'area' ? <path d={areaD} fill={`url(#${gradId})`} /> : null}
          <path
            d={lineD}
            fill="none"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/**
 * 核心指标卡（KpiCard）。
 *
 * 面向数据大屏与监控总览场景，聚合主指标值、同比/环比趋势、
 * 纯 SVG 迷你趋势图与目标完成进度条。
 */
export function KpiCard({
  title,
  value,
  prefix,
  suffix,
  unit,
  delta,
  deltaLabel,
  trend,
  sparkline,
  sparklineType = 'area',
  progress,
  status = 'default',
  loading = false,
  active = false,
  onClick,
  extra,
  className,
  style,
}: KpiCardProps) {
  const resolvedTrend = trend ?? inferTrend(delta);
  const sparkColor = STATUS_COLOR[status];
  const clickable = typeof onClick === 'function';

  const clampedProgress =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(100, Math.round(progress)))
      : null;

  const formattedValue =
    typeof value === 'number' && Number.isFinite(value)
      ? formatNumber(value)
      : String(value);

  const rootClassName = classNames(
    prefixCls('kpi-card'),
    status !== 'default' && prefixCls(`kpi-card--${status}`),
    clickable && prefixCls('kpi-card--clickable'),
    active && prefixCls('kpi-card--active'),
    className,
  );

  const cardBody = loading ? (
    <>
      <span
        className={classNames(
          prefixCls('kpi-card__skeleton-line'),
          prefixCls('kpi-card__skeleton-line--title'),
        )}
      />
      <span
        className={classNames(
          prefixCls('kpi-card__skeleton-line'),
          prefixCls('kpi-card__skeleton-line--value'),
        )}
      />
      <span
        className={classNames(
          prefixCls('kpi-card__skeleton-line'),
          prefixCls('kpi-card__skeleton-line--sub'),
        )}
      />
    </>
  ) : (
    <>
      <div className={prefixCls('kpi-card__header')}>
        <div className={prefixCls('kpi-card__title')}>{title}</div>
        {extra ? (
          <div className={prefixCls('kpi-card__extra')}>{extra}</div>
        ) : null}
      </div>

      <div className={prefixCls('kpi-card__body')}>
        <div className={prefixCls('kpi-card__metric')}>
          <div className={prefixCls('kpi-card__value-row')}>
            {prefix !== undefined && prefix !== null ? (
              <span className={prefixCls('kpi-card__prefix')}>{prefix}</span>
            ) : null}
            <span className={prefixCls('kpi-card__value')}>
              {formattedValue}
            </span>
            {suffix !== undefined && suffix !== null ? (
              <span className={prefixCls('kpi-card__suffix')}>{suffix}</span>
            ) : null}
            {unit ? (
              <span className={prefixCls('kpi-card__unit')}>{unit}</span>
            ) : null}
          </div>

          {delta !== undefined || deltaLabel ? (
            <div className={prefixCls('kpi-card__delta-row')}>
              {delta !== undefined ? (
                <span
                  className={classNames(
                    prefixCls('kpi-card__delta'),
                    prefixCls(`kpi-card__delta--${resolvedTrend}`),
                  )}
                  aria-label={`${TREND_LABEL[resolvedTrend]} ${formatDelta(delta)}`}
                >
                  <span aria-hidden="true">{TREND_SYMBOL[resolvedTrend]}</span>
                  <span>{formatDelta(delta)}</span>
                </span>
              ) : null}
              {deltaLabel ? (
                <span className={prefixCls('kpi-card__delta-label')}>
                  {deltaLabel}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {sparkline && sparkline.length > 0 ? (
          <MiniSparkline
            data={sparkline}
            type={sparklineType}
            color={sparkColor}
          />
        ) : null}
      </div>

      {clampedProgress !== null ? (
        <div className={prefixCls('kpi-card__progress')}>
          <div
            className={prefixCls('kpi-card__progress-track')}
            role="progressbar"
            aria-valuenow={clampedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`完成进度 ${clampedProgress}%`}
          >
            <div
              className={classNames(
                prefixCls('kpi-card__progress-fill'),
                status !== 'default' &&
                  prefixCls(`kpi-card__progress-fill--${status}`),
              )}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
          <span className={prefixCls('kpi-card__progress-text')}>
            {clampedProgress}%
          </span>
        </div>
      ) : null}
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        className={rootClassName}
        style={style}
        data-aura-kpi-card=""
        data-status={status}
        aria-pressed={active}
        aria-busy={loading || undefined}
        aria-label={typeof title === 'string' ? title : undefined}
        onClick={onClick}
      >
        {cardBody}
      </button>
    );
  }

  return (
    <div
      className={rootClassName}
      style={style}
      data-aura-kpi-card=""
      data-status={status}
      role="region"
      aria-busy={loading || undefined}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      {cardBody}
    </div>
  );
}

KpiCard.displayName = 'KpiCard';
