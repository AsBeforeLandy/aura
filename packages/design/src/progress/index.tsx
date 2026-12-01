import React, { forwardRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  CheckCircleFilled,
  CloseCircleFilled,
  CheckOutline,
  Close,
} from '@aura-react-comp/icons';
import './index.less';

/** 进度条展示形态 */
export type ProgressType = 'line' | 'circle' | 'dashboard';

/** 进度条状态 */
export type ProgressStatus = 'normal' | 'active' | 'success' | 'exception';

/** 进度条尺寸 */
export type ProgressSize = 'sm' | 'md' | number;

export interface ProgressProps {
  /** 当前进度百分比（自动夹紧在 0~100，非有限数兜底 0）
   *  @default 0
   */
  percent?: number;
  /** 进度条形态
   *  @default 'line'
   */
  type?: ProgressType;
  /** 进度条状态；当 percent >= 100 且未显式传入 exception 时自动转为 success */
  status?: ProgressStatus;
  /** 尺寸；line 模式控制条高，circle / dashboard 模式控制直径
   *  @default 'md'
   */
  size?: ProgressSize;
  /** 进度条线宽（像素） */
  strokeWidth?: number;
  /** 自定义进度条颜色 */
  strokeColor?: string;
  /** 自定义轨道底色 */
  trailColor?: string;
  /** 是否展示进度数值或状态图标
   *  @default true
   */
  showInfo?: boolean;
  /** 自定义进度信息格式化函数 */
  format?: (percent: number) => React.ReactNode;
  /** 无障碍名称 */
  'aria-label'?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 清洗进度百分比：非有限数归零，结果夹紧在 [0, 100] */
function clampPercent(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

const CIRCLE_SIZE_MAP: Record<'sm' | 'md', number> = {
  sm: 80,
  md: 120,
};

const DASHBOARD_GAP_DEGREE = 75;

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      percent = 0,
      type = 'line',
      status,
      size = 'md',
      strokeWidth,
      strokeColor,
      trailColor,
      showInfo = true,
      format,
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const safePercent = clampPercent(percent);
    const resolvedStatus: ProgressStatus =
      status === 'exception'
        ? 'exception'
        : safePercent >= 100
          ? 'success'
          : (status ?? 'normal');

    const isCircular = type === 'circle' || type === 'dashboard';
    const accessibleName = ariaLabel ?? `${safePercent}%`;

    const renderInfo = () => {
      if (!showInfo) return null;
      if (format) {
        return (
          <span className={prefixCls('progress-text')}>
            {format(safePercent)}
          </span>
        );
      }
      if (resolvedStatus === 'success') {
        return (
          <span className={prefixCls('progress-text')} aria-hidden="true">
            {isCircular ? (
              <CheckOutline size={22} />
            ) : (
              <CheckCircleFilled size={14} />
            )}
          </span>
        );
      }
      if (resolvedStatus === 'exception') {
        return (
          <span className={prefixCls('progress-text')} aria-hidden="true">
            {isCircular ? <Close size={22} /> : <CloseCircleFilled size={14} />}
          </span>
        );
      }
      return (
        <span className={prefixCls('progress-text')}>{`${safePercent}%`}</span>
      );
    };

    const rootCls = classNames(
      prefixCls('progress'),
      prefixCls(`progress-${type}`),
      prefixCls(`progress-status-${resolvedStatus}`),
      typeof size === 'string' && prefixCls(`progress-${size}`),
      showInfo && prefixCls('progress-show-info'),
      className,
    );

    if (isCircular) {
      const diameter =
        typeof size === 'number' && Number.isFinite(size) && size > 0
          ? size
          : CIRCLE_SIZE_MAP[typeof size === 'string' ? size : 'md'];
      const svgStrokeW =
        typeof strokeWidth === 'number' &&
        Number.isFinite(strokeWidth) &&
        strokeWidth > 0
          ? strokeWidth
          : 6;
      const radius = Math.max(1, 50 - svgStrokeW / 2);
      const circumference = 2 * Math.PI * radius;
      const isDashboard = type === 'dashboard';
      const arcLength = isDashboard
        ? circumference * ((360 - DASHBOARD_GAP_DEGREE) / 360)
        : circumference;
      const progressLength = (arcLength * safePercent) / 100;
      const rotation = isDashboard ? 90 + DASHBOARD_GAP_DEGREE / 2 : -90;

      return (
        <div
          ref={ref}
          className={rootCls}
          style={{ width: diameter, height: diameter, ...style }}
          role="progressbar"
          aria-valuenow={safePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={accessibleName}
        >
          <svg
            className={prefixCls('progress-svg')}
            viewBox="0 0 100 100"
            width={diameter}
            height={diameter}
            aria-hidden="true"
          >
            <g transform={`rotate(${rotation} 50 50)`}>
              <circle
                className={prefixCls('progress-circle-trail')}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth={svgStrokeW}
                strokeDasharray={
                  isDashboard ? `${arcLength} ${circumference}` : undefined
                }
                strokeLinecap="round"
                style={trailColor ? { stroke: trailColor } : undefined}
              />
              <circle
                className={prefixCls('progress-circle-path')}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth={svgStrokeW}
                strokeDasharray={`${progressLength} ${circumference}`}
                strokeLinecap="round"
                style={
                  strokeColor
                    ? {
                        stroke: strokeColor,
                        opacity: safePercent === 0 ? 0 : 1,
                      }
                    : { opacity: safePercent === 0 ? 0 : 1 }
                }
              />
            </g>
          </svg>
          {showInfo && (
            <div className={prefixCls('progress-circle-info')}>
              {renderInfo()}
            </div>
          )}
        </div>
      );
    }

    const lineHeight =
      typeof strokeWidth === 'number' &&
      Number.isFinite(strokeWidth) &&
      strokeWidth > 0
        ? strokeWidth
        : typeof size === 'number' && Number.isFinite(size) && size > 0
          ? size
          : size === 'sm'
            ? 6
            : 8;

    return (
      <div
        ref={ref}
        className={rootCls}
        style={style}
        role="progressbar"
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={accessibleName}
      >
        <div
          className={prefixCls('progress-rail')}
          style={{
            height: lineHeight,
            backgroundColor: trailColor,
          }}
        >
          <div
            className={prefixCls('progress-track')}
            style={{
              width: `${safePercent}%`,
              backgroundColor: strokeColor,
            }}
          />
        </div>
        {renderInfo()}
      </div>
    );
  },
);

Progress.displayName = 'Progress';
