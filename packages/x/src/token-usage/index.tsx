import { useMemo } from 'react';
import type { CSSProperties, FC } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { computeTokenMetrics, formatCostUsd, formatTokenCount } from './utils';
import type { TokenUsageData, TokenUsageLevel } from './utils';
import './index.less';

export { computeTokenMetrics, formatTokenCount } from './utils';
export type { TokenUsageData, TokenUsageLevel } from './utils';

export interface TokenUsageProps extends TokenUsageData {
  /** 可选费用估算（美元，如 `0.0142` 展示为 `$0.0142`） */
  costUsd?: number;
  /**
   * 紧凑单行胶囊模式，适合嵌入对话顶栏或输入框旁
   * @default false
   */
  compact?: boolean;
  /**
   * 是否展示多段堆叠进度条与分类图例（Input / Cached / Output / Reasoning）
   * @default true
   */
  showBreakdown?: boolean;
  /** 压缩上下文快捷回调（传入后展示压缩按钮） */
  onCompact?: () => void;
  /**
   * 压缩上下文按钮文案
   * @default '压缩上下文'
   */
  compactLabel?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-token-usage');
const c = (s: string) => `${B}${s}`;

const LEVEL_LABELS: Record<TokenUsageLevel, string> = {
  normal: '正常',
  warning: '接近上限',
  danger: '即将溢出',
};

export const TokenUsage: FC<TokenUsageProps> = ({
  inputTokens,
  outputTokens,
  cachedTokens,
  reasoningTokens,
  maxTokens = 128_000,
  warningThreshold = 0.75,
  dangerThreshold = 0.9,
  costUsd,
  compact = false,
  showBreakdown = true,
  onCompact,
  compactLabel = '压缩上下文',
  className,
  style,
}) => {
  const metrics = useMemo(
    () =>
      computeTokenMetrics({
        inputTokens,
        outputTokens,
        cachedTokens,
        reasoningTokens,
        maxTokens,
        warningThreshold,
        dangerThreshold,
      }),
    [
      inputTokens,
      outputTokens,
      cachedTokens,
      reasoningTokens,
      maxTokens,
      warningThreshold,
      dangerThreshold,
    ],
  );

  const costText = formatCostUsd(costUsd);
  const totalText = formatTokenCount(metrics.totalTokens);
  const maxText = formatTokenCount(metrics.maxTokens);
  const valueText = `${metrics.rawPercent}%，已使用 ${totalText} / ${maxText} Token`;

  const renderProgressBar = () => (
    <div
      className={c('-track')}
      role="progressbar"
      aria-label="上下文 Token 用量"
      aria-valuenow={metrics.totalTokens}
      aria-valuemin={0}
      aria-valuemax={metrics.maxTokens}
      aria-valuetext={valueText}
    >
      {showBreakdown ? (
        <>
          {metrics.segments.input > 0 && (
            <div
              className={classNames(c('-seg'), c('-seg--input'))}
              style={{ width: `${metrics.segments.input}%` }}
            />
          )}
          {metrics.segments.cached > 0 && (
            <div
              className={classNames(c('-seg'), c('-seg--cached'))}
              style={{ width: `${metrics.segments.cached}%` }}
            />
          )}
          {metrics.segments.output > 0 && (
            <div
              className={classNames(c('-seg'), c('-seg--output'))}
              style={{ width: `${metrics.segments.output}%` }}
            />
          )}
          {metrics.segments.reasoning > 0 && (
            <div
              className={classNames(c('-seg'), c('-seg--reasoning'))}
              style={{ width: `${metrics.segments.reasoning}%` }}
            />
          )}
        </>
      ) : (
        <div
          className={classNames(c('-seg'), c(`-seg--level-${metrics.level}`))}
          style={{ width: `${metrics.percent}%` }}
        />
      )}
    </div>
  );

  const compactButton = onCompact ? (
    <button
      type="button"
      className={classNames(
        c('-compact-btn'),
        metrics.level !== 'normal' && c('-compact-btn--alert'),
      )}
      onClick={onCompact}
    >
      {compactLabel}
    </button>
  ) : null;

  if (compact) {
    return (
      <div
        className={classNames(
          B,
          c('--compact'),
          c(`--${metrics.level}`),
          className,
        )}
        style={style}
      >
        <span
          className={classNames(c('-dot'), c(`-dot--${metrics.level}`))}
          aria-hidden="true"
        />
        <span className={c('-compact-text')}>
          {`${totalText} / ${maxText}`}
        </span>
        <span className={c('-percent')}>{`${metrics.rawPercent}%`}</span>
        <div className={c('-mini-bar')}>{renderProgressBar()}</div>
        {costText && <span className={c('-cost')}>{costText}</span>}
        {compactButton}
      </div>
    );
  }

  const breakdownItems = [
    {
      key: 'input',
      label: '输入',
      value: metrics.inputTokens,
      alwaysShow: true,
    },
    {
      key: 'cached',
      label: '缓存',
      value: metrics.cachedTokens,
      alwaysShow: false,
    },
    {
      key: 'output',
      label: '输出',
      value: metrics.outputTokens,
      alwaysShow: true,
    },
    {
      key: 'reasoning',
      label: '推理',
      value: metrics.reasoningTokens,
      alwaysShow: false,
    },
  ].filter((item) => item.alwaysShow || item.value > 0);

  return (
    <section
      aria-label="上下文 Token 用量统计"
      className={classNames(B, c(`--${metrics.level}`), className)}
      style={style}
    >
      <div className={c('-header')}>
        <div className={c('-title-group')}>
          <span className={c('-title')}>{'上下文用量'}</span>
          <span
            className={classNames(c('-level'), c(`-level--${metrics.level}`))}
          >
            {LEVEL_LABELS[metrics.level]}
          </span>
          {costText && <span className={c('-cost')}>{costText}</span>}
        </div>

        <div className={c('-right')}>
          <span className={c('-summary')}>
            {`${totalText} / ${maxText} (${metrics.rawPercent}%)`}
          </span>
          {compactButton}
        </div>
      </div>

      {renderProgressBar()}

      {showBreakdown && (
        <ul className={c('-legend')} aria-label="Token 分类明细">
          {breakdownItems.map((item) => (
            <li key={item.key} className={c('-legend-item')}>
              <span
                className={classNames(c('-swatch'), c(`-swatch--${item.key}`))}
                aria-hidden="true"
              />
              <span className={c('-legend-label')}>{item.label}</span>
              <span className={c('-legend-value')}>
                {formatTokenCount(item.value)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

TokenUsage.displayName = 'TokenUsage';
