import React, { createContext, useContext, useMemo } from 'react';
import {
  ThemeProvider,
  useTheme,
  type ThemeMode,
  type ThemePalette,
} from '../theme';
import {
  LocaleProvider,
  useLocale,
  type AuraLocale,
  type DeepPartialLocale,
} from '../locale';

/** 组件统一尺寸令牌 */
export type ComponentSize = 'sm' | 'md' | 'lg';

/** 全局配置上下文读取结果 */
export interface ConfigContextValue {
  /** 全局默认组件尺寸（未配置时为 undefined，由组件自身默认尺寸兜底） */
  size?: ComponentSize;
  /** 当前生效语言包 */
  locale: AuraLocale;
  /** 当前明暗主题模式 */
  theme: ThemeMode;
  /** 当前色板 */
  palette: ThemePalette;
}

/** ConfigProvider 组件属性 */
export interface ConfigProviderProps {
  /** 国际化语言包（支持完整语言包或局部覆写，缺省回退父级或 zhCN） */
  locale?: AuraLocale | DeepPartialLocale;
  /** 受控明暗主题模式 */
  theme?: ThemeMode;
  /**
   * 非受控明暗主题初始值
   * @default 'light'
   */
  defaultTheme?: ThemeMode;
  /** 受控色板 */
  palette?: ThemePalette;
  /**
   * 非受控色板初始值
   * @default 'violet'
   */
  defaultPalette?: ThemePalette;
  /** 全局默认组件尺寸（优先级低于组件显式传入的 size） */
  size?: ComponentSize;
  /** 子节点 */
  children: React.ReactNode;
}

interface InternalConfigState {
  size?: ComponentSize;
  hasProvider: boolean;
}

const ConfigSizeContext = createContext<InternalConfigState>({
  size: undefined,
  hasProvider: false,
});

/**
 * 统一全局配置提供器：组合 ThemeProvider、LocaleProvider 与全局默认组件尺寸上下文。
 * 支持多层嵌套，内层仅覆写显式传入的配置项，未传入项自动继承外层配置。
 */
export const ConfigProvider: React.FC<ConfigProviderProps> = ({
  locale,
  theme,
  defaultTheme,
  palette,
  defaultPalette,
  size,
  children,
}) => {
  const parent = useContext(ConfigSizeContext);
  const parentTheme = useTheme();

  const resolvedSize = size ?? parent.size;
  const sizeValue = useMemo<InternalConfigState>(
    () => ({
      size: resolvedSize,
      hasProvider: true,
    }),
    [resolvedSize],
  );

  const hasThemeProps =
    theme !== undefined ||
    defaultTheme !== undefined ||
    palette !== undefined ||
    defaultPalette !== undefined;

  let content: React.ReactNode = (
    <ConfigSizeContext.Provider value={sizeValue}>
      {children}
    </ConfigSizeContext.Provider>
  );

  content = <LocaleProvider locale={locale}>{content}</LocaleProvider>;

  // 顶层或显式指定主题属性时才挂载 ThemeProvider，避免嵌套局部配置重置外层主题
  if (!parent.hasProvider || hasThemeProps) {
    content = (
      <ThemeProvider
        theme={theme}
        defaultTheme={
          defaultTheme ?? (parent.hasProvider ? parentTheme.mode : 'light')
        }
        palette={palette}
        defaultPalette={
          defaultPalette ??
          (parent.hasProvider ? parentTheme.palette : 'violet')
        }
      >
        {content}
      </ThemeProvider>
    );
  }

  return <>{content}</>;
};

ConfigProvider.displayName = 'ConfigProvider';

/** 读取当前全局默认组件尺寸（未包裹 ConfigProvider 时返回 undefined） */
export function useComponentSize(): ComponentSize | undefined {
  return useContext(ConfigSizeContext).size;
}

/** 读取当前全局配置（主题、色板、语言包与组件默认尺寸） */
export function useConfig(): ConfigContextValue {
  const { size } = useContext(ConfigSizeContext);
  const locale = useLocale();
  const { mode, palette } = useTheme();

  return useMemo(
    () => ({
      size,
      locale,
      theme: mode,
      palette,
    }),
    [size, locale, mode, palette],
  );
}
