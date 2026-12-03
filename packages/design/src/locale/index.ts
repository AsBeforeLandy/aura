import React, { createContext, useContext, useMemo } from 'react';

/** Form 默认校验提示模板 */
export interface FormValidateMessages {
  /** 默认校验失败文案 */
  default: string;
  /** 必填校验失败文案 */
  required: string;
  /** 数值精确相等校验失败文案，支持 `{len}` */
  lenNumber: string;
  /** 字符串/数组精确长度校验失败文案，支持 `{len}` */
  lenString: string;
  /** 数值最小值校验失败文案，支持 `{min}` */
  minNumber: string;
  /** 数值最大值校验失败文案，支持 `{max}` */
  maxNumber: string;
  /** 字符串/数组最小长度校验失败文案，支持 `{min}` */
  minString: string;
  /** 字符串/数组最大长度校验失败文案，支持 `{max}` */
  maxString: string;
  /** 枚举校验失败文案，支持 `{enum}` */
  enum: string;
  /** 内置格式类型校验失败文案，支持 `{type}` */
  type: string;
  /** 布尔类型校验失败文案 */
  boolean: string;
  /** 数组类型校验失败文案 */
  array: string;
  /** 日期类型校验失败文案 */
  date: string;
  /** 字符串类型校验失败文案 */
  string: string;
  /** 正则校验失败文案 */
  pattern: string;
  /** 数组元素校验失败文案，支持 `{index}` 与 `{error}` */
  arrayElement: string;
}

/** Result 各状态文案映射 */
export interface ResultLocaleMap {
  success: string;
  error: string;
  warning: string;
  info: string;
  '404': string;
  '403': string;
  '500': string;
}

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
    noResultDescription: string;
    notFoundDescription: string;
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
    navAriaLabel: string;
    pageAriaLabel: string;
    itemsPerPage: string;
    sizeChangerAriaLabel: string;
    jumpTo: string;
    page: string;
    jumpToAriaLabel: string;
  };
  /** Upload 上传文案 */
  upload: {
    triggerText: string;
    triggerAriaLabel: string;
    removeAriaLabel: string;
    removeTitle: string;
    draggerAriaLabel: string;
    draggerText: string;
    draggerHint: string;
  };
  /** Select 选择器文案 */
  select: {
    placeholder: string;
    notFoundContent: string;
    loadingText: string;
    clearAriaLabel: string;
    omittedTitle: string;
  };
  /** Input 输入框文案 */
  input: {
    clearAriaLabel: string;
    showPasswordAriaLabel: string;
    hidePasswordAriaLabel: string;
    searchAriaLabel: string;
  };
  /** InputNumber 数字输入框文案 */
  inputNumber: {
    increaseAriaLabel: string;
    decreaseAriaLabel: string;
  };
  /** Form 表单文案 */
  form: {
    optional: string;
    validateMessages: FormValidateMessages;
  };
  /** Result 结果页文案 */
  result: {
    statusAriaLabel: ResultLocaleMap;
    titles: ResultLocaleMap;
  };
  /** Table 数据表格文案 */
  Table: {
    emptyText: string;
    sortAscAriaLabel: string;
    sortDescAriaLabel: string;
    cancelSortAriaLabel: string;
    selectAllAriaLabel: string;
    selectRowAriaLabel: string;
    filterConfirm: string;
    filterReset: string;
    filterEmptyText: string;
    filterAriaLabel: string;
    filterSearchPlaceholder: string;
    expandAriaLabel: string;
    collapseAriaLabel: string;
    selectionAll: string;
    selectInvert: string;
    selectNone: string;
    selectionDropdownAriaLabel: string;
  };
  /** DatePicker 日期选择器文案 */
  DatePicker: {
    placeholder: string;
    today: string;
    clear: string;
    panelAriaLabel: string;
    prevYearAriaLabel: string;
    nextYearAriaLabel: string;
    prevMonthAriaLabel: string;
    nextMonthAriaLabel: string;
    weekdays: string[];
    months: string[];
    yearFormat: string;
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
  /** Upload 文案局部覆盖 */
  upload?: Partial<AuraLocale['upload']>;
  /** Select 文案局部覆盖 */
  select?: Partial<AuraLocale['select']>;
  /** Input 文案局部覆盖 */
  input?: Partial<AuraLocale['input']>;
  /** InputNumber 文案局部覆盖 */
  inputNumber?: Partial<AuraLocale['inputNumber']>;
  /** Form 文案局部覆盖 */
  form?: {
    optional?: string;
    validateMessages?: Partial<FormValidateMessages>;
  };
  /** Result 文案局部覆盖 */
  result?: {
    statusAriaLabel?: Partial<ResultLocaleMap>;
    titles?: Partial<ResultLocaleMap>;
  };
  /** Table 文案局部覆盖 */
  Table?: Partial<AuraLocale['Table']>;
  /** DatePicker 文案局部覆盖 */
  DatePicker?: Partial<AuraLocale['DatePicker']>;
}

