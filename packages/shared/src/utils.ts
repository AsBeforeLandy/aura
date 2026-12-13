/** 生成带前缀的 CSS 类名 */
export function prefixCls(name: string): string {
  return `aura-${name}`;
}

/** 合并 className */
export function classNames(
  ...args: (string | null | undefined | false)[]
): string {
  return args.filter(Boolean).join(' ');
}

/** 防抖包装函数类型（附加 cancel 方法取消待执行定时器） */
export type DebouncedFunction<Args extends unknown[]> = ((
  ...args: Args
) => void) & {
  /** 取消尚未触发的防抖调用 */
  cancel: () => void;
};

/** 防抖 */
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number,
): DebouncedFunction<Args> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const debounced = ((...args: Args) => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, delay);
  }) as DebouncedFunction<Args>;
  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return debounced;
}

/** 节流 */
export function throttle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  interval: number,
): (...args: Args) => void {
  let lastTime = 0;
  return (...args: Args) => {
    const now = Date.now();
    if (now - lastTime >= interval) {
      lastTime = now;
      fn(...args);
    }
  };
}

/** 判断是否为空值 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (value instanceof Date || value instanceof RegExp) return false;
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === null || proto === Object.prototype) {
      return Object.keys(value).length === 0;
    }
  }
  return false;
}
