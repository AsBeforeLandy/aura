/** 日期选择器粒度模式 */
export type DatePickerMode = 'date' | 'month' | 'year' | 'quarter';

/** 单日期选择器接受的值类型 */
export type DatePickerValue = Date | string | null;

/** 日期范围选择器值类型 */
export type DateRangeValue = [Date | null, Date | null];

/** 月历单元格模型（42 格固定 6×7 矩阵） */
export interface CalendarCell {
  /** 单元格对应的日期对象（本地 00:00:00） */
  date: Date;
  /** 唯一键值（YYYY-MM-DD） */
  key: string;
  /** 当月日序号（1~31） */
  day: number;
  /** 是否属于当前浏览月份 */
  isCurrentMonth: boolean;
  /** 是否为今日 */
  isToday: boolean;
}

/** 年份面板单元格模型（12 年一屏） */
export interface YearCell {
  /** 年份数值 */
  year: number;
  /** 是否为今年 */
  isCurrentYear: boolean;
}

/** 禁用日期判断配置 */
export interface DateDisableOptions {
  minDate?: Date | null;
  maxDate?: Date | null;
  disabledDate?: (date: Date) => boolean;
}

/** 判断值是否为有效 Date 实例 */
export function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

/** 将日期归一化为本地当天 00:00:00，消除时分秒干扰 */
export function toStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** 克隆日期并保留时分秒（毫秒归零） */
export function cloneDateWithTime(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    0,
  );
}

/** 获取本地今日 00:00:00 */
export function getToday(): Date {
  return toStartOfDay(new Date());
}

/** 按天数偏移生成新日期（保留原有时分秒） */
export function addDays(date: Date, delta: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + delta,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    0,
  );
}

/** 获取日期所在季度（1~4） */
export function getQuarter(date: Date): number {
  return Math.floor(date.getMonth() / 3) + 1;
}

/** 判断格式字符串是否包含时间令牌 */
export function hasTimeTokens(format: string): boolean {
  return /HH|mm|ss/.test(format);
}

/** 根据 picker 粒度与 showTime 推导默认格式模板 */
export function getDefaultFormat(
  picker: DatePickerMode = 'date',
  showTime = false,
): string {
  switch (picker) {
    case 'year':
      return 'YYYY';
    case 'quarter':
      return 'YYYY-Q';
    case 'month':
      return 'YYYY-MM';
    case 'date':
    default:
      return showTime ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD';
  }
}

/** 补齐两位数字 */
export function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

/** 补齐四位年份 */
function pad4(num: number): string {
  return String(num).padStart(4, '0');
}

/**
 * 按指定格式字符串格式化日期
 * 支持令牌：YYYY / MM / DD / HH / mm / ss / Q（季度输出 Q1~Q4）
 */
export function formatDate(
  date: Date | null | undefined,
  format = 'YYYY-MM-DD',
): string {
  if (!isValidDate(date)) return '';
  const year = pad4(date.getFullYear());
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  const quarter = `Q${getQuarter(date)}`;
  return format
    .replace(/YYYY/g, year)
    .replace(/MM/g, month)
    .replace(/DD/g, day)
    .replace(/HH/g, hours)
    .replace(/mm/g, minutes)
    .replace(/ss/g, seconds)
    .replace(/Q/g, quarter);
}

/** 校验年月日时分秒组合是否真实存在（防止 2026-02-30 静默溢出） */
function createValidatedDate(
  year: number,
  month: number,
  day: number,
  hours = 0,
  minutes = 0,
  seconds = 0,
): Date | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds) ||
    year < 100 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    return null;
  }
  const candidate = new Date(year, month - 1, day, hours, minutes, seconds, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return candidate;
}

type FormatToken = 'YYYY' | 'MM' | 'DD' | 'HH' | 'mm' | 'ss' | 'Q';