/** LocaleProvider 组件属性 */
export interface LocaleProviderProps {
  /** 完整语言包或局部覆盖文案（缺省字段自动回退父级或 zhCN） */
  locale?: AuraLocale | DeepPartialLocale;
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
    noResultDescription: '未找到匹配结果',
    notFoundDescription: '抱歉，您访问的页面不存在',
  },
  popconfirm: {
    okText: '确定',
    cancelText: '取消',
  },
  pagination: {
    prev: '上一页',
    next: '下一页',
    total: '共 {total} 条',
    navAriaLabel: '分页',
    pageAriaLabel: '第 {page} 页',
    itemsPerPage: '{size} 条/页',
    sizeChangerAriaLabel: '每页条数',
    jumpTo: '跳至',
    page: '页',
    jumpToAriaLabel: '跳转页码',
  },
  upload: {
    triggerText: '点击上传',
    triggerAriaLabel: '选择文件上传',
    removeAriaLabel: '删除 {name}',
    removeTitle: '删除文件',
    draggerAriaLabel: '拖拽文件到此区域上传',
    draggerText: '将文件拖拽到此区域上传',
    draggerHint: '支持单个或批量上传',
  },
  select: {
    placeholder: '请选择',
    notFoundContent: '无匹配选项',
    loadingText: '加载中...',
    clearAriaLabel: '清除',
    omittedTitle: '还有 {count} 项未显示',
  },
  input: {
    clearAriaLabel: '清除',
    showPasswordAriaLabel: '显示密码',
    hidePasswordAriaLabel: '隐藏密码',
    searchAriaLabel: '搜索',
  },
  inputNumber: {
    increaseAriaLabel: '增加数值',
    decreaseAriaLabel: '减少数值',
  },
  form: {
    optional: '(可选)',
    validateMessages: {
      default: '验证失败',
      required: '此字段为必填项',
      lenNumber: '应为 {len}',
      lenString: '长度应为 {len} 个字符',
      minNumber: '最小值应为 {min}',
      maxNumber: '最大值应为 {max}',
      minString: '最少输入 {min} 个字符',
      maxString: '最多输入 {max} 个字符',
      enum: '值必须是 {enum} 之一',
      type: '格式不正确（{type}）',
      boolean: '必须是布尔值',
      array: '必须是数组',
      date: '必须是有效日期',
      string: '必须是字符串',
      pattern: '格式不正确',
      arrayElement: '第 {index} 项不合法：{error}',
    },
  },
  result: {
    statusAriaLabel: {
      success: '成功',
      error: '错误',
      warning: '警告',
      info: '提示',
      '404': '页面不存在',
      '403': '无权限访问',
      '500': '服务器错误',
    },
    titles: {
      success: '操作成功',
      error: '操作失败',
      warning: '注意',
      info: '提示信息',
      '404': '抱歉，您访问的页面不存在',
      '403': '抱歉，您无权访问此页面',
      '500': '抱歉，服务器出错了',
    },
  },
  Table: {
    emptyText: '暂无数据',
    sortAscAriaLabel: '点击升序排序',
    sortDescAriaLabel: '点击降序排序',
    cancelSortAriaLabel: '点击取消排序',
    selectAllAriaLabel: '全选所有行',
    selectRowAriaLabel: '选择第 {index} 行',
    filterConfirm: '确定',
    filterReset: '重置',
    filterEmptyText: '无筛选项',
    filterAriaLabel: '筛选',
    filterSearchPlaceholder: '在筛选项中搜索',
    expandAriaLabel: '展开行',
    collapseAriaLabel: '收起行',
    selectionAll: '全选所有',
    selectInvert: '反选当页',
    selectNone: '清空所有',
    selectionDropdownAriaLabel: '选择更多项',
  },
  DatePicker: {
    placeholder: '请选择日期',
    today: '今天',
    clear: '清除日期',
    panelAriaLabel: '选择日期',
    prevYearAriaLabel: '上一年',
    nextYearAriaLabel: '下一年',
    prevMonthAriaLabel: '上一月',
    nextMonthAriaLabel: '下一月',
    weekdays: ['日', '一', '二', '三', '四', '五', '六'],
    months: [
      '1月',
      '2月',
      '3月',
      '4月',
      '5月',
      '6月',
      '7月',
      '8月',
      '9月',
      '10月',
      '11月',
      '12月',
    ],
    yearFormat: '{year}年',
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
    noResultDescription: 'No matching results',
    notFoundDescription: 'Sorry, the page you visited does not exist',
  },
  popconfirm: {
    okText: 'OK',
    cancelText: 'Cancel',
  },
  pagination: {
    prev: 'Previous',
    next: 'Next',
    total: 'Total {total} items',
    navAriaLabel: 'Pagination',
    pageAriaLabel: 'Page {page}',
    itemsPerPage: '{size} / page',
    sizeChangerAriaLabel: 'Items per page',
    jumpTo: 'Go to',
    page: 'Page',
    jumpToAriaLabel: 'Go to page',
  },
  upload: {
    triggerText: 'Click to Upload',
    triggerAriaLabel: 'Select files to upload',
    removeAriaLabel: 'Remove {name}',
    removeTitle: 'Remove file',
    draggerAriaLabel: 'Drag files here to upload',
    draggerText: 'Drag files to this area to upload',
    draggerHint: 'Support for a single or bulk upload',
  },
  select: {
    placeholder: 'Please select',
    notFoundContent: 'No matching options',
    loadingText: 'Loading...',
    clearAriaLabel: 'Clear',
    omittedTitle: '{count} more items',
  },
  input: {
    clearAriaLabel: 'Clear',
    showPasswordAriaLabel: 'Show password',
    hidePasswordAriaLabel: 'Hide password',
    searchAriaLabel: 'Search',
  },
  inputNumber: {
    increaseAriaLabel: 'Increase value',
    decreaseAriaLabel: 'Decrease value',
  },
  form: {
    optional: '(optional)',
    validateMessages: {
      default: 'Validation failed',
      required: 'This field is required',
      lenNumber: 'Must be {len}',
      lenString: 'Must be {len} characters',
      minNumber: 'Minimum value is {min}',
      maxNumber: 'Maximum value is {max}',
      minString: 'Must be at least {min} characters',
      maxString: 'Cannot exceed {max} characters',
      enum: 'Must be one of {enum}',
      type: 'Invalid format ({type})',
      boolean: 'Must be a boolean',
      array: 'Must be an array',
      date: 'Must be a valid date',
      string: 'Must be a string',
      pattern: 'Invalid format',
      arrayElement: 'Item {index} is invalid: {error}',
    },
  },
  result: {
    statusAriaLabel: {
      success: 'Success',
      error: 'Error',
      warning: 'Warning',
      info: 'Info',
      '404': 'Not Found',
      '403': 'Forbidden',
      '500': 'Server Error',
    },
    titles: {
      success: 'Success',
      error: 'Error',
      warning: 'Warning',
      info: 'Information',
      '404': 'Sorry, the page you visited does not exist',
      '403': 'Sorry, you are not authorized to access this page',
      '500': 'Sorry, something went wrong',
    },
  },
  Table: {
    emptyText: 'No Data',
    sortAscAriaLabel: 'Sort ascending',
    sortDescAriaLabel: 'Sort descending',
    cancelSortAriaLabel: 'Cancel sorting',
    selectAllAriaLabel: 'Select all rows',
    selectRowAriaLabel: 'Select row {index}',
    filterConfirm: 'OK',
    filterReset: 'Reset',
    filterEmptyText: 'No filters',
    filterAriaLabel: 'Filter',
    filterSearchPlaceholder: 'Search in filters',
    expandAriaLabel: 'Expand row',
    collapseAriaLabel: 'Collapse row',
    selectionAll: 'Select all data',
    selectInvert: 'Invert current page',
    selectNone: 'Clear all data',
    selectionDropdownAriaLabel: 'More selection options',
  },
  DatePicker: {
    placeholder: 'Select date',
    today: 'Today',
    clear: 'Clear date',
    panelAriaLabel: 'Select date',
    prevYearAriaLabel: 'Previous year',
    nextYearAriaLabel: 'Next year',
    prevMonthAriaLabel: 'Previous month',
    nextMonthAriaLabel: 'Next month',
    weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    months: [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    yearFormat: '{year}',
  },
};

