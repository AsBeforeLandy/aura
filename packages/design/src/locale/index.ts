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
    defaultTitle: string;
  };
  /** Drawer 抽屉文案 */
  drawer: {
    closeAriaLabel: string;
    defaultTitle: string;
  };
  /** Popover 气泡卡片文案 */
  popover: {
    defaultTitle: string;
  };
  /** Notification 通知文案 */
  notification: {
    closeAriaLabel: string;
  };
  /** Dropdown 下拉菜单文案 */
  dropdown: {
    menuAriaLabel: string;
  };
  /** Breadcrumb 面包屑文案 */
  breadcrumb: {
    navAriaLabel: string;
  };
  /** Layout 布局文案 */
  layout: {
    siderAriaLabel: string;
    expandSiderAriaLabel: string;
    collapseSiderAriaLabel: string;
  };
  /** Menu 菜单文案 */
  menu: {
    expandAriaLabel: string;
    collapseAriaLabel: string;
  };
  /** Rate 评分文案 */
  rate: {
    ariaLabel: string;
    starAriaLabel: string;
  };
  /** Slider 滑块文案 */
  slider: {
    minAriaLabel: string;
    maxAriaLabel: string;
  };
  /** Steps 步骤条文案 */
  steps: {
    ariaLabel: string;
  };
  /** Scrollbar 滚动条文案 */
  scrollbar: {
    ariaLabel: string;
  };
  /** Typography 排版文案 */
  typography: {
    copy: string;
    copied: string;
    edit: string;
    expand: string;
    collapse: string;
  };
  /** TimePicker 时间选择器文案 */
  timePicker: {
    placeholder: string;
    now: string;
    ok: string;
    clearAriaLabel: string;
    panelAriaLabel: string;
    hour: string;
    minute: string;
    second: string;
  };
  /** Tree 树形控件文案 */
  tree: {
    emptyText: string;
    expandAriaLabel: string;
    collapseAriaLabel: string;
  };
  /** TreeSelect 树选择器文案 */
  treeSelect: {
    placeholder: string;
    notFoundContent: string;
    clearAriaLabel: string;
  };
  /** Cascader 级联选择器文案 */
  cascader: {
    placeholder: string;
    notFoundContent: string;
    clearAriaLabel: string;
  };
  /** Image 图片预览文案 */
  image: {
    preview: string;
    closeAriaLabel: string;
    zoomInAriaLabel: string;
    zoomOutAriaLabel: string;
    rotateLeftAriaLabel: string;
    rotateRightAriaLabel: string;
    flipHorizontalAriaLabel: string;
    flipVerticalAriaLabel: string;
    prevAriaLabel: string;
    nextAriaLabel: string;
  };
  /** Transfer 穿梭框文案 */
  transfer: {
    titles: [string, string];
    searchPlaceholder: string;
    notFoundContent: string;
    itemUnit: string;
    itemsUnit: string;
    moveToRightAriaLabel: string;
    moveToLeftAriaLabel: string;
    selectAllAriaLabel: string;
  };
  /** List 列表文案 */
  list: {
    emptyText: string;
  };
  /** AutoComplete 自动完成文案 */
  autoComplete: {
    placeholder: string;
    notFoundContent: string;
    clearAriaLabel: string;
  };
  /** ColorPicker 颜色选择器文案 */
  colorPicker: {
    triggerAriaLabel: string;
    panelAriaLabel: string;
    clear: string;
    presets: string;
    hexLabel: string;
  };
  /** FloatButton 悬浮按钮文案 */
  floatButton: {
    backTopAriaLabel: string;
    groupExpandAriaLabel: string;
    groupCollapseAriaLabel: string;
  };
  /** Tour 漫游式引导文案 */
  tour: {
    prev: string;
    next: string;
    finish: string;
    closeAriaLabel: string;
    stepIndicator: string;
  };
  /** QRCode 二维码文案 */
  qrCode: {
    expired: string;
    refresh: string;
    scanned: string;
    loading: string;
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
    startPlaceholder: string;
    endPlaceholder: string;
    today: string;
    now: string;
    ok: string;
    clear: string;
    panelAriaLabel: string;
    prevYearAriaLabel: string;
    nextYearAriaLabel: string;
    prevMonthAriaLabel: string;
    nextMonthAriaLabel: string;
    selectYear: string;
    selectMonth: string;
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
  /** Popover 文案局部覆盖 */
  popover?: Partial<AuraLocale['popover']>;
  /** Notification 文案局部覆盖 */
  notification?: Partial<AuraLocale['notification']>;
  /** Dropdown 文案局部覆盖 */
  dropdown?: Partial<AuraLocale['dropdown']>;
  /** Breadcrumb 文案局部覆盖 */
  breadcrumb?: Partial<AuraLocale['breadcrumb']>;
  /** Layout 文案局部覆盖 */
  layout?: Partial<AuraLocale['layout']>;
  /** Menu 文案局部覆盖 */
  menu?: Partial<AuraLocale['menu']>;
  /** Rate 文案局部覆盖 */
  rate?: Partial<AuraLocale['rate']>;
  /** Slider 文案局部覆盖 */
  slider?: Partial<AuraLocale['slider']>;
  /** Steps 文案局部覆盖 */
  steps?: Partial<AuraLocale['steps']>;
  /** Scrollbar 文案局部覆盖 */
  scrollbar?: Partial<AuraLocale['scrollbar']>;
  /** Typography 文案局部覆盖 */
  typography?: Partial<AuraLocale['typography']>;
  /** TimePicker 文案局部覆盖 */
  timePicker?: Partial<AuraLocale['timePicker']>;
  /** Tree 文案局部覆盖 */
  tree?: Partial<AuraLocale['tree']>;
  /** TreeSelect 文案局部覆盖 */
  treeSelect?: Partial<AuraLocale['treeSelect']>;
  /** Cascader 文案局部覆盖 */
  cascader?: Partial<AuraLocale['cascader']>;
  /** Image 文案局部覆盖 */
  image?: Partial<AuraLocale['image']>;
  /** Transfer 文案局部覆盖 */
  transfer?: Partial<AuraLocale['transfer']>;
  /** List 文案局部覆盖 */
  list?: Partial<AuraLocale['list']>;
  /** AutoComplete 文案局部覆盖 */
  autoComplete?: Partial<AuraLocale['autoComplete']>;
  /** ColorPicker 文案局部覆盖 */
  colorPicker?: Partial<AuraLocale['colorPicker']>;
  /** FloatButton 文案局部覆盖 */
  floatButton?: Partial<AuraLocale['floatButton']>;
  /** Tour 文案局部覆盖 */
  tour?: Partial<AuraLocale['tour']>;
  /** QRCode 文案局部覆盖 */
  qrCode?: Partial<AuraLocale['qrCode']>;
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
    defaultTitle: '对话框',
  },
  drawer: {
    closeAriaLabel: '关闭抽屉',
    defaultTitle: '抽屉',
  },
  popover: {
    defaultTitle: '气泡卡片',
  },
  notification: {
    closeAriaLabel: '关闭通知',
  },
  dropdown: {
    menuAriaLabel: '下拉菜单',
  },
  breadcrumb: {
    navAriaLabel: '面包屑导航',
  },
  layout: {
    siderAriaLabel: '侧边栏',
    expandSiderAriaLabel: '展开侧边栏',
    collapseSiderAriaLabel: '收起侧边栏',
  },
  menu: {
    expandAriaLabel: '展开菜单',
    collapseAriaLabel: '折叠菜单',
  },
  rate: {
    ariaLabel: '评分',
    starAriaLabel: '{value} 星',
  },
  slider: {
    minAriaLabel: '最小值',
    maxAriaLabel: '最大值',
  },
  steps: {
    ariaLabel: '步骤条',
  },
  scrollbar: {
    ariaLabel: '可滚动区域',
  },
  typography: {
    copy: '复制',
    copied: '已复制',
    edit: '编辑',
    expand: '展开',
    collapse: '收起',
  },
  timePicker: {
    placeholder: '请选择时间',
    now: '此刻',
    ok: '确定',
    clearAriaLabel: '清除时间',
    panelAriaLabel: '选择时间',
    hour: '时',
    minute: '分',
    second: '秒',
  },
  tree: {
    emptyText: '暂无数据',
    expandAriaLabel: '展开节点',
    collapseAriaLabel: '收起节点',
  },
  treeSelect: {
    placeholder: '请选择',
    notFoundContent: '无匹配节点',
    clearAriaLabel: '清空选择',
  },
  cascader: {
    placeholder: '请选择',
    notFoundContent: '无匹配选项',
    clearAriaLabel: '清空选择',
  },
  image: {
    preview: '预览',
    closeAriaLabel: '关闭预览',
    zoomInAriaLabel: '放大',
    zoomOutAriaLabel: '缩小',
    rotateLeftAriaLabel: '向左旋转',
    rotateRightAriaLabel: '向右旋转',
    flipHorizontalAriaLabel: '水平翻转',
    flipVerticalAriaLabel: '垂直翻转',
    prevAriaLabel: '上一张',
    nextAriaLabel: '下一张',
  },
  transfer: {
    titles: ['源列表', '目标列表'],
    searchPlaceholder: '请输入搜索内容',
    notFoundContent: '暂无数据',
    itemUnit: '项',
    itemsUnit: '项',
    moveToRightAriaLabel: '移至右侧',
    moveToLeftAriaLabel: '移至左侧',
    selectAllAriaLabel: '全选',
  },
  list: {
    emptyText: '暂无数据',
  },
  autoComplete: {
    placeholder: '请输入',
    notFoundContent: '无匹配建议',
    clearAriaLabel: '清除输入',
  },
  colorPicker: {
    triggerAriaLabel: '选择颜色',
    panelAriaLabel: '颜色选择面板',
    clear: '清空',
    presets: '推荐色板',
    hexLabel: 'HEX 色值',
  },
  floatButton: {
    backTopAriaLabel: '返回顶部',
    groupExpandAriaLabel: '展开悬浮按钮组',
    groupCollapseAriaLabel: '收起悬浮按钮组',
  },
  tour: {
    prev: '上一步',
    next: '下一步',
    finish: '完成引导',
    closeAriaLabel: '关闭引导',
    stepIndicator: '{current} / {total}',
  },
  qrCode: {
    expired: '二维码已过期',
    refresh: '点击刷新',
    scanned: '已扫描',
    loading: '二维码生成中...',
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
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    today: '今天',
    now: '此刻',
    ok: '确定',
    clear: '清除日期',
    panelAriaLabel: '选择日期',
    prevYearAriaLabel: '上一年',
    nextYearAriaLabel: '下一年',
    prevMonthAriaLabel: '上一月',
    nextMonthAriaLabel: '下一月',
    selectYear: '选择年份',
    selectMonth: '选择月份',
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
    defaultTitle: 'Dialog',
  },
  drawer: {
    closeAriaLabel: 'Close drawer',
    defaultTitle: 'Drawer',
  },
  popover: {
    defaultTitle: 'Popover',
  },
  notification: {
    closeAriaLabel: 'Close notification',
  },
  dropdown: {
    menuAriaLabel: 'Dropdown menu',
  },
  breadcrumb: {
    navAriaLabel: 'Breadcrumb',
  },
  layout: {
    siderAriaLabel: 'Sidebar',
    expandSiderAriaLabel: 'Expand sidebar',
    collapseSiderAriaLabel: 'Collapse sidebar',
  },
  menu: {
    expandAriaLabel: 'Expand menu',
    collapseAriaLabel: 'Collapse menu',
  },
  rate: {
    ariaLabel: 'Rating',
    starAriaLabel: '{value} stars',
  },
  slider: {
    minAriaLabel: 'Minimum value',
    maxAriaLabel: 'Maximum value',
  },
  steps: {
    ariaLabel: 'Steps',
  },
  scrollbar: {
    ariaLabel: 'Scrollable region',
  },
  typography: {
    copy: 'Copy',
    copied: 'Copied',
    edit: 'Edit',
    expand: 'Expand',
    collapse: 'Collapse',
  },
  timePicker: {
    placeholder: 'Select time',
    now: 'Now',
    ok: 'OK',
    clearAriaLabel: 'Clear time',
    panelAriaLabel: 'Select time',
    hour: 'Hour',
    minute: 'Min',
    second: 'Sec',
  },
  tree: {
    emptyText: 'No Data',
    expandAriaLabel: 'Expand node',
    collapseAriaLabel: 'Collapse node',
  },
  treeSelect: {
    placeholder: 'Please select',
    notFoundContent: 'No matching nodes',
    clearAriaLabel: 'Clear selection',
  },
  cascader: {
    placeholder: 'Please select',
    notFoundContent: 'No matching options',
    clearAriaLabel: 'Clear selection',
  },
  image: {
    preview: 'Preview',
    closeAriaLabel: 'Close preview',
    zoomInAriaLabel: 'Zoom in',
    zoomOutAriaLabel: 'Zoom out',
    rotateLeftAriaLabel: 'Rotate left',
    rotateRightAriaLabel: 'Rotate right',
    flipHorizontalAriaLabel: 'Flip horizontal',
    flipVerticalAriaLabel: 'Flip vertical',
    prevAriaLabel: 'Previous image',
    nextAriaLabel: 'Next image',
  },
  transfer: {
    titles: ['Source', 'Target'],
    searchPlaceholder: 'Search here',
    notFoundContent: 'No Data',
    itemUnit: 'item',
    itemsUnit: 'items',
    moveToRightAriaLabel: 'Move to target',
    moveToLeftAriaLabel: 'Move to source',
    selectAllAriaLabel: 'Select all',
  },
  list: {
    emptyText: 'No Data',
  },
  autoComplete: {
    placeholder: 'Please input',
    notFoundContent: 'No suggestions',
    clearAriaLabel: 'Clear input',
  },
  colorPicker: {
    triggerAriaLabel: 'Pick color',
    panelAriaLabel: 'Color picker panel',
    clear: 'Clear',
    presets: 'Presets',
    hexLabel: 'HEX',
  },
  floatButton: {
    backTopAriaLabel: 'Back to top',
    groupExpandAriaLabel: 'Expand floating action group',
    groupCollapseAriaLabel: 'Collapse floating action group',
  },
  tour: {
    prev: 'Previous',
    next: 'Next',
    finish: 'Finish',
    closeAriaLabel: 'Close tour',
    stepIndicator: '{current} / {total}',
  },
  qrCode: {
    expired: 'QR code expired',
    refresh: 'Refresh',
    scanned: 'Scanned',
    loading: 'Loading QR code...',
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
    startPlaceholder: 'Start date',
    endPlaceholder: 'End date',
    today: 'Today',
    now: 'Now',
    ok: 'OK',
    clear: 'Clear date',
    panelAriaLabel: 'Select date',
    prevYearAriaLabel: 'Previous year',
    nextYearAriaLabel: 'Next year',
    prevMonthAriaLabel: 'Previous month',
    nextMonthAriaLabel: 'Next month',
    selectYear: 'Select year',
    selectMonth: 'Select month',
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
    popover: override.popover
      ? { ...base.popover, ...override.popover }
      : base.popover,
    notification: override.notification
      ? { ...base.notification, ...override.notification }
      : base.notification,
    dropdown: override.dropdown
      ? { ...base.dropdown, ...override.dropdown }
      : base.dropdown,
    breadcrumb: override.breadcrumb
      ? { ...base.breadcrumb, ...override.breadcrumb }
      : base.breadcrumb,
    layout: override.layout
      ? { ...base.layout, ...override.layout }
      : base.layout,
    menu: override.menu ? { ...base.menu, ...override.menu } : base.menu,
    rate: override.rate ? { ...base.rate, ...override.rate } : base.rate,
    slider: override.slider
      ? { ...base.slider, ...override.slider }
      : base.slider,
    steps: override.steps ? { ...base.steps, ...override.steps } : base.steps,
    scrollbar: override.scrollbar
      ? { ...base.scrollbar, ...override.scrollbar }
      : base.scrollbar,
    typography: override.typography
      ? { ...base.typography, ...override.typography }
      : base.typography,
    timePicker: override.timePicker
      ? { ...base.timePicker, ...override.timePicker }
      : base.timePicker,
    tree: override.tree ? { ...base.tree, ...override.tree } : base.tree,
    treeSelect: override.treeSelect
      ? { ...base.treeSelect, ...override.treeSelect }
      : base.treeSelect,
    cascader: override.cascader
      ? { ...base.cascader, ...override.cascader }
      : base.cascader,
    image: override.image ? { ...base.image, ...override.image } : base.image,
    transfer: override.transfer
      ? { ...base.transfer, ...override.transfer }
      : base.transfer,
    list: override.list ? { ...base.list, ...override.list } : base.list,
    autoComplete: override.autoComplete
      ? { ...base.autoComplete, ...override.autoComplete }
      : base.autoComplete,
    colorPicker: override.colorPicker
      ? { ...base.colorPicker, ...override.colorPicker }
      : base.colorPicker,
    floatButton: override.floatButton
      ? { ...base.floatButton, ...override.floatButton }
      : base.floatButton,
    tour: override.tour ? { ...base.tour, ...override.tour } : base.tour,
    qrCode: override.qrCode
      ? { ...base.qrCode, ...override.qrCode }
      : base.qrCode,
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
