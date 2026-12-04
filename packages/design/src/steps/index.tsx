import React, {
  forwardRef,
  createContext,
  useContext,
  useCallback,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { CheckOutline, Close } from '@aura-react-comp/icons';
import { useComponentSize } from '../config-provider';
import { useLocale } from '../locale';
import './index.less';

/** 步骤状态 */
export type StepStatus = 'wait' | 'process' | 'finish' | 'error';

/** 数据驱动步骤项配置 */
export interface StepItemConfig extends StepProps {
  /** 可选唯一 key */
  key?: React.Key;
}

/* ===== Context ===== */
interface StepsContextValue {
  current: number;
  status: StepStatus;
  percent?: number;
  variant: 'default' | 'dot' | 'navigation';
  size: 'sm' | 'md';
  direction: 'horizontal' | 'vertical';
  labelPlacement: 'horizontal' | 'vertical';
  clickable: boolean;
  onChange?: (current: number) => void;
  totalSteps: number;
}

const StepsContext = createContext<StepsContextValue | null>(null);

function useStepsContext() {
  const ctx = useContext(StepsContext);
  if (!ctx) throw new Error('Steps.Step 必须在 Steps 内部使用');
  return ctx;
}

/* ===== Steps.Step ===== */
export interface StepProps {
  /** 步骤标题 */
  title: React.ReactNode;
  /** 步骤副标题（显示在标题旁） */
  subTitle?: React.ReactNode;
  /** 覆盖步骤状态 */
  status?: StepStatus;
  /** 步骤描述 */
  description?: React.ReactNode;
  /** 自定义图标 */
  icon?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

const Step = forwardRef<HTMLDivElement, StepProps>(
  (
    {
      title,
      subTitle,
      status: itemStatus,
      description,
      icon,
      disabled = false,
      className,
      style,
    },
    ref,
  ) => {
    const {
      current,
      status: rootStatus,
      percent,
      variant,
      size,
      clickable,
      onChange,
    } = useStepsContext();
    const index = useContext(StepIndexContext);

    // 推算每一步实际状态：单项 status 优先 > 当前步继承 rootStatus > 历史步 finish > 未来步 wait
    const resolvedStatus: StepStatus =
      itemStatus ??
      (index < current ? 'finish' : index === current ? rootStatus : 'wait');

    const isCompleted = resolvedStatus === 'finish';
    const isCurrent = index === current;
    const isProcess = resolvedStatus === 'process';
    const isError = resolvedStatus === 'error';
    const isInteractive = clickable && !disabled;

    const handleClick = () => {
      if (!isInteractive) return;
      onChange?.(index);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isInteractive) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick();
      }
    };

    const stepCls = classNames(
      prefixCls('steps-step'),
      isCompleted && prefixCls('steps-step-completed'),
      isCurrent && prefixCls('steps-step-active'),
      prefixCls(`steps-step-${resolvedStatus}`),
      isInteractive && prefixCls('steps-step-clickable'),
      disabled && prefixCls('steps-step-disabled'),
      className,
    );

    const showPercentRing =
      isProcess && percent !== undefined && variant !== 'dot' && !icon;

    const clampedPercent =
      percent !== undefined ? Math.max(0, Math.min(100, percent)) : 0;
    const ringSize = size === 'sm' ? 32 : 40;
    const strokeWidth = 2;
    const radius = (ringSize - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - clampedPercent / 100);

    /* --- 渲染图标区域 --- */
    const renderIcon = () => {
      if (icon) return icon;

      if (variant === 'dot') {
        return <span className={prefixCls('steps-dot-icon')} />;
      }

      if (isError) {
        return (
          <span className={prefixCls('steps-error-icon')}>
            <Close size={14} />
          </span>
        );
      }

      if (isCompleted) {
        return (
          <span className={prefixCls('steps-check')}>
            <CheckOutline size={14} />
          </span>
        );
      }

      return <span className={prefixCls('steps-number')}>{index + 1}</span>;
    };

    const headerInner = (
      <>
        <div className={prefixCls('steps-icon-wrapper')}>
          {showPercentRing && (
            <svg
              className={prefixCls('steps-icon-progress')}
              width={ringSize}
              height={ringSize}
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              aria-hidden="true"
            >
              <circle
                className={prefixCls('steps-icon-progress-track')}
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                strokeWidth={strokeWidth}
              />
              <circle
                className={prefixCls('steps-icon-progress-bar')}
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
          )}
          <div
            className={classNames(
              prefixCls('steps-icon'),
              isCompleted && prefixCls('steps-icon-completed'),
              (isCurrent || isProcess) && prefixCls('steps-icon-active'),
            )}
          >
            {renderIcon()}
          </div>
        </div>
        <div className={prefixCls('steps-step-content')}>
          <div className={prefixCls('steps-step-title')}>
            {title}
            {subTitle && (
              <span className={prefixCls('steps-step-subtitle')}>
                {subTitle}
              </span>
            )}
          </div>
          {description && (
            <div className={prefixCls('steps-step-description')}>
              {description}
            </div>
          )}
        </div>
      </>
    );

    return (
      <div
        ref={ref}
        className={stepCls}
        style={style}
        role="listitem"
        aria-current={isCurrent ? 'step' : undefined}
      >
        {isInteractive ? (
          <div
            className={prefixCls('steps-step-header')}
            role="button"
            tabIndex={0}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
          >
            {headerInner}
          </div>
        ) : (
          <div
            className={prefixCls('steps-step-header')}
            aria-disabled={disabled ? true : undefined}
          >
            {headerInner}
          </div>
        )}
      </div>
    );
  },
);

