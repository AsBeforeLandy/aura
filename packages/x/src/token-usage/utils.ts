/** 上下文窗口水位级别 */
export type TokenUsageLevel = 'normal' | 'warning' | 'danger';

/** Token 用量输入数据结构 */
export interface TokenUsageData {
  /** 输入 Token 数 */
  inputTokens: number;
  /** 输出 Token 数 */
  outputTokens?: number;
  /** 命中缓存（Prompt Cache）Token 数 */
  cachedTokens?: number;
  /** 深度推理（Reasoning / Thinking）Token 数 */
  reasoningTokens?: number;
  /**
   * 上下文窗口上限
   * @default 128000
   */
  maxTokens?: number;
  /**
   * 警告水位阈值（0~1）
   * @default 0.75
   */
  warningThreshold?: number;
  /**
   * 危险水位阈值（0~1）
   * @default 0.9
   */
  dangerThreshold?: number;
}

/** 各分项在堆叠进度条中的宽度百分比（0~100） */
export interface TokenUsageSegments {
  input: number;
  cached: number;
  output: number;
  reasoning: number;
}

/** 计算后的 Token 统计指标 */
export interface TokenMetrics {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  reasoningTokens: number;
  /** 总消耗 Token 数 */
  totalTokens: number;
  /** 生效的上下文窗口上限 */
  maxTokens: number;
  /** 实际使用占比（可能大于 1） */
  ratio: number;
  /** 钳制到 0~100 的进度百分比（用于进度条填充） */
  percent: number;
  /** 真实百分比整数（超过窗口上限时可大于 100） */
  rawPercent: number;
  /** 当前水位状态 */
  level: TokenUsageLevel;
  /** 堆叠进度条分段宽度百分比 */
  segments: TokenUsageSegments;
}

const DEFAULT_MAX_TOKENS = 128_000;
const DEFAULT_WARNING_THRESHOLD = 0.75;
const DEFAULT_DANGER_THRESHOLD = 0.9;

function sanitizeCount(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.round(value);
}

function clampThreshold(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

/**
 * 格式化 Token 数量（如 `512`、`12.5k`、`128k`、`1.25M`）。
 */
export function formatTokenCount(count: number): string {
  const n = sanitizeCount(count);
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(n);
}

/**
 * 格式化美元费用估算（如 `$0.0142`、`$1.25`、`$0.00`）。
 */
export function formatCostUsd(costUsd?: number): string | null {
  if (typeof costUsd !== 'number' || !Number.isFinite(costUsd) || costUsd < 0) {
    return null;
  }
  if (costUsd === 0) return '$0.00';
  if (costUsd < 1) return `$${costUsd.toFixed(4)}`;
  return `$${costUsd.toFixed(2)}`;
}

/**
 * 计算 Token 总量、窗口占比、水位级别及多段堆叠进度条宽度。
 */
export function computeTokenMetrics(data: TokenUsageData): TokenMetrics {
  const inputTokens = sanitizeCount(data.inputTokens);
  const outputTokens = sanitizeCount(data.outputTokens);
  const cachedTokens = sanitizeCount(data.cachedTokens);
  const reasoningTokens = sanitizeCount(data.reasoningTokens);

  const maxTokens =
    typeof data.maxTokens === 'number' &&
    Number.isFinite(data.maxTokens) &&
    data.maxTokens > 0
      ? Math.round(data.maxTokens)
      : DEFAULT_MAX_TOKENS;

  const totalTokens =
    inputTokens + outputTokens + cachedTokens + reasoningTokens;
  const ratio = totalTokens / maxTokens;
  const rawPercent = Math.round(ratio * 100);
  const percent = Math.min(100, Math.max(0, rawPercent));

  const danger = clampThreshold(data.dangerThreshold, DEFAULT_DANGER_THRESHOLD);
  const warning = Math.min(
    danger,
    clampThreshold(data.warningThreshold, DEFAULT_WARNING_THRESHOLD),
  );

  let level: TokenUsageLevel = 'normal';
  if (ratio >= danger) {
    level = 'danger';
  } else if (ratio >= warning) {
    level = 'warning';
  }

  const denominator = Math.max(maxTokens, totalTokens);
  const segments: TokenUsageSegments =
    totalTokens === 0
      ? { input: 0, cached: 0, output: 0, reasoning: 0 }
      : {
          input: (inputTokens / denominator) * 100,
          cached: (cachedTokens / denominator) * 100,
          output: (outputTokens / denominator) * 100,
          reasoning: (reasoningTokens / denominator) * 100,
        };

  return {
    inputTokens,
    outputTokens,
    cachedTokens,
    reasoningTokens,
    totalTokens,
    maxTokens,
    ratio,
    percent,
    rawPercent,
    level,
    segments,
  };
}