/** 按指定 format 安全解析日期/时间字符串 */
export function parseDateByFormat(
  raw: string,
  format = 'YYYY-MM-DD',
): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const tokens: FormatToken[] = [];
  const escaped = format.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = escaped.replace(/YYYY|MM|DD|HH|mm|ss|Q/g, (token) => {
    tokens.push(token as FormatToken);
    if (token === 'YYYY') return '(\\d{4})';
    if (token === 'Q') return 'Q?([1-4])';
    return '(\\d{1,2})';
  });

  if (tokens.length === 0) return null;

  const match = new RegExp(`^${pattern}$`, 'i').exec(trimmed);
  if (!match) return null;

  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;
  let quarter: number | null = null;
  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const val = Number(match[i + 1]);
    const token = tokens[i];
    if (token === 'YYYY') year = val;
    else if (token === 'MM') month = val;
    else if (token === 'DD') day = val;
    else if (token === 'Q') quarter = val;
    else if (token === 'HH') hours = val;
    else if (token === 'mm') minutes = val;
    else if (token === 'ss') seconds = val;
  }

  if (year === null) return null;

  // 若格式本身不含月/日（如 YYYY、YYYY-MM、YYYY-Q），合理补全首月/首日
  const hasMonthToken = tokens.includes('MM');
  const hasDayToken = tokens.includes('DD');
  const hasQuarterToken = tokens.includes('Q');

  if (hasQuarterToken) {
    if (quarter === null || quarter < 1 || quarter > 4) return null;
    month = (quarter - 1) * 3 + 1;
    day = 1;
  } else {
    if (hasMonthToken && month === null) return null;
    if (hasDayToken && day === null) return null;
    month = month ?? 1;
    day = day ?? 1;
  }

  return createValidatedDate(year, month, day, hours, minutes, seconds);
}

/** 归一化外部传入的 Date | string | null 为 Date 或 null */
export function normalizeDateValue(
  value: Date | string | null | undefined,
  format = 'YYYY-MM-DD',
  preserveTime = false,
): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const keepTime = preserveTime || hasTimeTokens(format);
  if (value instanceof Date) {
    if (!isValidDate(value)) return null;
    return keepTime ? cloneDateWithTime(value) : toStartOfDay(value);
  }
  if (typeof value === 'string') {
    const parsedByFormat = parseDateByFormat(value, format);
    if (parsedByFormat) return parsedByFormat;
    if (keepTime && format !== 'YYYY-MM-DD HH:mm:ss') {
      const parsedDateTime = parseDateByFormat(value, 'YYYY-MM-DD HH:mm:ss');
      if (parsedDateTime) return parsedDateTime;
    }
    if (format !== 'YYYY-MM-DD') {
      return parseDateByFormat(value, 'YYYY-MM-DD');
    }
    return null;
  }
  return null;
}

/** 比较两个日期的天级顺序（<0 早于，0 同一天，>0 晚于） */
export function compareDay(a: Date, b: Date): number {
  const yearDiff = a.getFullYear() - b.getFullYear();
  if (yearDiff !== 0) return yearDiff;
  const monthDiff = a.getMonth() - b.getMonth();
  if (monthDiff !== 0) return monthDiff;
  return a.getDate() - b.getDate();
}

/** 判断两个日期是否为同一天 */
export function isSameDay(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!isValidDate(a) || !isValidDate(b)) return false;
  return compareDay(a, b) === 0;
}

/** 判断两个日期是否为同一月 */
export function isSameMonth(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!isValidDate(a) || !isValidDate(b)) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** 判断两个日期是否为同一年 */
export function isSameYear(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!isValidDate(a) || !isValidDate(b)) return false;
  return a.getFullYear() === b.getFullYear();
}

/** 判断两个日期是否为同一季度 */
export function isSameQuarter(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!isValidDate(a) || !isValidDate(b)) return false;
  return a.getFullYear() === b.getFullYear() && getQuarter(a) === getQuarter(b);
}

/** 判断指定日期是否被 minDate / maxDate / disabledDate 禁用 */
export function isDateDisabled(
  date: Date,
  options: DateDisableOptions,
): boolean {
  if (options.minDate && compareDay(date, options.minDate) < 0) {
    return true;
  }
  if (options.maxDate && compareDay(date, options.maxDate) > 0) {
    return true;
  }
  if (options.disabledDate?.(date)) {
    return true;
  }
  return false;
}

