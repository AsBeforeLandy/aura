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
import { FormDisabledContext } from '../form/disabledContext';

/** 组件统一尺寸令牌 */
export type ComponentSize = 'sm' | 'md' | 'lg';

/** 文本与布局方向 */
export type ConfigDirection = 'ltr' | 'rtl';

/** 全局弹层挂载容器解析器 */
export type PopupContainerGetter = (triggerNode?: HTMLElement) => HTMLElement;

/** 全局配置上下文读取结果 */
export interface ConfigContextValue {
  /** 全局默认组件尺寸（未配置时为 undefined，由组件自身默认尺寸兜底） */
  size?: ComponentSize;
  /** 全局默认组件禁用态 */
  componentDisabled?: boolean;
  /** 文本与布局方向 */
  direction: ConfigDirection;
  /** 全局弹层挂载容器解析函数 */
  getPopupContainer?: PopupContainerGetter;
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
   * 非受控明暗主题初始值（优先于 defaultTheme）
   * @default 'light'
   */
  defaultMode?: ThemeMode;
  /**
   * 非受控明暗主题初始值（等价于 defaultMode，保留兼容）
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
  /** 全局组件禁用态（优先级低于组件自身 disabled 属性） */
  componentDisabled?: boolean;
  /**
   * 文本与布局方向
   * @default 'ltr'
   */
  direction?: ConfigDirection;
  /** 全局弹层挂载容器解析函数（供 Select / DatePicker / Dropdown / Popover / Tooltip 等浮层复用） */
  getPopupContainer?: PopupContainerGetter;
  /**
   * 是否将主题属性限制在局部子树容器中，不改写 document.documentElement。
   * 嵌套在父级 ConfigProvider / ThemeProvider 内时默认自动隔离。
   */
  scoped?: boolean;
  /** 子节点 */
  children: React.ReactNode;
}

interface InternalConfigState {
  size?: ComponentSize;
  componentDisabled?: boolean;
  direction: ConfigDirection;
  getPopupContainer?: PopupContainerGetter;
  hasProvider: boolean;
}

const ConfigSizeContext = createContext<InternalConfigState>({
  size: undefined,
  componentDisabled: undefined,
  direction: 'ltr',
  getPopupContainer: undefined,
  hasProvider: false,
});

/**
 * 统一全局配置提供器：组合 ThemeProvider、LocaleProvider、全局默认尺寸、
 * 全局禁用态、文本方向与浮层挂载容器上下文。
 * 支持多层嵌套，内层仅覆写显式传入的配置项，未传入项自动继承外层配置。
 */
export const ConfigProvider: React.FC<ConfigProviderProps> = ({
  locale,
  theme,
  defaultMode,
  defaultTheme,
  palette,
  defaultPalette,
  size,
  componentDisabled,
  direction,
  getPopupContainer,
  scoped,
  children,
}) => {
  const parent = useContext(ConfigSizeContext);
  const parentTheme = useTheme();
  const parentFormDisabled = useContext(FormDisabledContext);

  const resolvedSize = size ?? parent.size;
  const resolvedDisabled = componentDisabled ?? parent.componentDisabled;
  const resolvedDirection = direction ?? parent.direction;
  const resolvedGetPopupContainer =
    getPopupContainer ?? parent.getPopupContainer;

  const configValue = useMemo<InternalConfigState>(
    () => ({
      size: resolvedSize,
      componentDisabled: resolvedDisabled,
      direction: resolvedDirection,
      getPopupContainer: resolvedGetPopupContainer,
      hasProvider: true,
    }),
    [
      resolvedSize,
      resolvedDisabled,
      resolvedDirection,
      resolvedGetPopupContainer,
    ],
  );

  const hasThemeProps =
    theme !== undefined ||
    defaultMode !== undefined ||
    defaultTheme !== undefined ||
    palette !== undefined ||
    defaultPalette !== undefined;

  let content: React.ReactNode = children;

  // 若显式设置了全局禁用态，同步透传到 FormDisabledContext 供所有表单控件统一继承
  if (componentDisabled !== undefined) {
    content = (
      <FormDisabledContext.Provider
        value={componentDisabled ?? parentFormDisabled}
      >
        {content}
      </FormDisabledContext.Provider>
    );
  }

  content = (
    <ConfigSizeContext.Provider value={configValue}>
      {content}
    </ConfigSizeContext.Provider>
  );

  content = <LocaleProvider locale={locale}>{content}</LocaleProvider>;

  // 顶层或显式指定主题属性时才挂载 ThemeProvider，避免嵌套局部配置重置外层主题
  if (!parent.hasProvider || hasThemeProps || scoped) {
    content = (
      <ThemeProvider
        theme={theme}
        defaultMode={
          defaultMode ??
          defaultTheme ??
          (parent.hasProvider ? parentTheme.mode : 'light')
        }
        palette={palette}
        defaultPalette={
          defaultPalette ??
          (parent.hasProvider ? parentTheme.palette : 'violet')
        }
        scoped={scoped ?? (parent.hasProvider ? true : undefined)}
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

/** 读取当前全局默认组件禁用态 */
export function useComponentDisabled(): boolean | undefined {
  return useContext(ConfigSizeContext).componentDisabled;
}

/** 读取当前全局浮层挂载容器解析器 */
export function usePopupContainer(): PopupContainerGetter | undefined {
  return useContext(ConfigSizeContext).getPopupContainer;
}

/** 读取当前全局配置（主题、色板、语言包、组件默认尺寸、禁用态、方向与弹层容器） */
export function useConfig(): ConfigContextValue {
  const { size, componentDisabled, direction, getPopupContainer } =
    useContext(ConfigSizeContext);
  const locale = useLocale();
  const { mode, palette } = useTheme();

  return useMemo(
    () => ({
      size,
      componentDisabled,
      direction,
      getPopupContainer,
      locale,
      theme: mode,
      palette,
    }),
    [
      size,
      componentDisabled,
      direction,
      getPopupContainer,
      locale,
      mode,
      palette,
    ],
  );
}
