import React, {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

/** 栅格响应式断点名称 */
export type GridBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

/** 单轴响应式间距映射 */
type ResponsiveGutterMap = Partial<Record<GridBreakpoint, number>>;

/** 单轴间距：支持固定像素或按断点响应 */
type SingleGutter = number | ResponsiveGutterMap;

/**
 * 栅格间距配置：
 * - 数字：水平间距
 * - 对象：按断点配置的水平间距
 * - 元组：[水平间距, 垂直间距]
 */
export type RowGutter = SingleGutter | [SingleGutter, SingleGutter];

/** 单断点下的列布局配置 */
export interface ColSizeConfig {
  /** 栅格占位格数（0~24，为 0 时隐藏该列） */
  span?: number;
  /** 栅格左侧间隔格数（0~24） */
  offset?: number;
  /** 栅格排序顺序 */
  order?: number;
  /** 栅格向右移动格数（0~24） */
  push?: number;
  /** 栅格向左移动格数（0~24） */
  pull?: number;
  /** Flex 布局属性 */
  flex?: number | string;
}

/** Row 行容器组件属性 */
export interface RowProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 栅格间隔，支持数字、[水平, 垂直] 元组或响应式断点对象
   * @default 0
   */
  gutter?: RowGutter;
  /** 垂直对齐方式 */
  align?: 'top' | 'middle' | 'bottom' | 'stretch';
  /** 水平排列方式 */
  justify?:
    | 'start'
    | 'end'
    | 'center'
    | 'space-around'
    | 'space-between'
    | 'space-evenly';
  /**
   * 是否允许自动换行
   * @default true
   */
  wrap?: boolean;
}

/** Col 列组件属性 */
export interface ColProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 栅格占位格数（0~24，为 0 时 display: none） */
  span?: number;
  /** 栅格左侧间隔格数（0~24） */
  offset?: number;
  /** 栅格顺序（Flex order） */
  order?: number;
  /** 栅格向右移动格数（0~24） */
  push?: number;
  /** 栅格向左移动格数（0~24） */
  pull?: number;
  /** Flex 布局填充，支持数字或 CSS flex 字符串 */
  flex?: number | string;
  /** <576px 响应式栅格（可传格数或配置对象） */
  xs?: number | ColSizeConfig;
  /** ≥576px 响应式栅格（可传格数或配置对象） */
  sm?: number | ColSizeConfig;
  /** ≥768px 响应式栅格（可传格数或配置对象） */
  md?: number | ColSizeConfig;
  /** ≥992px 响应式栅格（可传格数或配置对象） */
  lg?: number | ColSizeConfig;
  /** ≥1200px 响应式栅格（可传格数或配置对象） */
  xl?: number | ColSizeConfig;
  /** ≥1600px 响应式栅格（可传格数或配置对象） */
  xxl?: number | ColSizeConfig;
}

interface RowContextValue {
  gutter: [number, number];
}

const RowContext = createContext<RowContextValue>({ gutter: [0, 0] });

const BREAKPOINT_ORDER: readonly GridBreakpoint[] = [
  'xxl',
  'xl',
  'lg',
  'md',
  'sm',
  'xs',
];

const BREAKPOINT_QUERIES: ReadonlyArray<{
  key: GridBreakpoint;
  query: string;
}> = [
  { key: 'xxl', query: '(min-width: 1600px)' },
  { key: 'xl', query: '(min-width: 1200px)' },
  { key: 'lg', query: '(min-width: 992px)' },
  { key: 'md', query: '(min-width: 768px)' },
  { key: 'sm', query: '(min-width: 576px)' },
];

type ScreenMap = Partial<Record<GridBreakpoint, boolean>>;

const DEFAULT_SCREENS: ScreenMap = { xs: true };

/** 判断是否包含响应式断点对象，避免纯数字 gutter 额外注册 matchMedia 监听 */
function hasResponsiveGutter(gutter: RowGutter | undefined): boolean {
  if (!gutter || typeof gutter === 'number') return false;
  if (Array.isArray(gutter)) {
    return (
      (typeof gutter[0] === 'object' && gutter[0] !== null) ||
      (typeof gutter[1] === 'object' && gutter[1] !== null)
    );
  }
  return typeof gutter === 'object';
}