Step.displayName = 'Steps.Step';

/* ===== StepIndexContext — 用于 Step 获取自己的 index ===== */
const StepIndexContext = React.createContext<number>(0);

/* ===== Steps（主组件） ===== */
export interface StepsProps {
  /** 当前步骤索引（受控，从 0 开始） */
  current?: number;
  /** 默认当前步骤索引（非受控）
   *  @default 0
   */
  defaultCurrent?: number;
  /** 指定当前步骤的状态
   *  @default 'process'
   */
  status?: StepStatus;
  /** 当前 process 步骤的进度条百分比（0 - 100） */
  percent?: number;
  /** 数据驱动步骤项列表 */
  items?: StepItemConfig[];
  /** 标签放置位置
   *  @default 'vertical'
   */
  labelPlacement?: 'horizontal' | 'vertical';
  /** 变体
   *  @default 'default'
   */
  variant?: 'default' | 'dot' | 'navigation';
  /** 尺寸（未传入时继承 ConfigProvider.size）
   *  @default 'md'
   */
  size?: 'sm' | 'md';
  /** 方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 步骤切换回调（传入后步骤变为可点击） */
  onChange?: (current: number) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 子元素 */
  children?: React.ReactNode;
}

const StepsBase = forwardRef<HTMLDivElement, StepsProps>(
  (
    {
      current: controlledCurrent,
      defaultCurrent = 0,
      status = 'process',
      percent,
      items,
      labelPlacement = 'vertical',
      variant = 'default',
      size,
      direction = 'horizontal',
      onChange,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const contextSize = useComponentSize();
    const resolvedSize: 'sm' | 'md' =
      size ?? (contextSize === 'sm' ? 'sm' : 'md');

    const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
    const isControlled = controlledCurrent !== undefined;
    const current = isControlled ? controlledCurrent : internalCurrent;
    const clickable = Boolean(onChange);

    const handleChange = useCallback(
      (next: number) => {
        if (!onChange) return;
        if (!isControlled) setInternalCurrent(next);
        onChange(next);
      },
      [isControlled, onChange],
    );

    const stepNodes = items
      ? items.map((item, idx) => {
          const { key, ...rest } = item;
          return <Step key={key ?? idx} {...rest} />;
        })
      : React.Children.toArray(children);

    const totalSteps = stepNodes.length;

    const ctxValue: StepsContextValue = {
      current,
      status,
      percent,
      variant,
      size: resolvedSize,
      direction,
      labelPlacement,
      clickable,
      onChange: clickable ? handleChange : undefined,
      totalSteps,
    };

    const wrapperCls = classNames(
      prefixCls('steps'),
      prefixCls(`steps-${variant}`),
      prefixCls(`steps-${resolvedSize}`),
      prefixCls(`steps-${direction}`),
      direction === 'horizontal' && prefixCls(`steps-label-${labelPlacement}`),
      className,
    );

    return (
      <StepsContext.Provider value={ctxValue}>
        <div
          ref={ref}
          className={wrapperCls}
          style={style}
          role="list"
          aria-label={locale.steps.ariaLabel}
        >
          {stepNodes.map((child, index) => (
            <StepIndexContext.Provider key={index} value={index}>
              <div className={prefixCls('steps-step-container')}>
                {child}
                {index < totalSteps - 1 && (
                  <div
                    className={classNames(
                      prefixCls('steps-tail'),
                      index < current
                        ? prefixCls('steps-tail-completed')
                        : prefixCls('steps-tail-pending'),
                    )}
                  />
                )}
              </div>
            </StepIndexContext.Provider>
          ))}
        </div>
      </StepsContext.Provider>
    );
  },
);

StepsBase.displayName = 'Steps';

/* ===== 复合组件导出 ===== */
interface StepsComponent extends React.ForwardRefExoticComponent<
  StepsProps & React.RefAttributes<HTMLDivElement>
> {
  Step: typeof Step;
}

const Steps = StepsBase as unknown as StepsComponent;
Steps.Step = Step;

export { Steps };