/** 判断指定月份是否不可选（用于 month 面板） */
export function isMonthDisabled(
  year: number,
  month: number,
  options: DateDisableOptions,
): boolean {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  if (options.minDate && compareDay(lastDay, options.minDate) < 0) {
    return true;
  }
  if (options.maxDate && compareDay(firstDay, options.maxDate) > 0) {
    return true;
  }
  if (options.disabledDate) {
    const daysInMonth = lastDay.getDate();
    for (let d = 1; d <= daysInMonth; d += 1) {
      if (!isDateDisabled(new Date(year, month, d), options)) {
        return false;
      }
    }
    return true;
  }
  return false;
}

/** 判断指定季度是否不可选（用于 quarter 面板，quarter 取 1~4） */
export function isQuarterDisabled(
  year: number,
  quarter: number,
  options: DateDisableOptions,
): boolean {
  const startMonth = (quarter - 1) * 3;
  return (
    isMonthDisabled(year, startMonth, options) &&
    isMonthDisabled(year, startMonth + 1, options) &&
    isMonthDisabled(year, startMonth + 2, options)
  );
}

/** 判断指定年份是否不可选（用于 year 面板） */
export function isYearDisabled(
  year: number,
  options: DateDisableOptions,
): boolean {
  const firstDay = new Date(year, 0, 1);
  const lastDay = new Date(year, 11, 31);
  if (options.minDate && compareDay(lastDay, options.minDate) < 0) {
    return true;
  }
  if (options.maxDate && compareDay(firstDay, options.maxDate) > 0) {
    return true;
  }
  if (options.disabledDate) {
    for (let m = 0; m < 12; m += 1) {
      if (!isMonthDisabled(year, m, options)) {
        return false;
      }
    }
    return true;
  }
  return false;
}

/** 按月份偏移量（如 -12 / +12 / -1 / +1）计算新的年月 */
export function shiftViewMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const shifted = new Date(year, month + deltaMonths, 1);
  return {
    year: shifted.getFullYear(),
    month: shifted.getMonth(),
  };
}

/**
 * 生成指定年月的固定 42 格（6 行 × 7 列，周日起始）月历矩阵
 */
export function buildCalendarGrid(
  year: number,
  month: number,
  today: Date = getToday(),
): CalendarCell[] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    cells.push({
      date: cellDate,
      key: formatDate(cellDate, 'YYYY-MM-DD'),
      day: cellDate.getDate(),
      isCurrentMonth:
        cellDate.getFullYear() === year && cellDate.getMonth() === month,
      isToday: isSameDay(cellDate, today),
    });
  }

  return cells;
}

/**
 * 生成 12 年一屏的年份网格（如 2016~2027）
 */
export function buildYearGrid(
  viewYear: number,
  currentYear: number = getToday().getFullYear(),
): { startYear: number; endYear: number; cells: YearCell[] } {
  const startYear = Math.floor(viewYear / 12) * 12;
  const cells: YearCell[] = [];
  for (let i = 0; i < 12; i += 1) {
    const y = startYear + i;
    cells.push({
      year: y,
      isCurrentYear: y === currentYear,
    });
  }
  return {
    startYear,
    endYear: startYear + 11,
    cells,
  };
}

/** 规范化日期范围顺序，保证 start <= end */
export function normalizeRange(a: Date, b: Date): [Date, Date] {
  return compareDay(a, b) <= 0 ? [a, b] : [b, a];
}

/** 判断目标日期是否严格处于 [start, end] 区间内（不含端点） */
export function isBetweenDays(
  target: Date,
  start: Date | null | undefined,
  end: Date | null | undefined,
): boolean {
  if (!isValidDate(start) || !isValidDate(end)) return false;
  const [low, high] = normalizeRange(start, end);
  return compareDay(target, low) > 0 && compareDay(target, high) < 0;
}