/** 替换语言包模板中的 `{key}` 占位符 */
export function formatLocaleMessage(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (raw, key: string) =>
    params[key] !== undefined ? String(params[key]) : raw,
  );
}

const LocaleContext = createContext<AuraLocale>(zhCN);

/** 将局部语言配置与基准语言包按模块合并 */
function mergeLocale(
  base: AuraLocale,
  override?: AuraLocale | DeepPartialLocale,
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
    upload: override.upload
      ? { ...base.upload, ...override.upload }
      : base.upload,
    select: override.select
      ? { ...base.select, ...override.select }
      : base.select,
    input: override.input ? { ...base.input, ...override.input } : base.input,
    inputNumber: override.inputNumber
      ? { ...base.inputNumber, ...override.inputNumber }
      : base.inputNumber,
    form: override.form
      ? {
          optional: override.form.optional ?? base.form.optional,
          validateMessages: override.form.validateMessages
            ? {
                ...base.form.validateMessages,
                ...override.form.validateMessages,
              }
            : base.form.validateMessages,
        }
      : base.form,
    result: override.result
      ? {
          statusAriaLabel: override.result.statusAriaLabel
            ? {
                ...base.result.statusAriaLabel,
                ...override.result.statusAriaLabel,
              }
            : base.result.statusAriaLabel,
          titles: override.result.titles
            ? { ...base.result.titles, ...override.result.titles }
            : base.result.titles,
        }
      : base.result,
    Table: override.Table ? { ...base.Table, ...override.Table } : base.Table,
    DatePicker: override.DatePicker
      ? { ...base.DatePicker, ...override.DatePicker }
      : base.DatePicker,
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