/** SSR 安全的断点监听 Hook，仅在启用响应式 gutter 时挂载监听器 */
function useResponsiveScreens(enabled: boolean): ScreenMap {
  const [screens, setScreens] = useState<ScreenMap>(DEFAULT_SCREENS);

  useEffect(() => {
    if (
      !enabled ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined;
    }

    const mqlEntries = BREAKPOINT_QUERIES.map(({ key, query }) => ({
      key,
      mql: window.matchMedia(query),
    }));

    const computeScreens = (): ScreenMap => {
      const next: ScreenMap = { xs: true };
      for (const { key, mql } of mqlEntries) {
        next[key] = mql.matches;
      }
      return next;
    };

    setScreens(computeScreens());

    const handleChange = () => {
      setScreens(computeScreens());
    };

    for (const { mql } of mqlEntries) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(handleChange);
      }
    }

    return () => {
      for (const { mql } of mqlEntries) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handleChange);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(handleChange);
        }
      }
    };
  }, [enabled]);

  return screens;
}

/** 规范化像素值，非法或负数归零 */
function normalizeGutterNumber(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
    return 0;
  }
  return val;
}

/** 根据当前命中屏幕解析单轴间距 */
function resolveSingleGutter(
  gutter: SingleGutter | undefined,
  screens: ScreenMap,
): number {
  if (gutter === undefined || gutter === null) return 0;
  if (typeof gutter === 'number') {
    return normalizeGutterNumber(gutter);
  }
  if (typeof gutter === 'object') {
    for (const bp of BREAKPOINT_ORDER) {
      if (screens[bp] && gutter[bp] !== undefined) {
        return normalizeGutterNumber(gutter[bp]);
      }
    }
    // 若未命中任何更大断点，回退至 xs 或最小的已定义断点
    for (let i = BREAKPOINT_ORDER.length - 1; i >= 0; i -= 1) {
      const bp = BREAKPOINT_ORDER[i];
      if (gutter[bp] !== undefined) {
        return normalizeGutterNumber(gutter[bp]);
      }
    }
  }
  return 0;
}

/** 将栅格格数规范化为 0~24 的合法整数，非法值返回 undefined */
function normalizeGridColumn(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return undefined;
  }
  const intVal = Math.trunc(value);
  if (intVal < 0) return 0;
  if (intVal > 24) return 24;
  return intVal;
}

/** 解析 flex 快捷语法（纯数字 / 长度单位 / 关键字 / 复合值） */
function parseFlex(flex: number | string): string {
  if (typeof flex === 'number') {
    return Number.isFinite(flex) ? `${flex} ${flex} auto` : 'initial';
  }
  const trimmed = flex.trim();
  if (/^\d+(\.\d+)?(px|em|rem|%|vw|vh)$/.test(trimmed)) {
    return `0 0 ${trimmed}`;
  }
  if (trimmed === 'auto') {
    return '1 1 auto';
  }
  if (trimmed === 'none') {
    return '0 0 auto';
  }
  return trimmed;
}

