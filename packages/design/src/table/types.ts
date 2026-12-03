import type React from 'react';
import type { PaginationProps } from '../pagination';
import type { SpinProps } from '../spin';
import type { AuraLocale } from '../locale';

/** 表格尺寸 */
export type TableSize = 'sm' | 'md' | 'lg';

/** 表格排序方向 */
export type TableSortOrder = 'ascend' | 'descend' | null;

/** 表格列对齐方式 */
export type TableAlign = 'left' | 'center' | 'right';

/** 表格固定列方位 */
export type TableFixedType = 'left' | 'right' | boolean;

/** 表格响应式断点 */
export type TableBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

/** 表格行键类型 */
export type TableRowKey = React.Key;

/** 表格筛选值类型 */
export type TableFilterValue = string | number | boolean;

/** 内置快捷选择项标识常量 */
export const SELECTION_ALL = 'SELECT_ALL' as const;
export const SELECTION_INVERT = 'SELECT_INVERT' as const;
export const SELECTION_NONE = 'SELECT_NONE' as const;

/** 辅助列位置占位标记（用于 columns 数组内自由调整选择列/展开列顺序） */
export const SELECTION_COLUMN: unique symbol = Symbol(
  'AURA_TABLE_SELECTION_COLUMN',
);
export const EXPAND_COLUMN: unique symbol = Symbol('AURA_TABLE_EXPAND_COLUMN');

/** 内置快捷选择类型 */
export type TableBuiltInSelection =
  typeof SELECTION_ALL | typeof SELECTION_INVERT | typeof SELECTION_NONE;

/** 自定义快捷选择项 */
export interface TableSelectionItem {
  key: string;
  text: React.ReactNode;
  onSelect?: (changeableRowKeys: React.Key[]) => void;
}

/** 表格筛选项（支持 children 嵌套用于 filterMode="tree" 树形筛选） */
export interface TableColumnFilterItem {
  /** 展示文案 */
  text: React.ReactNode;
  /** 筛选匹配值 */
  value: TableFilterValue;
  /** 子筛选项（树形筛选模式使用） */
  children?: TableColumnFilterItem[];
}

/** 自定义筛选浮层渲染参数 */
export interface TableFilterDropdownProps {
  /** 更新待确认的选中筛选值 */
  setSelectedKeys: (keys: TableFilterValue[]) => void;
  /** 当前待确认的选中筛选值 */
  selectedKeys: TableFilterValue[];
  /** 提交筛选并关闭浮层（默认关闭） */
  confirm: (param?: { closeDropdown?: boolean }) => void;
  /** 清空筛选值 */
  clearFilters: () => void;
  /** 关闭筛选浮层 */
  close: () => void;
  /** 当前浮层是否可见 */
  visible: boolean;
}

/** 表格列排序对象配置（支持多列优先级排序） */
export interface TableSorterObject<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 比较函数 */
  compare?: (a: T, b: T) => number;
  /** 多列排序优先级（数值越大优先级越高） */
  multiple?: number;
}

/** 单元格省略配置 */
export type TableEllipsisConfig = boolean | { showTitle?: boolean };

/** 单元格 / 表头单元格自定义属性（支持 colSpan / rowSpan 合并） */
export interface TableCellAttributes extends React.TdHTMLAttributes<HTMLTableCellElement> {
  colSpan?: number;
  rowSpan?: number;
}

