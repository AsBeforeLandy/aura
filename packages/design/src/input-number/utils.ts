/**
 * InputNumber 纯函数数值工具层（不依赖 React，可直接单测）。
 * 解决 JS IEEE-754 浮点步进误差（如 0.1 + 0.2 = 0.30000000000000004）、
 * 定点四舍五入、上下界夹紧与自定义格式化/解析。
 */

/** 将 -0 归一化为 0 */
export function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

/** 计算有限数字的小数位数（兼容科学计数法如 1e-7） */
export function getDecimalPlaces(num: number): number {
  if (!Number.isFinite(num)) return 0;
  const str = String(num).toLowerCase();
  const [mantissa, expPart] = str.split('e');
  const dotIdx = mantissa.indexOf('.');
  const mantissaDecimals = dotIdx >= 0 ? mantissa.length - dotIdx - 1 : 0;
  const exponent = expPart ? parseInt(expPart, 10) : 0;
  return Math.max(0, mantissaDecimals - exponent);
}

/** 按指定小数位做精确四舍五入 */
export function roundToPrecision(num: number, precision: number): number {
  if (!Number.isFinite(num)) return 0;
  const dp = Math.max(0, Math.min(20, Math.floor(precision)));
  const str = String(num);
  if (!str.includes('e') && !str.includes('E')) {
    const shifted = Number(`${str}e${dp}`);
    if (Number.isFinite(shifted)) {
      return normalizeZero(Number(`${Math.round(shifted)}e-${dp}`));
    }
  }
  return normalizeZero(Number(num.toFixed(dp)));
}

/** 无浮点误差加法：自动对齐小数位，指定 precision 时按 precision 截断四舍五入 */
export function addNumbers(
  base: number,
  offset: number,
  precision?: number,
): number {
  const dp =
    precision !== undefined && Number.isFinite(precision)
      ? Math.max(0, Math.floor(precision))
      : Math.max(getDecimalPlaces(base), getDecimalPlaces(offset));
  return roundToPrecision(base + offset, dp);
}

/** 将数值夹紧到 [min, max] 区间 */
export function clampNumber(num: number, min?: number, max?: number): number {
  let result = num;
  if (min !== undefined && Number.isFinite(min) && result < min) {
    result = min;
  }
  if (max !== undefined && Number.isFinite(max) && result > max) {
    result = max;
  }
  return normalizeZero(result);
}

/** 校验并兜底步长（非法或非正数时回落为 1） */
export function resolveSafeStep(step?: number): number {
  return typeof step === 'number' && Number.isFinite(step) && step > 0
    ? step
    : 1;
}

/** 将内部数值格式化为输入框展示字符串 */
export function formatNumberValue(
  value: number | null | undefined,
  precision?: number,
  formatter?: (value: number | string | undefined) => string,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '';
  }
  const hasPrecision =
    precision !== undefined && Number.isFinite(precision) && precision >= 0;
  const rawStr = hasPrecision
    ? value.toFixed(Math.min(20, Math.floor(precision)))
    : String(normalizeZero(value));
  return formatter ? formatter(rawStr) : rawStr;
}

const STRICT_NUMBER_RE = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

export interface ParsedNumberResult {
  empty: boolean;
  valid: boolean;
  value: number | null;
}

/** 解析用户输入文本（支持自定义 parser） */
export function parseNumberText(
  text: string,
  parser?: (displayValue: string | undefined) => number | string,
): ParsedNumberResult {
  const parsed = parser ? parser(text) : text;

  if (parsed === null || parsed === undefined) {
    return { empty: true, valid: true, value: null };
  }

  if (typeof parsed === 'number') {
    return Number.isFinite(parsed)
      ? { empty: false, valid: true, value: normalizeZero(parsed) }
      : { empty: false, valid: false, value: null };
  }

  const trimmed = String(parsed).trim();
  if (trimmed === '') {
    return { empty: true, valid: true, value: null };
  }

  if (!STRICT_NUMBER_RE.test(trimmed)) {
    return { empty: false, valid: false, value: null };
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { empty: false, valid: false, value: null };
  }

  return { empty: false, valid: true, value: normalizeZero(num) };
}
