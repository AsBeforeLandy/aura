---
title: Table
subtitle: 表格
group: 数据展示
category: Components
description: 轻量零 AntD 数据表格组件，支持列排序、行选择、前端自动分页、斑马纹、吸顶表头与加载空态。
order: 10
demo:
  cols: 1
toc: content
---

# Table 表格

展示结构化行列数据，内置排序、复选框行选择、分页切片、加载遮罩与空状态展示，零第三方表格依赖。

```tsx | pure
import { Table } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示结构化的列表数据并支持排序、勾选批量操作与分页浏览时
- 希望在无 AntD 依赖的轻量中后台页面中快速构建标准数据表格时
- 需要满足语义化表格标签与无障碍读屏规范的业务列表场景

## 代码演示

<code src="./demo/basic.tsx" description="展示基础数据表格、列对齐、自定义渲染、斑马纹与边框配置。">基础用法</code>
<code src="./demo/selection-sort.tsx" description="组合行勾选（含禁用行）、列排序与前端自动分页。">行选择、排序与分页</code>

## API

### TableProps\<T\>

| 属性         | 说明                                      | 类型                                                                | 默认值  |
| ------------ | ----------------------------------------- | ------------------------------------------------------------------- | ------- |
| columns      | 列配置数组                                | `TableColumn<T>[]`                                                  | -       |
| dataSource   | 数据源数组                                | `T[]`                                                               | `[]`    |
| rowKey       | 行唯一 key 字段名或提取函数               | `keyof T \| ((record: T, index: number) => React.Key)`              | `'key'` |
| size         | 表格密度尺寸（缺省继承 `ConfigProvider`） | `'sm' \| 'md' \| 'lg'`                                              | `'md'`  |
| bordered     | 是否展示列边框                            | `boolean`                                                           | `false` |
| striped      | 是否展示隔行斑马纹                        | `boolean`                                                           | `false` |
| sticky       | 是否固定表头吸顶                          | `boolean`                                                           | `false` |
| loading      | 是否展示加载中遮罩                        | `boolean`                                                           | `false` |
| emptyText    | 空数据占位文案或节点                      | `ReactNode`                                                         | -       |
| rowSelection | 行选择配置                                | `TableRowSelection<T>`                                              | -       |
| pagination   | 分页配置，传 `false` 关闭分页             | `false \| TablePaginationConfig`                                    | -       |
| onRow        | 自定义行属性回调                          | `(record: T, index: number) => HTMLAttributes<HTMLTableRowElement>` | -       |
| scroll       | 横向/纵向滚动区域配置                     | `{ x?: number \| string; y?: number \| string }`                    | -       |
| caption      | 表格语义标题（渲染为 `<caption>`）        | `ReactNode`                                                         | -       |
| className    | 自定义类名                                | `string`                                                            | -       |
| style        | 自定义样式                                | `CSSProperties`                                                     | -       |

### TableColumn\<T\>

| 属性      | 说明                                 | 类型                                                      | 默认值   |
| --------- | ------------------------------------ | --------------------------------------------------------- | -------- |
| key       | 列唯一标识                           | `string`                                                  | -        |
| title     | 列标题                               | `ReactNode`                                               | -        |
| dataIndex | 记录字段名                           | `keyof T \| string`                                       | -        |
| width     | 列宽                                 | `number \| string`                                        | -        |
| align     | 对齐方式                             | `'left' \| 'center' \| 'right'`                           | `'left'` |
| render    | 自定义渲染函数                       | `(value: unknown, record: T, index: number) => ReactNode` | -        |
| sorter    | 启用内置排序或传入自定义比较函数     | `boolean \| ((a: T, b: T) => number)`                     | -        |
| ellipsis  | 超长单行省略（自动附加原生 `title`） | `boolean`                                                 | `false`  |

### TableRowSelection\<T\>

| 属性                   | 说明                 | 类型                                     | 默认值 |
| ---------------------- | -------------------- | ---------------------------------------- | ------ |
| selectedRowKeys        | 受控选中行 key 列表  | `React.Key[]`                            | -      |
| defaultSelectedRowKeys | 非受控默认选中行 key | `React.Key[]`                            | `[]`   |
| onChange               | 选中变化回调         | `(keys: React.Key[], rows: T[]) => void` | -      |
| getCheckboxProps       | 按行设置复选框禁用态 | `(record: T) => { disabled?: boolean }`  | -      |
