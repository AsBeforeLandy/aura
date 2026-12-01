import React, { createContext, useContext, useMemo } from 'react';

/** Aura 完整语言包结构 */
export interface AuraLocale {
  /** 当前语言标识 */
  locale: 'zh-CN' | 'en-US';
  /** 通用文案 */
  common: {
    okText: string;
    cancelText: string;
    closeText: string;
    loadingText: string;
  };
  /** Modal 对话框文案 */
  modal: {
    okText: string;
    cancelText: string;
    closeAriaLabel: string;
  };
  /** Drawer 抽屉文案 */
  drawer: {
    closeAriaLabel: string;
  };
  /** Empty 空状态文案 */
  empty: {
    description: string;
  };
  /** Popconfirm 气泡确认框文案 */
  popconfirm: {
    okText: string;
    cancelText: string;
  };
  /** Pagination 分页文案 */
  pagination: {
    prev: string;
    next: string;
    total: string;
  };
}

/** 支持局部覆写的语言包类型 */
export interface DeepPartialLocale {
  /** 当前语言标识 */
  locale?: AuraLocale['locale'];
  /** 通用文案局部覆盖 */
  common?: Partial<AuraLocale['common']>;
  /** Modal 文案局部覆盖 */
  modal?: Partial<AuraLocale['modal']>;
  /** Drawer 文案局部覆盖 */
  drawer?: Partial<AuraLocale['drawer']>;
  /** Empty 文案局部覆盖 */
  empty?: Partial<AuraLocale['empty']>;
  /** Popconfirm 文案局部覆盖 */
  popconfirm?: Partial<AuraLocale['popconfirm']>;
  /** Pagination 文案局部覆盖 */
  pagination?: Partial<AuraLocale['pagination']>;
}

/** LocaleProvider 组件属性 */
export interface LocaleProviderProps {
  /** 完整语言包或局部覆盖文案（缺省字段自动回退父级或 zhCN） */
  locale?: DeepPartialLocale;
  /** 子元素 */
  children?: React.ReactNode;
}

/** 简体中文默认语言包 */
export const zhCN: AuraLocale = {
  locale: 'zh-CN',
  common: {
    okText: '确定',
    cancelText: '取消',
    closeText: '关闭',
    loadingText: '加载中...',
  },
  modal: {
    okText: '确定',
    cancelText: '取消',
    closeAriaLabel: '关闭对话框',
  },
  drawer: {
    closeAriaLabel: '关闭抽屉',
  },
  empty: {
    description: '暂无数据',
  },
  popconfirm: {
    okText: '确定',
    cancelText: '取消',
  },
  pagination: {
    prev: '上一页',
    next: '下一页',
    total: '共 {total} 条',
  },
};

/** 英文语言包 */
export const enUS: AuraLocale = {
  locale: 'en-US',
  common: {
    okText: 'OK',
    cancelText: 'Cancel',
    closeText: 'Close',
    loadingText: 'Loading...',
  },
  modal: {
    okText: 'OK',
    cancelText: 'Cancel',
    closeAriaLabel: 'Close dialog',
  },
  drawer: {
    closeAriaLabel: 'Close drawer',
  },
  empty: {
    description: 'No Data',
  },
  popconfirm: {
    okText: 'OK',
    cancelText: 'Cancel',
  },
  pagination: {
    prev: 'Previous',
    next: 'Next',
    total: 'Total {total} items',
  },
};

const LocaleContext = createContext<AuraLocale>(zhCN);

/** 将局部语言配置与基准语言包按模块浅合并 */
function mergeLocale(
  base: AuraLocale,
  override?: DeepPartialLocale,
): AuraLocale {
  if (!override) return base;
  return {
    locale: override.locale ?? base.locale,
    common: override.common
      ? { ...base.common, ...override.common }
      : base.common,
    modal: override.modal ? { ...base.modal, ...override.modal } : base.modal,
    drawer: override.drawer
      ? { ...base.drawer, ...override.drawer }
      : base.drawer,
    empty: override.empty ? { ...base.empty, ...override.empty } : base.empty,
    popconfirm: override.popconfirm
      ? { ...base.popconfirm, ...override.popconfirm }
      : base.popconfirm,
    pagination: override.pagination
      ? { ...base.pagination, ...override.pagination }
      : base.pagination,
  };
}

/** 轻量国际化上下文提供器，支持完整语言包与嵌套局部覆写 */
export const LocaleProvider: React.FC<LocaleProviderProps> = ({
  locale,
  children,
}) => {
  const parentLocale = useContext(LocaleContext);
  const merged = useMemo(
    () => mergeLocale(parentLocale, locale),
    [parentLocale, locale],
  );
  return React.createElement(
    LocaleContext.Provider,
    { value: merged },
    children,
  );
};

LocaleProvider.displayName = 'LocaleProvider';

/** 读取当前国际化语言包（缺省返回 zhCN） */
export function useLocale(): AuraLocale {
  return useContext(LocaleContext);
}
