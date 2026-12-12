import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  formatCountdown,
  formatStatisticValue,
  parseCountdownTarget,
  type StatisticValue,
} from './utils';
import './index.less';

export type { StatisticValue } from './utils';

/** Statistic 统计数值组件属性 */
export interface StatisticProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title' | 'prefix'
> {
  /** 数值的标题 */
  title?: React.ReactNode;
  /** 数值内容 */
  value?: StatisticValue;
  /** 数值精度（小数位数） */
  precision?: number;
  /**
   * 小数点符号
   * @default '.'
   */
  decimalSeparator?: string;
  /**
   * 千分位分隔符
   * @default ','
   */
  groupSeparator?: string;
  /** 数值前缀 */
  prefix?: React.ReactNode;
  /** 数值后缀 */
  suffix?: React.ReactNode;
  /** 自定义数值格式化渲染函数 */
  formatter?: (value: StatisticValue) => React.ReactNode;
  /**
   * 数值是否处于加载中（展示骨架占位条）
   * @default false
   */
  loading?: boolean;
  /** 自定义数值区域样式 */
  valueStyle?: React.CSSProperties;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** Countdown 倒计时组件属性 */
export interface CountdownProps extends Omit<
  StatisticProps,
  'value' | 'precision' | 'decimalSeparator' | 'groupSeparator' | 'onChange'
> {
  /** 目标时间（毫秒时间戳、日期字符串或 Date 实例） */
  value?: number | string | Date;
  /**
   * 倒计时格式化模板（支持 D/DD、H/HH、m/mm、s/ss、SSS 及 `[转义文本]`）
   * @default 'HH:mm:ss'
   */
  format?: string;
  /** 倒计时归零时触发一次 */
  onFinish?: () => void;
  /** 倒计时剩余毫秒数变化回调 */
  onChange?: (remainingMs: number) => void;
}

const StatisticBase = forwardRef<HTMLDivElement, StatisticProps>(
  (
    {
      title,
      value,
      precision,
      decimalSeparator = '.',
      groupSeparator = ',',
      prefix,
      suffix,
      formatter,
      loading = false,
      valueStyle,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const formatted = useMemo(
      () =>
        formatStatisticValue(value, {
          precision,
          decimalSeparator,
          groupSeparator,
        }),
      [value, precision, decimalSeparator, groupSeparator],
    );

    const rootCls = classNames(
      prefixCls('statistic'),
      loading && prefixCls('statistic-loading'),
      className,
    );

    const renderValueNode = () => {
      if (formatter) {
        return (
          <span className={prefixCls('statistic-content-value')}>
            {formatter(value ?? '')}
          </span>
        );
      }

      if (!formatted.isNumeric) {
        return (
          <span className={prefixCls('statistic-content-value')}>
            {formatted.raw}
          </span>
        );
      }

      return (
        <span className={prefixCls('statistic-content-value')}>
          <span className={prefixCls('statistic-content-value-int')}>
            {formatted.negative}
            {formatted.int}
          </span>
          {formatted.decimal !== '' && (
            <span className={prefixCls('statistic-content-value-decimal')}>
              {decimalSeparator}
              {formatted.decimal}
            </span>
          )}
        </span>
      );
    };

    return (
      <div
        ref={ref}
        className={rootCls}
        style={style}
        aria-busy={loading || undefined}
        {...rest}
      >
        {title !== undefined && title !== null && (
          <div className={prefixCls('statistic-title')}>{title}</div>
        )}
        {loading ? (
          <div className={prefixCls('statistic-skeleton')} aria-hidden="true" />
        ) : (
          <div className={prefixCls('statistic-content')} style={valueStyle}>
            {prefix !== undefined && prefix !== null && (
              <span className={prefixCls('statistic-content-prefix')}>
                {prefix}
              </span>
            )}
            {renderValueNode()}
            {suffix !== undefined && suffix !== null && (
              <span className={prefixCls('statistic-content-suffix')}>
                {suffix}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);

StatisticBase.displayName = 'Statistic';

/** 倒计时组件：按目标时间实时递减并在归零时触发 onFinish */
export const Countdown = forwardRef<HTMLDivElement, CountdownProps>(
  (
    {
      value,
      format = 'HH:mm:ss',
      onFinish,
      onChange,
      formatter,
      ...restStatisticProps
    },
    ref,
  ) => {
    const targetTimestamp = useMemo(() => parseCountdownTarget(value), [value]);
    const [remainingMs, setRemainingMs] = useState<number>(() =>
      Math.max(0, targetTimestamp - Date.now()),
    );

    const onFinishRef = useRef(onFinish);
    onFinishRef.current = onFinish;
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const finishedRef = useRef(false);

    useEffect(() => {
      const initialRemaining = Math.max(0, targetTimestamp - Date.now());
      setRemainingMs(initialRemaining);
      finishedRef.current = initialRemaining <= 0;

      if (initialRemaining <= 0) {
        return undefined;
      }

      const hasMs = /S/.test(format.replace(/\[[^\]]*\]/g, ''));
      const stepMs = hasMs ? 33 : 1000;
      let timerId: ReturnType<typeof setTimeout> | null = null;

      const tick = () => {
        const nextRemaining = Math.max(0, targetTimestamp - Date.now());
        setRemainingMs(nextRemaining);
        onChangeRef.current?.(nextRemaining);

        if (nextRemaining <= 0) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            onFinishRef.current?.();
          }
          timerId = null;
          return;
        }

        const delay = Math.min(stepMs, nextRemaining);
        timerId = setTimeout(tick, delay);
      };

      timerId = setTimeout(tick, Math.min(stepMs, initialRemaining));

      return () => {
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
      };
    }, [targetTimestamp, format]);

    const formattedText = useMemo(
      () => formatCountdown(remainingMs, format),
      [remainingMs, format],
    );

    const resolvedFormatter = useMemo(() => {
      if (formatter) {
        return () => formatter(formattedText);
      }
      return () => formattedText;
    }, [formatter, formattedText]);

    return (
      <StatisticBase
        ref={ref}
        {...restStatisticProps}
        value={formattedText}
        formatter={resolvedFormatter}
      />
    );
  },
);

Countdown.displayName = 'Countdown';

type StatisticCompoundComponent = React.ForwardRefExoticComponent<
  StatisticProps & React.RefAttributes<HTMLDivElement>
> & {
  Countdown: typeof Countdown;
};

export const Statistic = StatisticBase as StatisticCompoundComponent;
Statistic.Countdown = Countdown;

export default Statistic;
