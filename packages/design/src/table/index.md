---
title: Table
subtitle: 表格
group: 数据展示
category: Components
description: 完整对齐 Ant Design Table 核心能力的零 AntD 依赖数据表格，支持列筛选、单/多列排序、复选/单选行选择、展开行与树形数据、固定列、表头分组、单元格合并、总结栏与分页。
order: 10
demo:
  cols: 1
toc: content
---

# Table 表格

展示结构化行列数据，零第三方表格与 AntD 依赖，完整提供筛选、排序、行选择、展开行与树形结构、固定列、多级表头分组、单元格合并、总结栏与分页能力。

```tsx | pure
import { Table } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示结构化的列表数据并支持多列排序、列筛选、行勾选/单选与分页浏览时
- 需要展示树形层级、可展开详情行、多级分组表头、左右固定列或底部合计总结栏时
- 希望在无 AntD 依赖的 React 应用中获得与 Ant Design `Table` 一致的 API 与无障碍体验时

## 代码演示

<code src="./demo/basic.tsx" description="展示基础数据表格、列对齐、自定义渲染、斑马纹与边框配置。">基础用法</code>
<code src="./demo/selection-sort.tsx" description="组合行勾选（含禁用行）、列排序与前端自动分页。">行选择、排序与分页</code>
<code src="./demo/filter-sorter.tsx" description="支持多选/单选列筛选、嵌套数组 dataIndex、多列优先级排序与 onChange 统一回调。">筛选与多列排序</code>
<code src="./demo/expandable-tree.tsx" description="支持 children 树形数据递归展开、自定义展开行与 Radio 单选模式。">树形数据与展开行</code>
<code src="./demo/fixed-grouping.tsx" description="支持 column.children 多级表头分组与左右固定列横向滚动。">表头分组与固定列</code>
<code src="./demo/summary-merge.tsx" description="支持 title / footer、onCell 单元格合并与 Table.Summary 总结栏。">标题栏、合并单元格与总结栏</code>

## API

### TableProps\<T\>

| 属性               | 说明                                                         | 类型                                                                                         | 默认值       |
| ------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------ |
| columns            | 列配置数组（支持 `children` 多级分组表头）                   | `TableColumn<T>[]`                                                                           | -            |
| dataSource         | 数据源数组                                                   | `T[]`                                                                                        | `[]`         |
| rowKey             | 行唯一 key 字段名或提取函数                                  | `keyof T \| ((record: T, index: number) => React.Key)`                                       | `'key'`      |
| size               | 表格密度尺寸（缺省继承 `ConfigProvider`）                    | `'sm' \| 'md' \| 'lg'`                                                                       | `'md'`       |
| bordered           | 是否展示外边框与列边框                                       | `boolean`                                                                                    | `false`      |
| striped            | 是否展示隔行斑马纹                                           | `boolean`                                                                                    | `false`      |
| sticky             | 是否固定表头吸顶                                             | `boolean`                                                                                    | `false`      |
| showHeader         | 是否展示表头                                                 | `boolean`                                                                                    | `true`       |
| loading            | 是否展示加载中遮罩                                           | `boolean`                                                                                    | `false`      |
| emptyText          | 空数据占位文案或节点                                         | `ReactNode`                                                                                  | -            |
| locale             | 局部文案覆写（合并全局 `LocaleProvider`）                    | `TableLocale`                                                                                | -            |
| rowSelection       | 行选择配置（支持 `checkbox` 多选与 `radio` 单选）            | `TableRowSelection<T>`                                                                       | -            |
| expandable         | 展开行与树形数据展开配置                                     | `TableExpandable<T>`                                                                         | -            |
| childrenColumnName | 树形数据子节点字段名                                         | `string`                                                                                     | `'children'` |
| pagination         | 分页配置（支持 `position` 顶底多位置），传 `false` 关闭分页  | `false \| TablePaginationConfig`                                                             | -            |
| onChange           | 分页、筛选、排序变化时统一回调                               | `(pagination, filters, sorter, extra: { currentDataSource, action }) => void`                | -            |
| onRow              | 自定义行属性回调                                             | `(record: T, index: number) => HTMLAttributes<HTMLTableRowElement>`                          | -            |
| onHeaderRow        | 自定义表头行属性回调                                         | `(columns: readonly TableColumn<T>[], index: number) => HTMLAttributes<HTMLTableRowElement>` | -            |
| rowClassName       | 自定义表格行类名                                             | `string \| ((record: T, index: number) => string)`                                           | -            |
| title              | 表格顶部标题栏渲染函数                                       | `(currentPageData: readonly T[]) => ReactNode`                                               | -            |
| footer             | 表格底部脚注栏渲染函数                                       | `(currentPageData: readonly T[]) => ReactNode`                                               | -            |
| summary            | 总结栏渲染函数（配合 `Table.Summary` / `Row` / `Cell` 使用） | `(currentPageData: readonly T[]) => ReactNode`                                               | -            |
| tableLayout        | 表格布局算法                                                 | `'auto' \| 'fixed'`                                                                          | -            |
| scroll             | 横向/纵向滚动区域配置                                        | `{ x?: number \| string \| true; y?: number \| string }`                                     | -            |
| caption            | 表格语义标题（渲染为 `<caption>`）                           | `ReactNode`                                                                                  | -            |
| className          | 自定义类名                                                   | `string`                                                                                     | -            |
| style              | 自定义样式                                                   | `CSSProperties`                                                                              | -            |

### TableColumn\<T\>

| 属性                       | 说明                                                           | 类型                                                            | 默认值                  |
| -------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| key                        | 列唯一标识（缺省回退 `dataIndex`）                             | `string`                                                        | -                       |
| title                      | 列标题                                                         | `ReactNode`                                                     | -                       |
| dataIndex                  | 记录字段名或嵌套路径数组（如 `['profile', 'name']`）           | `keyof T \| string \| readonly (string \| number)[]`            | -                       |
| width                      | 列宽                                                           | `number \| string`                                              | -                       |
| align                      | 对齐方式                                                       | `'left' \| 'center' \| 'right'`                                 | `'left'`                |
| fixed                      | 固定列方位（`true` 等价于 `'left'`）                           | `'left' \| 'right' \| boolean`                                  | -                       |
| render                     | 自定义渲染函数                                                 | `(value: unknown, record: T, index: number) => ReactNode`       | -                       |
| sorter                     | 内置排序、自定义比较函数或多列排序配置 `{ compare, multiple }` | `boolean \| ((a: T, b: T) => number) \| TableSorterObject<T>`   | -                       |
| sortDirections             | 允许切换的排序方向序列                                         | `('ascend' \| 'descend')[]`                                     | `['ascend', 'descend']` |
| defaultSortOrder           | 默认排序方向（非受控）                                         | `'ascend' \| 'descend' \| null`                                 | -                       |
| sortOrder                  | 当前排序方向（受控）                                           | `'ascend' \| 'descend' \| null`                                 | -                       |
| filters                    | 筛选项列表                                                     | `{ text: ReactNode; value: string \| number \| boolean }[]`     | -                       |
| onFilter                   | 本地筛选匹配函数                                               | `(value: TableFilterValue, record: T) => boolean`               | -                       |
| filteredValue              | 受控筛选值                                                     | `TableFilterValue[] \| null`                                    | -                       |
| defaultFilteredValue       | 默认筛选值（非受控）                                           | `TableFilterValue[] \| null`                                    | -                       |
| filterMultiple             | 是否允许多选筛选                                               | `boolean`                                                       | `true`                  |
| filterDropdown             | 自定义筛选弹出浮层                                             | `ReactNode \| ((props: TableFilterDropdownProps) => ReactNode)` | -                       |
| filterIcon                 | 自定义筛选图标                                                 | `ReactNode \| ((filtered: boolean) => ReactNode)`               | -                       |
| onFilterDropdownOpenChange | 筛选弹出层展开状态变化回调                                     | `(open: boolean) => void`                                       | -                       |
| children                   | 子列配置（用于多级分组表头）                                   | `TableColumn<T>[]`                                              | -                       |
| ellipsis                   | 超长单行省略（自动附加原生 `title`）                           | `boolean`                                                       | `false`                 |
| onCell                     | 自定义单元格属性（支持 `colSpan` / `rowSpan` 合并）            | `(record: T, index: number) => TableCellAttributes`             | -                       |
| onHeaderCell               | 自定义表头单元格属性                                           | `(column: TableColumn<T>) => TableCellAttributes`               | -                       |
| className                  | 列自定义类名                                                   | `string`                                                        | -                       |

### TableRowSelection\<T\>

| 属性                    | 说明                                       | 类型                                                              | 默认值       |
| ----------------------- | ------------------------------------------ | ----------------------------------------------------------------- | ------------ |
| type                    | 选择框类型                                 | `'checkbox' \| 'radio'`                                           | `'checkbox'` |
| selectedRowKeys         | 受控选中行 key 列表                        | `React.Key[]`                                                     | -            |
| defaultSelectedRowKeys  | 非受控默认选中行 key                       | `React.Key[]`                                                     | `[]`         |
| onChange                | 选中变化回调                               | `(keys: React.Key[], rows: T[]) => void`                          | -            |
| onSelect                | 手动选择 / 取消选择某行回调                | `(record: T, selected: boolean, selectedRows: T[]) => void`       | -            |
| onSelectAll             | 手动全选 / 取消全选回调                    | `(selected: boolean, selectedRows: T[], changeRows: T[]) => void` | -            |
| getCheckboxProps        | 按行设置选择框禁用态                       | `(record: T) => { disabled?: boolean }`                           | -            |
| columnWidth             | 选择列宽度                                 | `number \| string`                                                | -            |
| columnTitle             | 自定义选择列表头内容                       | `ReactNode`                                                       | -            |
| hideSelectAll           | 是否隐藏全选复选框                         | `boolean`                                                         | `false`      |
| fixed                   | 是否将选择列固定在左侧                     | `boolean \| 'left'`                                               | -            |
| preserveSelectedRowKeys | 翻页或数据变化时保留不在当前数据中的已选键 | `boolean`                                                         | `false`      |

### TableExpandable\<T\>

| 属性                   | 说明                       | 类型                                                                         | 默认值  |
| ---------------------- | -------------------------- | ---------------------------------------------------------------------------- | ------- |
| expandedRowRender      | 额外展开行内容渲染函数     | `(record: T, index: number, indent: number, expanded: boolean) => ReactNode` | -       |
| rowExpandable          | 判断某行是否允许展开       | `(record: T) => boolean`                                                     | -       |
| expandedRowKeys        | 受控展开行 key 列表        | `React.Key[]`                                                                | -       |
| defaultExpandedRowKeys | 非受控默认展开行 key 列表  | `React.Key[]`                                                                | `[]`    |
| defaultExpandAllRows   | 是否默认展开全部行         | `boolean`                                                                    | `false` |
| onExpand               | 点击展开/收起按钮回调      | `(expanded: boolean, record: T) => void`                                     | -       |
| onExpandedRowsChange   | 展开行列表变化回调         | `(expandedKeys: readonly React.Key[]) => void`                               | -       |
| expandRowByClick       | 是否点击整行触发展开/收起  | `boolean`                                                                    | `false` |
| indentSize             | 树形数据每层缩进宽度（px） | `number`                                                                     | `16`    |
| columnWidth            | 展开列宽度                 | `number \| string`                                                           | -       |
| columnTitle            | 展开列表头内容             | `ReactNode`                                                                  | -       |
| fixed                  | 是否将展开列固定在左侧     | `boolean \| 'left'`                                                          | -       |
| expandIcon             | 自定义展开触发图标渲染     | `({ expanded, expandable, record, onExpand }) => ReactNode`                  | -       |
| expandedRowClassName   | 展开行的附加类名           | `(record: T, index: number, indent: number) => string`                       | -       |
