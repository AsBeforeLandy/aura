---
title: Table
subtitle: 表格
group: 数据展示
category: Components
description: 轻量高性能的数据表格组件，支持列筛选与搜索、树形筛选、单/多列排序、复选/单选与快捷选择菜单、展开行与树形联动勾选、左右固定列、表头分组、单元格合并、总结栏、JSX 列写法与虚拟滚动。
order: 10
demo:
  cols: 1
toc: content
---

# Table 表格

展示结构化行列数据，内置筛选与搜索、树形筛选、单/多列排序、行选择与快捷下拉、展开行与树形结构、左右固定列、多级表头分组、单元格合并、总结栏、JSX 声明式列、响应式断点列与轻量虚拟滚动。

```tsx | pure
import { Table } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示结构化的列表数据，并组合排序、筛选、行选择、分页或远程异步加载时
- 需要展示树形层级、父子联动勾选、可展开子表、多级分组表头、左右固定列或总结栏时
- 需要在单表承载数百至数千行记录并保持流畅滚动（`virtual` 虚拟滚动）时

## 代码演示

<code src="./demo/basic.tsx" description="展示基础数据表格、列对齐、自定义渲染、斑马纹与边框配置。">基础用法</code>
<code src="./demo/dynamic-settings.tsx" description="动态切换密度、边框、斑马纹、表头、对象形态 loading、空态与分页位置。">动态属性控制台</code>
<code src="./demo/selection-sort.tsx" description="组合行勾选（含禁用行与表头 selections 快捷选择下拉）、列排序与前端自动分页。">行选择、快捷下拉与分页</code>
<code src="./demo/filter-sorter.tsx" description="支持树形筛选（filterMode='tree'）、筛选搜索（filterSearch）、嵌套数组 dataIndex、多列优先级排序与 onChange 统一回调。">树形筛选、搜索与多列排序</code>
<code src="./demo/custom-filter-panel.tsx" description="通过 filterDropdown 与 filterIcon 自定义关键词搜索筛选浮层。">自定义筛选浮层</code>
<code src="./demo/reset-filter.tsx" description="通过受控 filteredValue 与 sortOrder 由外部一键触发或重置筛选与排序。">可控筛选与排序</code>
<code src="./demo/expandable-tree.tsx" description="支持 children 树形数据、父子联动勾选（checkStrictly）、额外展开行与 Radio 单选模式。">树形联动勾选与展开行</code>
<code src="./demo/nested-table.tsx" description="在展开行内嵌套完整子表格，并通过 Table.EXPAND_COLUMN 自由调整展开列顺序。">嵌套子表格与列序占位</code>
<code src="./demo/fixed-grouping.tsx" description="支持 column.children 多级表头分组、固定表头与左右固定列双向滚动。">表头分组与固定列</code>
<code src="./demo/summary-merge.tsx" description="支持 title / footer、onCell 单元格合并与 Table.Summary 总结栏。">标题栏、合并单元格与总结栏</code>
<code src="./demo/ajax.tsx" description="模拟远程异步分页、筛选与排序，并结合对象形态 loading 展示加载提示。">远程加载数据</code>
<code src="./demo/editable-row.tsx" description="行内进入编辑态切换输入控件，支持实时保存与取消回滚。">可编辑行</code>
<code src="./demo/jsx-style.tsx" description="使用 JSX 风格的 Table.Column 与 Table.ColumnGroup 声明式编排列结构。">JSX 风格 API</code>
<code src="./demo/virtual-list.tsx" description="开启 virtual 与数值型 scroll.y，仅渲染可视窗口行，流畅展示 1,000 条记录。">虚拟列表（千行数据）</code>

## API

### TableProps\<T\>

| 属性               | 说明                                                                                       | 类型                                                                                         | 默认值                  |
| ------------------ | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ----------------------- |
| columns            | 列配置数组（支持 `children` 分组与 `Table.SELECTION_COLUMN` / `Table.EXPAND_COLUMN` 占位） | `TableColumnItem<T>[]`                                                                       | -                       |
| children           | JSX 声明式子列（`<Table.Column>` / `<Table.ColumnGroup>`），未传 `columns` 时自动解析      | `ReactNode`                                                                                  | -                       |
| dataSource         | 数据源数组                                                                                 | `T[]`                                                                                        | `[]`                    |
| rowKey             | 行唯一 key 字段名或提取函数                                                                | `keyof T \| ((record: T, index: number) => React.Key)`                                       | `'key'`                 |
| size               | 表格密度尺寸（缺省继承 `ConfigProvider`）                                                  | `'sm' \| 'md' \| 'lg'`                                                                       | `'md'`                  |
| bordered           | 是否展示外边框与列边框                                                                     | `boolean`                                                                                    | `false`                 |
| striped            | 是否展示隔行斑马纹                                                                         | `boolean`                                                                                    | `false`                 |
| sticky             | 是否固定表头吸顶                                                                           | `boolean`                                                                                    | `false`                 |
| showHeader         | 是否展示表头                                                                               | `boolean`                                                                                    | `true`                  |
| loading            | 是否展示加载遮罩（支持 `boolean` 或 `SpinProps` 对象配置）                                 | `boolean \| SpinProps`                                                                       | `false`                 |
| sortDirections     | 表格级默认排序方向序列（可被单列 `sortDirections` 覆写）                                   | `('ascend' \| 'descend')[]`                                                                  | `['ascend', 'descend']` |
| emptyText          | 空数据占位文案或节点                                                                       | `ReactNode`                                                                                  | -                       |
| locale             | 局部文案覆写（合并全局 `LocaleProvider`）                                                  | `TableLocale`                                                                                | -                       |
| rowSelection       | 行选择配置（支持多选、单选、`selections` 快捷下拉与树形 `checkStrictly`）                  | `TableRowSelection<T>`                                                                       | -                       |
| expandable         | 展开行与树形数据展开配置                                                                   | `TableExpandable<T>`                                                                         | -                       |
| childrenColumnName | 树形数据子节点字段名                                                                       | `string`                                                                                     | `'children'`            |
| pagination         | 分页配置（支持 `position` 顶底多位置），传 `false` 关闭分页                                | `false \| TablePaginationConfig`                                                             | -                       |
| onChange           | 分页、筛选、排序变化时统一回调                                                             | `(pagination, filters, sorter, extra: { currentDataSource, action }) => void`                | -                       |
| onRow              | 自定义行属性回调                                                                           | `(record: T, index: number) => HTMLAttributes<HTMLTableRowElement>`                          | -                       |
| onHeaderRow        | 自定义表头行属性回调                                                                       | `(columns: readonly TableColumn<T>[], index: number) => HTMLAttributes<HTMLTableRowElement>` | -                       |
| rowClassName       | 自定义表格行类名                                                                           | `string \| ((record: T, index: number) => string)`                                           | -                       |
| title              | 表格顶部标题栏渲染函数                                                                     | `(currentPageData: readonly T[]) => ReactNode`                                               | -                       |
| footer             | 表格底部脚注栏渲染函数                                                                     | `(currentPageData: readonly T[]) => ReactNode`                                               | -                       |
| summary            | 总结栏渲染函数（配合 `Table.Summary` / `Row` / `Cell` 使用）                               | `(currentPageData: readonly T[]) => ReactNode`                                               | -                       |
| tableLayout        | 表格布局算法                                                                               | `'auto' \| 'fixed'`                                                                          | -                       |
| scroll             | 横向/纵向滚动区域配置                                                                      | `{ x?: number \| string \| true; y?: number \| string }`                                     | -                       |
| virtual            | 是否启用轻量纵向虚拟滚动（需配合数值型 `scroll.y` 使用）                                   | `boolean`                                                                                    | `false`                 |
| rowHeight          | 虚拟滚动单行估算高度（px，缺省按 `size` 自动推算）                                         | `number`                                                                                     | -                       |
| caption            | 表格语义标题（渲染为 `<caption>`）                                                         | `ReactNode`                                                                                  | -                       |
| className          | 自定义类名                                                                                 | `string`                                                                                     | -                       |
| style              | 自定义样式                                                                                 | `CSSProperties`                                                                              | -                       |

### TableColumn\<T\>

| 属性                              | 说明                                                           | 类型                                                                   | 默认值                  |
| --------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------- |
| key                               | 列唯一标识（缺省回退 `dataIndex`）                             | `string`                                                               | -                       |
| title                             | 列标题                                                         | `ReactNode`                                                            | -                       |
| dataIndex                         | 记录字段名或嵌套路径数组（如 `['profile', 'name']`）           | `keyof T \| string \| readonly (string \| number)[]`                   | -                       |
| width                             | 列宽                                                           | `number \| string`                                                     | -                       |
| align                             | 对齐方式                                                       | `'left' \| 'center' \| 'right'`                                        | `'left'`                |
| fixed                             | 固定列方位（`true` 等价于 `'left'`）                           | `'left' \| 'right' \| boolean`                                         | -                       |
| responsive                        | 响应式断点列表（仅在当前视口命中任一断点时展示该列）           | `('xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl')[]`                    | -                       |
| render                            | 自定义渲染函数                                                 | `(value: unknown, record: T, index: number) => ReactNode`              | -                       |
| sorter                            | 内置排序、自定义比较函数或多列排序配置 `{ compare, multiple }` | `boolean \| ((a: T, b: T) => number) \| TableSorterObject<T>`          | -                       |
| sortDirections                    | 允许切换的排序方向序列                                         | `('ascend' \| 'descend')[]`                                            | `['ascend', 'descend']` |
| defaultSortOrder                  | 默认排序方向（非受控）                                         | `'ascend' \| 'descend' \| null`                                        | -                       |
| sortOrder                         | 当前排序方向（受控）                                           | `'ascend' \| 'descend' \| null`                                        | -                       |
| showSorterTooltip                 | 排序表头按钮是否附加原生提示 `title`                           | `boolean`                                                              | `true`                  |
| filters                           | 筛选项列表（支持 `children` 嵌套树形）                         | `TableColumnFilterItem[]`                                              | -                       |
| filterMode                        | 筛选菜单形态：普通列表或树形多级                               | `'menu' \| 'tree'`                                                     | `'menu'`                |
| filterSearch                      | 是否开启筛选浮层内实时搜索，或传入自定义匹配函数               | `boolean \| ((input: string, item: TableColumnFilterItem) => boolean)` | `false`                 |
| filterResetToDefaultFilteredValue | 点击重置时是否恢复为 `defaultFilteredValue`                    | `boolean`                                                              | `false`                 |
| onFilter                          | 本地筛选匹配函数                                               | `(value: TableFilterValue, record: T) => boolean`                      | -                       |
| filteredValue                     | 受控筛选值                                                     | `TableFilterValue[] \| null`                                           | -                       |
| defaultFilteredValue              | 默认筛选值（非受控）                                           | `TableFilterValue[] \| null`                                           | -                       |
| filterMultiple                    | 是否允许多选筛选                                               | `boolean`                                                              | `true`                  |
| filterDropdown                    | 自定义筛选弹出浮层                                             | `ReactNode \| ((props: TableFilterDropdownProps) => ReactNode)`        | -                       |
| filterIcon                        | 自定义筛选图标                                                 | `ReactNode \| ((filtered: boolean) => ReactNode)`                      | -                       |
| onFilterDropdownOpenChange        | 筛选弹出层展开状态变化回调                                     | `(open: boolean) => void`                                              | -                       |
| children                          | 子列配置（用于多级分组表头）                                   | `TableColumn<T>[]`                                                     | -                       |
| ellipsis                          | 超长单行省略（支持对象 `{ showTitle?: boolean }` 控制提示）    | `boolean \| { showTitle?: boolean }`                                   | `false`                 |
| onCell                            | 自定义单元格属性（支持 `colSpan` / `rowSpan` 合并）            | `(record: T, index: number) => TableCellAttributes`                    | -                       |
| onHeaderCell                      | 自定义表头单元格属性                                           | `(column: TableColumn<T>) => TableCellAttributes`                      | -                       |
| className                         | 列自定义类名                                                   | `string`                                                               | -                       |

### TableRowSelection\<T\>

| 属性                    | 说明                                                                          | 类型                                                              | 默认值       |
| ----------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------ |
| type                    | 选择框类型                                                                    | `'checkbox' \| 'radio'`                                           | `'checkbox'` |
| selectedRowKeys         | 受控选中行 key 列表                                                           | `React.Key[]`                                                     | -            |
| defaultSelectedRowKeys  | 非受控默认选中行 key                                                          | `React.Key[]`                                                     | `[]`         |
| onChange                | 选中变化回调                                                                  | `(keys: React.Key[], rows: T[]) => void`                          | -            |
| onSelect                | 手动选择 / 取消选择某行回调                                                   | `(record: T, selected: boolean, selectedRows: T[]) => void`       | -            |
| onSelectAll             | 手动全选 / 取消全选回调                                                       | `(selected: boolean, selectedRows: T[], changeRows: T[]) => void` | -            |
| getCheckboxProps        | 按行设置选择框禁用态                                                          | `(record: T) => { disabled?: boolean }`                           | -            |
| columnWidth             | 选择列宽度                                                                    | `number \| string`                                                | -            |
| columnTitle             | 自定义选择列表头内容                                                          | `ReactNode`                                                       | -            |
| hideSelectAll           | 是否隐藏全选复选框                                                            | `boolean`                                                         | `false`      |
| fixed                   | 是否将选择列固定在左侧                                                        | `boolean \| 'left'`                                               | -            |
| preserveSelectedRowKeys | 翻页或数据变化时保留不在当前数据中的已选键                                    | `boolean`                                                         | `false`      |
| selections              | 表头快捷选择下拉菜单（`true` 启用默认三项，或组合内置常量与自定义项）         | `boolean \| (TableBuiltInSelection \| TableSelectionItem)[]`      | -            |
| checkStrictly           | 树形数据模式下父子节点选中状态是否独立；设 `false` 开启父子级联勾选与半选状态 | `boolean`                                                         | `true`       |

### TableExpandable\<T\>

| 属性                   | 说明                                                                    | 类型                                                                         | 默认值  |
| ---------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------- |
| expandedRowRender      | 额外展开行内容渲染函数                                                  | `(record: T, index: number, indent: number, expanded: boolean) => ReactNode` | -       |
| rowExpandable          | 判断某行是否允许展开                                                    | `(record: T) => boolean`                                                     | -       |
| expandedRowKeys        | 受控展开行 key 列表                                                     | `React.Key[]`                                                                | -       |
| defaultExpandedRowKeys | 非受控默认展开行 key 列表                                               | `React.Key[]`                                                                | `[]`    |
| defaultExpandAllRows   | 是否默认展开全部行                                                      | `boolean`                                                                    | `false` |
| onExpand               | 点击展开/收起按钮回调                                                   | `(expanded: boolean, record: T) => void`                                     | -       |
| onExpandedRowsChange   | 展开行列表变化回调                                                      | `(expandedKeys: readonly React.Key[]) => void`                               | -       |
| expandRowByClick       | 是否点击整行触发展开/收起                                               | `boolean`                                                                    | `false` |
| showExpandColumn       | 是否显示默认展开图标列（设 `false` 时可仅通过 `expandRowByClick` 触发） | `boolean`                                                                    | `true`  |
| indentSize             | 树形数据每层缩进宽度（px）                                              | `number`                                                                     | `16`    |
| columnWidth            | 展开列宽度                                                              | `number \| string`                                                           | -       |
| columnTitle            | 展开列表头内容                                                          | `ReactNode`                                                                  | -       |
| fixed                  | 是否将展开列固定在左侧                                                  | `boolean \| 'left'`                                                          | -       |
| expandIcon             | 自定义展开触发图标渲染                                                  | `({ expanded, expandable, record, onExpand }) => ReactNode`                  | -       |
| expandedRowClassName   | 展开行的附加类名                                                        | `(record: T, index: number, indent: number) => string`                       | -       |

### 静态常量与子组件

| 成员                     | 说明                                                   |
| ------------------------ | ------------------------------------------------------ |
| `Table.Column`           | JSX 声明式列组件（属性同 `TableColumn<T>`）            |
| `Table.ColumnGroup`      | JSX 声明式多级表头分组组件                             |
| `Table.Summary`          | 表格底部/顶部总结栏容器，内置 `.Row` 与 `.Cell` 子组件 |
| `Table.SELECTION_ALL`    | 快捷选择菜单内置项：全选所有可选项                     |
| `Table.SELECTION_INVERT` | 快捷选择菜单内置项：反选当页可选项                     |
| `Table.SELECTION_NONE`   | 快捷选择菜单内置项：清空所有可选项                     |
| `Table.SELECTION_COLUMN` | `columns` 数组内选择列位置占位标记                     |
| `Table.EXPAND_COLUMN`    | `columns` 数组内展开列位置占位标记                     |
