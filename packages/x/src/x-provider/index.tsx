import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  antdTokenOverrides,
  classNames,
  prefixCls,
  readRuntimeAuraColors,
  type AuraAntdTokenOverrides,
  type RuntimeAuraColors,
} from '@aura-react-comp/shared';
import { deriveAccentVars } from '../utils/color';
import './index.less';

/** 主题算法名称（纯字符串标识，无需静态绑定任何第三方主题算法函数） */
export type XAlgorithmName = 'default' | 'dark' | 'compact';

/**
 * XProvider 轻量语言包结构。
 *
 * 兼容直接传入 `{ locale: 'zh-CN' | 'en-US' | string, ... }` 或外部 UI 框架语言包对象，
 * 无需静态依赖任何第三方 locale 包。
 */
export interface XLocale {
  /** 语言标识（如 `'zh-CN'`、`'en-US'`） */
  locale: string;
  /** 允许附带自定义文案或兼容外部语言包扩展字段 */
  [key: string]: unknown;
}

/** 默认中文语言包 */
const DEFAULT_X_LOCALE: XLocale = { locale: 'zh-CN' };

export interface XProviderProps {
  children: React.ReactNode;
  /**
   * 暗色模式：在子树作用域启用暗色令牌（`data-theme="dark"`）
   * @default false
   */
  dark?: boolean;
  /**
   * 是否启用紧凑模式：挂载 `aura-x-provider--compact` 紧凑密度作用域类
   * @default false
   */
  compact?: boolean;
  /**
   * 主题主色。组件视觉（渐变 / 光晕 / 软底）由它**实时派生**：
   * 换主色，所有 `--aura-x-*` 品牌变量即时跟随。
   * @default 运行时读取 `--aura-primary-700`（随全局双轴主题联动）；
   *   此时品牌变量沿用 tokens.css 的全局值，不重复注入
   */
  colorPrimary?: string;
  /**
   * 语言包（纯对象格式，无需引入第三方语言包）
   * @default { locale: 'zh-CN' }
   */
  locale?: XLocale;
  /** 自定义容器类名 */
  className?: string;
  /** 自定义容器样式 */
  style?: React.CSSProperties;
}

export interface XThemeConfigOptions {
  /** 是否暗色模式 @default false */
  dark?: boolean;
  /** 是否紧凑模式 @default false */
  compact?: boolean;
  /** 主题主色 */
  colorPrimary?: string;
  /** 语义色覆盖（缺省用静态 auraTokens）；Provider 运行时传入当前色板值 */
  semantic?: {
    success?: string;
    warning?: string;
    error?: string;
    info?: string;
  };
}

/**
 * `buildXThemeConfig` 返回的纯数据主题配置。
 *
 * 零运行时第三方依赖；若宿主项目同时使用 Ant Design，
 * 可按 `algorithmNames` 映射对应算法函数并将 `token` 直接传给其 `ConfigProvider`。
 */
export interface XThemeConfig {
  /** 是否暗色模式 */
  dark: boolean;
  /** 是否紧凑模式 */
  compact: boolean;
  /** 算法名称有序列表（如 `['dark', 'compact']`），便于外部主题桥接 */
  algorithmNames: XAlgorithmName[];
  /** 与 Aura 设计令牌对齐的扁平 token 覆盖集 */
  token: AuraAntdTokenOverrides;
}

export interface XContextValue {
  /** 当前是否暗色模式 */
  dark: boolean;
  /** 当前是否紧凑模式 */
  compact: boolean;
  /** 当前生效主色（显式 props 优先，缺省为运行时读取的 `--aura-primary-700`） */
  colorPrimary: string;
  /** 当前语言包 */
  locale: XLocale;
  /** 当前组装的纯数据主题配置 */
  themeConfig: XThemeConfig;
}

/**
 * 组装 XProvider 的纯数据主题配置。
 *
 * 令牌覆盖集来自 `@aura-react-comp/shared` 的单一数据源；
 * 返回纯对象 `{ dark, compact, algorithmNames, token }`，不引入任何第三方运行时。
 * 导出以便单测、Storybook 或与外部 UI 框架主题系统按需桥接。
 */
export function buildXThemeConfig({
  dark = false,
  compact = false,
  colorPrimary,
  semantic,
}: XThemeConfigOptions = {}): XThemeConfig {
  const algorithmNames: XAlgorithmName[] = [dark ? 'dark' : 'default'];
  if (compact) algorithmNames.push('compact');

  return {
    dark,
    compact,
    algorithmNames,
    token: antdTokenOverrides(colorPrimary, semantic),
  };
}

const DEFAULT_TOKEN_OVERRIDES = antdTokenOverrides();