/** 表格列定义 */
export interface TableColumn<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 列唯一标识（若省略则回退为 dataIndex） */
  key?: string;
  /** 列标题 */
  title: React.ReactNode;
  /** 列数据字段名或嵌套路径数组（如 ['user', 'name']） */
  dataIndex?: keyof T | string | readonly (string | number)[];
  /** 列宽 */
  width?: number | string;
  /**
   * 单元格对齐方式
   * @default 'left'
   */
  align?: TableAlign;
  /** 自定义单元格渲染函数 */
  render?: (value: unknown, record: T, index: number) => React.ReactNode;
  /** 排序开关、比较函数或多列排序配置 */
  sorter?: boolean | ((a: T, b: T) => number) | TableSorterObject<T>;
  /**
   * 允许切换的排序方向序列
   * @default ['ascend', 'descend']
   */
  sortDirections?: ('ascend' | 'descend')[];
  /** 默认排序方向（非受控） */
  defaultSortOrder?: TableSortOrder;
  /** 当前排序方向（受控） */
  sortOrder?: TableSortOrder;
  /** 是否在排序按钮上显示原生 title 提示 */
  showSorterTooltip?: boolean;
  /** 筛选项列表（支持 children 嵌套树形） */
  filters?: TableColumnFilterItem[];
  /**
   * 筛选菜单展示形态：普通列表或树形多级
   * @default 'menu'
   */
  filterMode?: 'menu' | 'tree';
  /** 是否支持在筛选浮层内实时搜索（可传入自定义匹配函数） */
  filterSearch?:
    boolean | ((input: string, item: TableColumnFilterItem) => boolean);
  /** 点击重置按钮时是否恢复为 defaultFilteredValue（默认清空） */
  filterResetToDefaultFilteredValue?: boolean;
  /** 本地筛选函数 */
  onFilter?: (value: TableFilterValue, record: T) => boolean;
  /** 受控筛选值 */
  filteredValue?: TableFilterValue[] | null;
  /** 默认筛选值（非受控） */
  defaultFilteredValue?: TableFilterValue[] | null;
  /**
   * 是否允许多选筛选
   * @default true
   */
  filterMultiple?: boolean;
  /** 自定义筛选浮层 */
  filterDropdown?:
    React.ReactNode | ((props: TableFilterDropdownProps) => React.ReactNode);
  /** 自定义筛选图标 */
  filterIcon?: React.ReactNode | ((filtered: boolean) => React.ReactNode);
  /** 筛选菜单展开变化回调 */
  onFilterDropdownOpenChange?: (open: boolean) => void;
  /** 固定列方位（'left' | 'right' | true，传 true 等价于 'left'） */
  fixed?: TableFixedType;
  /** 响应式断点列表（仅在匹配断点时展示该列） */
  responsive?: TableBreakpoint[];
  /**
   * 单元格文本过长时是否单行省略（支持对象 { showTitle?: boolean }）
   * @default false
   */
  ellipsis?: TableEllipsisConfig;
  /** 子列（用于多级表头分组） */
  children?: TableColumn<T>[];
  /** 自定义单元格属性（支持 colSpan / rowSpan 合并） */
  onCell?: (record: T, index: number) => TableCellAttributes;
  /** 自定义表头单元格属性 */
  onHeaderCell?: (column: TableColumn<T>) => TableCellAttributes;
  /** 列自定义类名 */
  className?: string;
}

/** 列配置数组项（支持普通列或辅助列顺序占位符） */
export type TableColumnItem<
  T extends Record<string, unknown> = Record<string, unknown>,
> = TableColumn<T> | typeof SELECTION_COLUMN | typeof EXPAND_COLUMN;

/** 表格行选择配置 */
export interface TableRowSelection<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /**
   * 选择框类型：多选或单选
   * @default 'checkbox'
   */
  type?: 'checkbox' | 'radio';
  /** 受控选中行 key 列表 */
  selectedRowKeys?: React.Key[];
  /** 非受控默认选中行 key 列表 */
  defaultSelectedRowKeys?: React.Key[];
  /** 选中行变化回调 */
  onChange?: (keys: React.Key[], rows: T[]) => void;
  /** 用户手动选择 / 取消选择某行回调 */
  onSelect?: (record: T, selected: boolean, selectedRows: T[]) => void;
  /** 用户手动全选 / 取消全选回调 */
  onSelectAll?: (selected: boolean, selectedRows: T[], changeRows: T[]) => void;
  /** 自定义每行选择框属性（支持按行禁用） */
  getCheckboxProps?: (record: T) => { disabled?: boolean };
  /** 选择列宽度 */
  columnWidth?: number | string;
  /** 自定义选择列表头内容 */
  columnTitle?: React.ReactNode;
  /** 是否隐藏全选复选框 */
  hideSelectAll?: boolean;
  /** 固定选择列在左侧 */
  fixed?: boolean | 'left';
  /** 数据翻页或变化时是否保留不在当前数据中的已选 key */
  preserveSelectedRowKeys?: boolean;
  /**
   * 自定义表头快捷选择下拉菜单：
   * - 传 `true` 使用默认内置项（全选所有 / 反选当页 / 清空所有）
   * - 传数组可自由组合内置常量与自定义 `{ key, text, onSelect }`
   */
  selections?: boolean | (TableBuiltInSelection | TableSelectionItem)[];
  /**
   * 树形数据模式下父子节点选中状态是否完全独立（不关联）
   * @default true
   */
  checkStrictly?: boolean;
}

