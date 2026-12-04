/** 解析后的 24 小时制内部时间对象 */
export interface ParsedTime {
  /** 小时（0~23） */
  hour: number;
  /** 分钟（0~59） */
  minute: number;
  /** 秒（0~59） */
  second: number;
}

/** 12 小时制时段标识 */
export type TimePeriod = 'AM' | 'PM';

/** 禁用时间配置函数返回结构 */
export interface DisabledTimeConfig {
  /** 返回需要禁用的小时列表（0~23） */
  disabledHours?: () => number[];
  /** 返回指定小时下需要禁用的分钟列表（0~59） */
  disabledMinutes?: (hour: number) => number[];
  /** 返回指定时分下需要禁用的秒列表（0~59） */
  disabledSeconds?: (hour: number, minute: number) => number[];
}

/** 禁用时间集合（O(1) 查找） */
export interface DisabledTimeSets {
  hours: Set<number>;
  minutes: Set<number>;
  seconds: Set<number>;
}

/** 两位补零 */
export function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

/** 解析最终生效的时间格式串 */
export function resolveEffectiveFormat(
  format?: string,
  use12Hours?: boolean,
): string {
  if (format && format.trim().length > 0) {
    return format;
  }
  return use12Hours ? 'hh:mm:ss A' : 'HH:mm:ss';
}

/** 判断是否启用 12 小时制 */
export function is12HourMode(format: string, use12Hours?: boolean): boolean {
  return Boolean(use12Hours) || /h/.test(format);
}

/** 判断格式串是否包含分钟 */
export function hasMinuteUnit(format: string): boolean {
  return /m/.test(format);
}

/** 判断格式串是否包含秒 */
export function hasSecondUnit(format: string): boolean {
  return /s/.test(format);
}

/** 24 小时转 12 小时制表示 */
export function to12Hour(hour24: number): {
  hour12: number;
  period: TimePeriod;
} {
  const normalized = ((Math.trunc(hour24) % 24) + 24) % 24;
  const period: TimePeriod = normalized >= 12 ? 'PM' : 'AM';
  const remainder = normalized % 12;
  const hour12 = remainder === 0 ? 12 : remainder;
  return { hour12, period };
}

/** 12 小时制转 24 小时 */
export function to24Hour(hour12: number, period: TimePeriod): number {
  const h = Math.trunc(hour12);
  if (period === 'AM') {
    return h === 12 ? 0 : h;
  }
  return h === 12 ? 12 : h + 12;
}

/**
 * 解析时间字符串为内部 24 小时制对象；非法或越界输入返回 null。
 * 支持 HH:mm:ss、HH:mm、hh:mm:ss、hh:mm:ss A/a 等常见格式。
 */
export function parseTimeString(
  input: string | null | undefined,
  format: string,
  use12Hours?: boolean,
): ParsedTime | null {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (!raw) return null;

  const is12h = is12HourMode(format, use12Hours);
  let period: TimePeriod | null = null;
  let numericPart = raw;

  const periodMatch = raw.match(/\b(am|pm)\b/i);
  if (periodMatch) {
    period = periodMatch[1].toUpperCase() as TimePeriod;
    numericPart = raw.replace(/\b(am|pm)\b/gi, '').trim();
  }

  const segments = numericPart.split(':').map((s) => s.trim());
  if (segments.length < 1 || segments.length > 3) {
    return null;
  }

  if (segments.some((s) => !/^\d{1,2}$/.test(s))) {
    return null;
  }

  const rawHour = Number.parseInt(segments[0], 10);
  const minute = segments.length >= 2 ? Number.parseInt(segments[1], 10) : 0;
  const second = segments.length === 3 ? Number.parseInt(segments[2], 10) : 0;

  if (minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }

  let hour24 = rawHour;
  if (period) {
    if (rawHour < 1 || rawHour > 12) return null;
    hour24 = to24Hour(rawHour, period);
  } else if (is12h) {
    if (rawHour < 0 || rawHour > 23) return null;
    hour24 = rawHour;
  } else {
    if (rawHour < 0 || rawHour > 23) return null;
    hour24 = rawHour;
  }

  return { hour: hour24, minute, second };
}

/** 按模板将内部时间对象格式化为字符串（单次令牌扫描，避免替换冲突） */
export function formatTimeValue(
  time: ParsedTime | null,
  format: string,
  use12Hours?: boolean,
): string {
  if (!time) return '';
  const { hour, minute, second } = time;
  const { hour12, period } = to12Hour(hour);
  const use12 = is12HourMode(format, use12Hours);

  return format.replace(/HH|H|hh|h|mm|m|ss|s|A|a/g, (token) => {
    switch (token) {
      case 'HH':
        return pad2(use12 ? hour12 : hour);
      case 'H':
        return String(use12 ? hour12 : hour);
      case 'hh':
        return pad2(hour12);
      case 'h':
        return String(hour12);
      case 'mm':
        return pad2(minute);
      case 'm':
        return String(minute);
      case 'ss':
        return pad2(second);
      case 's':
        return String(second);
      case 'A':
        return period;
      case 'a':
        return period.toLowerCase();
      default:
        return token;
    }
  });
}

/** 规范化步长为正整数 */
export function normalizeStep(step?: number): number {
  if (typeof step !== 'number' || !Number.isFinite(step) || step < 1) {
    return 1;
  }
  return Math.floor(step);
}

/** 生成 0~(limit-1) 的步长列表 */
export function generateStepOptions(limit: number, step?: number): number[] {
  const safeStep = normalizeStep(step);
  const items: number[] = [];
  for (let i = 0; i < limit; i += safeStep) {
    items.push(i);
  }
  return items;
}

/** 生成 12 小时制小时列（12, 1, 2, ..., 11），按步长过滤 */
export function generate12HourOptions(hourStep?: number): number[] {
  const safeStep = normalizeStep(hourStep);
  const items: number[] = [];
  for (let offset = 0; offset < 12; offset += safeStep) {
    items.push(offset === 0 ? 12 : offset);
  }
  return items;
}

/** 获取指定时分下的禁用集合 */
export function getDisabledTimeSets(
  disabledTime: (() => DisabledTimeConfig) | undefined,
  hour: number,
  minute: number,
): DisabledTimeSets {
  if (!disabledTime) {
    return {
      hours: new Set<number>(),
      minutes: new Set<number>(),
      seconds: new Set<number>(),
    };
  }
  const config = disabledTime() ?? {};
  const hours = new Set<number>(config.disabledHours?.() ?? []);
  const minutes = new Set<number>(config.disabledMinutes?.(hour) ?? []);
  const seconds = new Set<number>(config.disabledSeconds?.(hour, minute) ?? []);
  return { hours, minutes, seconds };
}

/** 判断指定时间是否被禁用 */
export function isTimeDisabled(
  time: ParsedTime,
  disabledTime?: () => DisabledTimeConfig,
): boolean {
  if (!disabledTime) return false;
  const sets = getDisabledTimeSets(disabledTime, time.hour, time.minute);
  return (
    sets.hours.has(time.hour) ||
    sets.minutes.has(time.minute) ||
    sets.seconds.has(time.second)
  );
}

/** 获取当前本地时间 */
export function getNowTime(): ParsedTime {
  const now = new Date();
  return {
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds(),
  };
}

/** 在候选列表中寻找第一个未禁用的值，若全部禁用则返回原值 */
export function findFirstEnabledOption(
  options: number[],
  disabledSet: Set<number>,
  fallback: number,
): number {
  const found = options.find((item) => !disabledSet.has(item));
  return found !== undefined ? found : fallback;
}
