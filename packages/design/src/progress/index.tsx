import React, { forwardRef, useId } from 'react';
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

/** 进度条渐变色对象 */
export interface ProgressGradientColor {
  /** 起始颜色 */
  from: string;
  /** 结束颜色 */
  to: string;
}

/** 自定义进度条颜色（支持单色或渐变对象） */
export type ProgressStrokeColor = string | ProgressGradientColor;

/** 多段成功进度配置 */
export interface ProgressSuccessProps {
  /** 成功段百分比（0~100） */
  percent: number;
  /** 成功段自定义颜色 */
  strokeColor?: string;
}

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
  /** 自定义进度条颜色（支持纯色字符串或 `{ from, to }` 渐变对象） */
  strokeColor?: ProgressStrokeColor;
  /** 自定义轨道底色 */
  trailColor?: string;
  /** 分段进度条总步数（仅 line 模式生效） */
  steps?: number;
  /** 多段成功进度配置 */
  success?: ProgressSuccessProps;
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

function isGradientColor(
  color: ProgressStrokeColor | undefined,
): color is ProgressGradientColor {
  return (
    typeof color === 'object' &&
    color !== null &&
    typeof color.from === 'string' &&
    typeof color.to === 'string'
  );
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
      steps,
      success,
      showInfo = true,
      format,
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const gradientId = useId();
    const safePercent = clampPercent(percent);
    const successPercent =
      success !== undefined ? clampPercent(success.percent) : undefined;

    const resolvedStatus: ProgressStatus =
      status === 'exception'
        ? 'exception'
        : safePercent >= 100
          ? 'success'
          : (status ?? 'normal');

    const isCircular = type === 'circle' || type === 'dashboard';
    const accessibleName = ariaLabel ?? `${safePercent}%`;
    const isGradient = isGradientColor(strokeColor);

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
      Boolean(steps && steps > 0 && !isCircular) &&
        prefixCls('progress-steps-mode'),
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
      const successLength =
        successPercent !== undefined ? (arcLength * successPercent) / 100 : 0;
      const rotation = isDashboard ? 90 + DASHBOARD_GAP_DEGREE / 2 : -90;

      const resolvedCircleStroke = isGradient
        ? `url(#${gradientId})`
        : strokeColor;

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
            {isGradient && (
              <defs>
                <linearGradient
                  id={gradientId}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor={strokeColor.from} />
                  <stop offset="100%" stopColor={strokeColor.to} />
                </linearGradient>
              </defs>
            )}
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
                  resolvedCircleStroke
                    ? {
                        stroke: resolvedCircleStroke,
                        opacity: safePercent === 0 ? 0 : 1,
                      }
                    : { opacity: safePercent === 0 ? 0 : 1 }
                }
              />
              {successPercent !== undefined && successPercent > 0 && (
                <circle
                  className={prefixCls('progress-circle-success')}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  strokeWidth={svgStrokeW}
                  strokeDasharray={`${successLength} ${circumference}`}
                  strokeLinecap="round"
                  style={
                    success?.strokeColor
                      ? { stroke: success.strokeColor }
                      : undefined
                  }
                />
              )}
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

    const lineBgStyle: React.CSSProperties = isGradient
      ? {
          backgroundImage: `linear-gradient(to right, ${strokeColor.from}, ${strokeColor.to})`,
        }
      : strokeColor
        ? { backgroundColor: strokeColor }
        : {};

    // 分段进度条模式
    if (typeof steps === 'number' && Number.isFinite(steps) && steps > 0) {
      const totalSteps = Math.floor(steps);
      const activeSteps = Math.round((safePercent / 100) * totalSteps);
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
          <div className={prefixCls('progress-steps')}>
            {Array.from({ length: totalSteps }).map((_, idx) => {
              const isStepActive = idx < activeSteps;
              return (
                <div
                  key={idx}
                  className={classNames(
                    prefixCls('progress-steps-item'),
                    isStepActive && prefixCls('progress-steps-item-active'),
                  )}
                  style={{
                    height: lineHeight,
                    ...(isStepActive
                      ? lineBgStyle
                      : trailColor
                        ? { backgroundColor: trailColor }
                        : undefined),
                  }}
                />
              );
            })}
          </div>
          {renderInfo()}
        </div>
      );
    }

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
              ...lineBgStyle,
            }}
          />
          {successPercent !== undefined && successPercent > 0 && (
            <div
              className={prefixCls('progress-success-track')}
              style={{
                width: `${successPercent}%`,
                backgroundColor: success?.strokeColor,
              }}
            />
          )}
        </div>
        {renderInfo()}
      </div>
    );
  },
);

Progress.displayName = 'Progress';