const STATIC_AURA_COLORS: RuntimeAuraColors = {
  colorPrimary: DEFAULT_TOKEN_OVERRIDES.colorPrimary,
  success: DEFAULT_TOKEN_OVERRIDES.colorSuccess,
  warning: DEFAULT_TOKEN_OVERRIDES.colorWarning,
  error: DEFAULT_TOKEN_OVERRIDES.colorError,
  info: DEFAULT_TOKEN_OVERRIDES.colorInfo,
};

const DEFAULT_X_CONTEXT: XContextValue = {
  dark: false,
  compact: false,
  colorPrimary: DEFAULT_TOKEN_OVERRIDES.colorPrimary,
  locale: DEFAULT_X_LOCALE,
  themeConfig: buildXThemeConfig({}),
};

const XContext = createContext<XContextValue>(DEFAULT_X_CONTEXT);

/** 读取最近一层 `XProvider` 的主题、紧凑模式与语言上下文（未包裹时返回默认亮色中文配置） */
export function useXContext(): XContextValue {
  return useContext(XContext);
}

/**
 * 订阅 `<html>` 的双轴主题属性（`data-mode` / `data-palette` / `data-theme`），
 * 任一变化即重读当前生效的 Aura 颜色令牌。
 * 初始渲染严格使用静态默认令牌色（SSR 水合安全），挂载后在 useEffect 中同步 DOM 运行时令牌。
 */
function useRuntimeThemeColors(): RuntimeAuraColors {
  const [colors, setColors] = useState<RuntimeAuraColors>(STATIC_AURA_COLORS);

  useEffect(() => {
    const update = () => {
      const next = readRuntimeAuraColors();
      setColors((prev) =>
        prev.colorPrimary === next.colorPrimary &&
        prev.success === next.success &&
        prev.warning === next.warning &&
        prev.error === next.error &&
        prev.info === next.info
          ? prev
          : next,
      );
    };
    update();

    if (
      typeof MutationObserver === 'undefined' ||
      typeof document === 'undefined'
    ) {
      return undefined;
    }
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mode', 'data-palette', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return colors;
}

/**
 * XProvider — AI 组件主题与上下文容器（零第三方 UI 框架强依赖）
 *
 * 在作用域容器上统一管理：
 * - 暗色模式：通过 `data-theme="dark"` 激活子树暗色设计令牌；
 * - 紧凑密度：通过 `aura-x-provider--compact` 局部收敛间距与字号令牌；
 * - 主色派生：显式传入 `colorPrimary` 时实时派生整套 `--aura-x-*` 品牌变量注入子树；
 *   未传时跟随全局双轴主题（`tokens.css`）的运行时主色；
 * - 轻量上下文：通过 `useXContext()` 为内部组件提供 `dark` / `compact` / `colorPrimary` / `locale` / `themeConfig`。
 */
export const XProvider: React.FC<XProviderProps> = ({
  children,
  dark = false,
  compact = false,
  colorPrimary,
  locale = DEFAULT_X_LOCALE,
  className,
  style,
}) => {
  const runtime = useRuntimeThemeColors();
  // 显式 props 优先；否则跟随全局双轴主题的当前值
  const effectivePrimary = colorPrimary ?? runtime.colorPrimary;

  const themeConfig = useMemo(
    () =>
      buildXThemeConfig({
        dark,
        compact,
        colorPrimary: effectivePrimary,
        semantic: {
          success: runtime.success,
          warning: runtime.warning,
          error: runtime.error,
          info: runtime.info,
        },
      }),
    [dark, compact, effectivePrimary, runtime],
  );

  // 由主色派生品牌相关变量（accent / 渐变 / 光晕 / 软底 / 边框），
  // 注入到子树作用域——组件消费同名变量，换主色即时全量生效。
  // 未显式传主色时不注入：全局 tokens.css 的主题块已按双轴定义了这些变量。
  const accentVars = useMemo(
    () => (colorPrimary ? deriveAccentVars(colorPrimary) : null),
    [colorPrimary],
  );

  const mergedStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!accentVars && !style) return undefined;
    return {
      ...(accentVars as React.CSSProperties | undefined),
      ...style,
    };
  }, [accentVars, style]);

  const contextValue = useMemo<XContextValue>(
    () => ({
      dark,
      compact,
      colorPrimary: effectivePrimary,
      locale,
      themeConfig,
    }),
    [dark, compact, effectivePrimary, locale, themeConfig],
  );

  return (
    <XContext.Provider value={contextValue}>
      <div
        className={classNames(
          prefixCls('x-provider'),
          compact && prefixCls('x-provider--compact'),
          className,
        )}
        style={mergedStyle}
        data-theme={dark ? 'dark' : undefined}
        data-compact={compact ? 'true' : undefined}
      >
        {children}
      </div>
    </XContext.Provider>
  );
};

XProvider.displayName = 'XProvider';
