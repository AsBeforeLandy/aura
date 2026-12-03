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

/** 获取本地今日 00:00:00 */
export function getToday(): Date {
  return toStartOfDay(new Date());
}

/** 补齐两位数字 */
function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

/** 补齐四位年份 */
function pad4(num: number): string {
  return String(num).padStart(4, '0');
}

/** 按指定格式字符串格式化日期（支持 YYYY / MM / DD） */
export function formatDate(
  date: Date | null | undefined,
  format = 'YYYY-MM-DD',
): string {
  if (!isValidDate(date)) return '';
  const year = pad4(date.getFullYear());
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return format
    .replace(/YYYY/g, year)
    .replace(/MM/g, month)
    .replace(/DD/g, day);
}

/** 校验年月日组合是否真实存在（防止 2026-02-30 静默溢出） */
function createValidatedDate(
  year: number,
  month: number,
  day: number,
): Date | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 100 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return candidate;
}

/** 按指定 format 安全解析日期字符串 */
export function parseDateByFormat(
  raw: string,
  format = 'YYYY-MM-DD',
): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const tokens: Array<'YYYY' | 'MM' | 'DD'> = [];
  const escaped = format.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = escaped.replace(/YYYY|MM|DD/g, (token) => {
    tokens.push(token as 'YYYY' | 'MM' | 'DD');
    return token === 'YYYY' ? '(\\d{4})' : '(\\d{1,2})';
  });

  if (tokens.length === 0) return null;

  const match = new RegExp(`^${pattern}$`).exec(trimmed);
  if (!match) return null;

  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const val = Number(match[i + 1]);
    const token = tokens[i];
    if (token === 'YYYY') year = val;
    else if (token === 'MM') month = val;
    else if (token === 'DD') day = val;
  }

  if (year === null || month === null || day === null) {
    return null;
  }

  return createValidatedDate(year, month, day);
}

/** 归一化外部传入的 Date | string | null 为本地 00:00:00 Date 或 null */
export function normalizeDateValue(
  value: Date | string | null | undefined,
  format = 'YYYY-MM-DD',
): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) {
    return isValidDate(value) ? toStartOfDay(value) : null;
  }
  if (typeof value === 'string') {
    const parsedByFormat = parseDateByFormat(value, format);
    if (parsedByFormat) return parsedByFormat;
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