export const Row = forwardRef<HTMLDivElement, RowProps>(
  (
    {
      gutter = 0,
      align,
      justify,
      wrap = true,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const responsive = hasResponsiveGutter(gutter);
    const screens = useResponsiveScreens(responsive);

    const [horizontalGutter, verticalGutter] = useMemo<[number, number]>(() => {
      if (Array.isArray(gutter)) {
        return [
          resolveSingleGutter(gutter[0], screens),
          resolveSingleGutter(gutter[1], screens),
        ];
      }
      return [resolveSingleGutter(gutter, screens), 0];
    }, [gutter, screens]);

    const contextValue = useMemo<RowContextValue>(
      () => ({ gutter: [horizontalGutter, verticalGutter] }),
      [horizontalGutter, verticalGutter],
    );

    const rowStyle: React.CSSProperties = {
      ...(horizontalGutter > 0
        ? {
            marginLeft: -horizontalGutter / 2,
            marginRight: -horizontalGutter / 2,
          }
        : undefined),
      ...(verticalGutter > 0 ? { rowGap: verticalGutter } : undefined),
      ...style,
    };

    const rootCls = classNames(
      prefixCls('row'),
      !wrap && prefixCls('row-no-wrap'),
      align && prefixCls(`row-${align}`),
      justify && prefixCls(`row-${justify}`),
      className,
    );

    return (
      <RowContext.Provider value={contextValue}>
        <div ref={ref} className={rootCls} style={rowStyle} {...rest}>
          {children}
        </div>
      </RowContext.Provider>
    );
  },
);

Row.displayName = 'Row';

const RESPONSIVE_KEYS: readonly GridBreakpoint[] = [
  'xs',
  'sm',
  'md',
  'lg',
  'xl',
  'xxl',
];

export const Col = forwardRef<HTMLDivElement, ColProps>(
  (
    {
      span,
      offset,
      order,
      push,
      pull,
      flex,
      xs,
      sm,
      md,
      lg,
      xl,
      xxl,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const { gutter } = useContext(RowContext);
    const horizontalGutter = gutter[0];

    const normalizedSpan = normalizeGridColumn(span);
    const normalizedOffset = normalizeGridColumn(offset);
    const normalizedPush = normalizeGridColumn(push);
    const normalizedPull = normalizeGridColumn(pull);
    const hasCssOrder =
      typeof order === 'number' &&
      Number.isInteger(order) &&
      order >= 0 &&
      order <= 24;

    const responsiveProps: Record<
      GridBreakpoint,
      number | ColSizeConfig | undefined
    > = { xs, sm, md, lg, xl, xxl };

    const responsiveClasses: Array<string | false | undefined> = [];
    for (const bp of RESPONSIVE_KEYS) {
      const bpVal = responsiveProps[bp];
      if (bpVal === undefined || bpVal === null) continue;

      if (typeof bpVal === 'number') {
        const bpSpan = normalizeGridColumn(bpVal);
        if (bpSpan !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-${bpSpan}`));
        }
      } else if (typeof bpVal === 'object') {
        const bpSpan = normalizeGridColumn(bpVal.span);
        const bpOffset = normalizeGridColumn(bpVal.offset);
        const bpPush = normalizeGridColumn(bpVal.push);
        const bpPull = normalizeGridColumn(bpVal.pull);
        const bpOrder =
          typeof bpVal.order === 'number' &&
          Number.isInteger(bpVal.order) &&
          bpVal.order >= 0 &&
          bpVal.order <= 24
            ? bpVal.order
            : undefined;

        if (bpSpan !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-${bpSpan}`));
        }
        if (bpOffset !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-offset-${bpOffset}`));
        }
        if (bpPush !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-push-${bpPush}`));
        }
        if (bpPull !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-pull-${bpPull}`));
        }
        if (bpOrder !== undefined) {
          responsiveClasses.push(prefixCls(`col-${bp}-order-${bpOrder}`));
        }
      }
    }

    const colCls = classNames(
      prefixCls('col'),
      normalizedSpan !== undefined && prefixCls(`col-${normalizedSpan}`),
      normalizedOffset !== undefined &&
        prefixCls(`col-offset-${normalizedOffset}`),
      normalizedPush !== undefined && prefixCls(`col-push-${normalizedPush}`),
      normalizedPull !== undefined && prefixCls(`col-pull-${normalizedPull}`),
      hasCssOrder && prefixCls(`col-order-${order}`),
      ...responsiveClasses,
      className,
    );

    const colStyle: React.CSSProperties = {
      ...(horizontalGutter > 0
        ? {
            paddingLeft: horizontalGutter / 2,
            paddingRight: horizontalGutter / 2,
          }
        : undefined),
      ...(flex !== undefined ? { flex: parseFlex(flex) } : undefined),
      ...(!hasCssOrder && typeof order === 'number' && Number.isFinite(order)
        ? { order }
        : undefined),
      ...style,
    };

    return (
      <div ref={ref} className={colCls} style={colStyle} {...rest}>
        {children}
      </div>
    );
  },
);

Col.displayName = 'Col';