/** 表格展开行与树形展开配置 */
export interface TableExpandable<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 额外的展开行内容渲染函数 */
  expandedRowRender?: (
    record: T,
    index: number,
    indent: number,
    expanded: boolean,
  ) => React.ReactNode;
  /** 判断某行是否允许展开 */
  rowExpandable?: (record: T) => boolean;
  /** 受控展开行 key 列表 */
  expandedRowKeys?: React.Key[];
  /** 默认展开行 key 列表 */
  defaultExpandedRowKeys?: React.Key[];
  /** 是否默认展开所有行 */
  defaultExpandAllRows?: boolean;
  /** 点击展开图标时回调 */
  onExpand?: (expanded: boolean, record: T) => void;
  /** 展开行 key 变化回调 */
  onExpandedRowsChange?: (expandedKeys: readonly React.Key[]) => void;
  /** 是否点击整行触发展开 / 收起 */
  expandRowByClick?: boolean;
  /**
   * 是否展示默认展开图标列（设 false 时可仅依赖 expandRowByClick）
   * @default true
   */
  showExpandColumn?: boolean;
  /** 展开列宽度 */
  columnWidth?: number | string;
  /** 展开列表头内容 */
  columnTitle?: React.ReactNode;
  /** 固定展开列在左侧 */
  fixed?: boolean | 'left';
  /**
   * 树形数据每层缩进像素
   * @default 16
   */
  indentSize?: number;
  /** 自定义展开图标渲染 */
  expandIcon?: (props: {
    expanded: boolean;
    expandable: boolean;
    record: T;
    onExpand: (record: T, e: React.MouseEvent<HTMLElement>) => void;
  }) => React.ReactNode;
  /** 展开行的附加类名 */
  expandedRowClassName?: (record: T, index: number, indent: number) => string;
}

/** 表格滚动配置 */
export interface TableScroll {
  /** 表格最小横向宽度，超出容器时出现横向滚动 */
  x?: number | string | true;
  /** 表体最大纵向高度，超出时出现纵向滚动 */
  y?: number | string;
}

/** 分页条位置 */
export type TablePaginationPosition =
  | 'topLeft'
  | 'topCenter'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomCenter'
  | 'bottomRight';

/** 表格分页配置（total 可省略，缺省自动使用筛选后的数据长度） */
export type TablePaginationConfig = Omit<PaginationProps, 'total'> & {
  /** 数据总条数（缺省取筛选后的 dataSource.length） */
  total?: number;
  /**
   * 分页器位置数组
   * @default ['bottomRight']
   */
  position?: TablePaginationPosition[];
};

/** 排序结果对象（供 Table onChange 使用） */
export interface TableSorterResult<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  column?: TableColumn<T>;
  order?: TableSortOrder;
  field?: TableColumn<T>['dataIndex'];
  columnKey?: string;
}

/** 表格 onChange 附加信息 */
export interface TableChangeExtra<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  currentDataSource: T[];
  action: 'paginate' | 'sort' | 'filter';
}

/** 表格局部文案覆写 */
export type TableLocale = Partial<AuraLocale['Table']>;

/** 表格加载配置（布尔或 SpinProps） */
export type TableLoadingConfig = boolean | SpinProps;

/** JSX 声明式列组件属性（Table.Column） */
export type TableColumnProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> = Omit<TableColumn<T>, 'children'>;

/** JSX 声明式分组列组件属性（Table.ColumnGroup） */
export interface TableColumnGroupProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<TableColumn<T>, 'children' | 'dataIndex'> {
  children?: React.ReactNode;
}

