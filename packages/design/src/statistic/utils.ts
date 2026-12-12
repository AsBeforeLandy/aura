/** 统计数值支持的类型 */
export type StatisticValue = number | string;

/** 数值格式化选项 */
export interface FormatStatisticOptions {
  /** 小数精度位数 */
  precision?: number;
  /** 小数点符号 */
  decimalSeparator?: string;
  /** 千分位分隔符 */
  groupSeparator?: string;
}

/** 格式化后的统计数值结构 */
export interface FormattedStatisticResult {
  /** 是否按数字格式成功解析 */
  isNumeric: boolean;
  /** 负号（'-' 或空字符串） */
  negative: string;
  /** 格式化后的整数部分（含千分位） */
  int: string;
  /** 格式化后的小数部分（不含小数点） */
  decimal: string;
  /** 非数字场景下原样透传的字符串 */
  raw: string;
}

const NUMERIC_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/;

const TIME_UNITS: ReadonlyArray<[string, number]> = [
  ['D', 1000 * 60 * 60 * 24],
  ['H', 1000 * 60 * 60],
  ['m', 1000 * 60],
  ['s', 1000],
  ['S', 1],
];

/** 规范化精度为 [0, 100] 区间内的非负整数 */
function normalizePrecision(precision?: number): number | undefined {
  if (typeof precision !== 'number' || !Number.isFinite(precision)) {
    return undefined;
  }
  return Math.min(100, Math.max(0, Math.floor(precision)));
}

/** 为纯数字整数串添加千分位分隔符 */
function addGroupSeparator(intStr: string, groupSeparator: string): string {
  if (!groupSeparator) {
    return intStr;
  }
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
}

/**
 * 将统计数值格式化为结构化的负号、整数部分（含千分位）与小数部分。
 * 非数字字符串（如 'N/A'、'--'）与 NaN/Infinity 将原样透传。
 */
export function formatStatisticValue(
  value: StatisticValue | undefined,
  options: FormatStatisticOptions = {},
): FormattedStatisticResult {
  const { precision, groupSeparator = ',' } = options;

  if (value === undefined || value === '') {
    return {
      isNumeric: false,
      negative: '',
      int: '',
      decimal: '',
      raw: '',
    };
  }

  const safePrecision = normalizePrecision(precision);

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return {
        isNumeric: false,
        negative: '',
        int: '',
        decimal: '',
        raw: String(value),
      };
    }

    const numericStr =
      safePrecision !== undefined
        ? value.toFixed(safePrecision)
        : String(value);
    const match = NUMERIC_PATTERN.exec(numericStr);
    if (!match) {
      return {
        isNumeric: false,
        negative: '',
        int: '',
        decimal: '',
        raw: numericStr,
      };
    }

    const [, negative, rawInt, rawDecimal = ''] = match;
    return {
      isNumeric: true,
      negative,
      int: addGroupSeparator(rawInt, groupSeparator),
      decimal: rawDecimal,
      raw: numericStr,
    };
  }

  const trimmed = value.trim();
  const match = NUMERIC_PATTERN.exec(trimmed);
  if (!match) {
    return {
      isNumeric: false,
      negative: '',
      int: '',
      decimal: '',
      raw: value,
    };
  }

  const [, negative, rawInt, rawDecimal = ''] = match;
  let decimal = rawDecimal;
  if (safePrecision !== undefined) {
    decimal =
      safePrecision === 0
        ? ''
        : rawDecimal.padEnd(safePrecision, '0').slice(0, safePrecision);
  }

  return {
    isNumeric: true,
    negative,
    int: addGroupSeparator(rawInt, groupSeparator),
    decimal,
    raw: trimmed,
  };
}

/**
 * 将倒计时目标值解析为毫秒时间戳；非法值返回 0。
 */
export function parseCountdownTarget(
  value: number | string | Date | undefined,
): number {
  if (value === undefined) {
    return 0;
  }
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : 0;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return 0;
  }
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : 0;
  }
  const parsed = new Date(trimmed).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * 按模板字符串格式化倒计时剩余毫秒数。
 * 支持占位符：D/DD、H/HH、m/mm、s/ss、SSS，以及 `[文本]` 原样转义。
 * 未声明更大时间单位时，剩余时长会自动累加至当前最大单位（如超过 24 小时的 HH:mm:ss）。
 */
export function formatCountdown(
  remainingMs: number,
  format = 'HH:mm:ss',
): string {
  let left = Math.max(0, Number.isFinite(remainingMs) ? remainingMs : 0);

  // 先提取 [字面量] 片段避免其中的字母被当作时间占位符替换
  const escapedLiterals: string[] = [];
  let template = format.replace(/\[([^\]]*)\]/g, (_, literal: string) => {
    const index = escapedLiterals.length;
    escapedLiterals.push(literal);
    return `\u0000${index}\u0000`;
  });

  for (const [token, unitMs] of TIME_UNITS) {
    const regex = new RegExp(`${token}+`, 'g');
    if (regex.test(template)) {
      const value = Math.floor(left / unitMs);
      left -= value * unitMs;
      template = template.replace(regex, (matched) => {
        const str = String(value);
        if (token === 'S') {
          return str.padStart(3, '0').slice(0, matched.length);
        }
        return str.padStart(matched.length, '0');
      });
    }
  }

  return template.replace(
    /\u0000(\d+)\u0000/g,
    (_, idx: string) => escapedLiterals[Number(idx)] ?? '',
  );
}