/** 表格组件属性 */
export interface TableProps<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  /** 列配置数组（支持嵌套 children 分组表头与 SELECTION_COLUMN / EXPAND_COLUMN 占位；使用 JSX Table.Column 时可省略） */
  columns?: TableColumnItem<T>[];
  /** JSX 声明式子列（<Table.Column> / <Table.ColumnGroup>） */
  children?: React.ReactNode;
  /**
   * 数据源数组
   * @default []
   */
  dataSource?: T[];
  /** 行唯一 key 字段名或提取函数（缺省依次取 'key' / 'id' / 行索引） */
  rowKey?: keyof T | ((record: T, index: number) => React.Key);
  /**
   * 表格密度尺寸（缺省继承 ConfigProvider）
   * @default 'md'
   */
  size?: TableSize;
  /**
   * 是否展示外边框与列边框
   * @default false
   */
  bordered?: boolean;
  /**
   * 是否启用隔行斑马纹背景
   * @default false
   */
  striped?: boolean;
  /**
   * 是否固定表头（sticky 吸顶）
   * @default false
   */
  sticky?: boolean;
  /**
   * 是否展示表头
   * @default true
   */
  showHeader?: boolean;
  /**
   * 是否展示加载遮罩（支持 boolean 或 SpinProps 对象配置）
   * @default false
   */
  loading?: TableLoadingConfig;
  /** 表格级默认排序方向序列（可被单列 sortDirections 覆写） */
  sortDirections?: ('ascend' | 'descend')[];
  /** 空数据时的占位文案或节点 */
  emptyText?: React.ReactNode;
  /** 局部文案覆写 */
  locale?: TableLocale;
  /** 行选择配置（支持 checkbox 多选、radio 单选、selections 快捷菜单与树形 checkStrictly） */
  rowSelection?: TableRowSelection<T>;
  /** 展开行与树形数据配置 */
  expandable?: TableExpandable<T>;
  /**
   * 树形数据子节点字段名
   * @default 'children'
   */
  childrenColumnName?: string;
  /** 分页配置，传 false 关闭分页 */
  pagination?: false | TablePaginationConfig;
  /** 分页、筛选、排序变化时统一回调 */
  onChange?: (
    pagination: TablePaginationConfig,
    filters: Record<string, TableFilterValue[] | null>,
    sorter: TableSorterResult<T> | TableSorterResult<T>[],
    extra: TableChangeExtra<T>,
  ) => void;
  /** 自定义行属性（支持绑定点击事件、自定义类名与样式） */
  onRow?: (
    record: T,
    index: number,
  ) => React.HTMLAttributes<HTMLTableRowElement>;
  /** 自定义表头行属性 */
  onHeaderRow?: (
    columns: readonly TableColumn<T>[],
    index: number,
  ) => React.HTMLAttributes<HTMLTableRowElement>;
  /** 自定义行类名 */
  rowClassName?: string | ((record: T, index: number) => string);
  /** 表格顶部标题栏渲染 */
  title?: (currentPageData: readonly T[]) => React.ReactNode;
  /** 表格底部脚注栏渲染 */
  footer?: (currentPageData: readonly T[]) => React.ReactNode;
  /** 表格总结栏（渲染在 <tfoot> 中，可配合 Table.Summary 使用） */
  summary?: (currentPageData: readonly T[]) => React.ReactNode;
  /** 表格布局算法（fixed 适用于固定列宽与省略） */
  tableLayout?: 'auto' | 'fixed';
  /** 滚动区域宽高配置 */
  scroll?: TableScroll;
  /**
   * 是否开启轻量纵向虚拟滚动（需配合数值型 scroll.y 使用，适合 500+ 行大数据）
   * @default false
   */
  virtual?: boolean;
  /** 虚拟滚动单行估算高度（像素，缺省按表格 size 自动推算） */
  rowHeight?: number;
  /** 表格语义标题（渲染为 <caption>） */
  caption?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** Table.Summary 属性 */
export interface TableSummaryProps {
  /** 是否将总结栏固定在表格顶部或底部 */
  fixed?: boolean | 'top' | 'bottom';
  children?: React.ReactNode;
}

/** Table.Summary.Row 属性 */
export type TableSummaryRowProps = React.HTMLAttributes<HTMLTableRowElement>;

/** Table.Summary.Cell 属性 */
export interface TableSummaryCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** 单元格列索引 */
  index: number;
  colSpan?: number;
  rowSpan?: number;
  align?: TableAlign;
}
