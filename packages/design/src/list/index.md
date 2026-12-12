---
title: List
subtitle: 列表
group: 数据展示
category: Components
description: 通用结构化数据列表容器，支持元信息排版、水平/竖直布局、边框与尺寸变体、内置分页、栅格卡片网格与虚拟滚动。
order: 16
demo:
  cols: 1
toc: content
---

# List 列表

最基础的列表展示容器，支持文字、头像、描述、操作区与扩展封面图等多种组合，并内置分页、加载态、栅格排布与虚拟长列表渲染。

```tsx | pure
import { List } from '@aura-react-comp/design';
```

## 何时使用

- 需要将同构数据集合按行展示，并附带头像、标题、描述及操作入口时
- 需要图文并茂的竖排信息流（配合 `itemLayout="vertical"`、`extra` 与内置 `pagination`）时
- 需要在卡片栅格网格（`grid`）或数千条长数据虚拟滚动（`virtual`）之间灵活切换时

## 代码演示

<code src="./demo/basic.tsx" description="展示带边框、头部底部、List.Item.Meta 头像描述与右侧操作区的基础列表。">基础列表与元信息</code>
<code src="./demo/pagination-vertical.tsx" description="展示竖排布局、右侧封面图 extra 与内置分页联动。">竖排布局与分页</code>
<code src="./demo/grid-virtual.tsx" description="展示栅格卡片模式（grid）与定高虚拟滚动长列表（virtual）。">栅格与虚拟滚动</code>

## API

### ListProps&lt;T&gt;

| 属性       | 说明                                       | 类型                                           | 默认值         |
| ---------- | ------------------------------------------ | ---------------------------------------------- | -------------- |
| dataSource | 列表数据源                                 | `T[]`                                          | -              |
| renderItem | 数据项渲染函数                             | `(item: T, index: number) => ReactNode`        | -              |
| header     | 列表头部内容                               | `ReactNode`                                    | -              |
| footer     | 列表底部内容                               | `ReactNode`                                    | -              |
| bordered   | 是否展示外边框                             | `boolean`                                      | `false`        |
| split      | 是否展示列表项之间的分割线                 | `boolean`                                      | `true`         |
| size       | 列表尺寸（缺省继承 `ConfigProvider`）      | `'sm' \| 'md' \| 'lg'`                         | `'md'`         |
| itemLayout | 列表项内部布局方式                         | `'horizontal' \| 'vertical'`                   | `'horizontal'` |
| loading    | 加载中状态，支持透传 `SpinProps`           | `boolean \| SpinProps`                         | `false`        |
| grid       | 栅格网格配置                               | `ListGridType`                                 | -              |
| pagination | 分页配置，设为 `false` 关闭                | `false \| ListPaginationConfig`                | `false`        |
| loadMore   | 底部加载更多区域节点                       | `ReactNode`                                    | -              |
| locale     | 局部文案覆写                               | `{ emptyText?: ReactNode }`                    | -              |
| virtual    | 虚拟滚动配置（仅非栅格模式生效）           | `ListVirtualConfig`                            | -              |
| rowKey     | 列表项唯一键字段名或提取函数               | `keyof T \| ((item: T, index: number) => Key)` | -              |
| children   | 声明式子节点（无 `dataSource` 时直接渲染） | `ReactNode`                                    | -              |
| className  | 自定义类名                                 | `string`                                       | -              |
| style      | 自定义样式                                 | `CSSProperties`                                | -              |

继承 `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`。

### ListItemProps

| 属性      | 说明                         | 类型            | 默认值 |
| --------- | ---------------------------- | --------------- | ------ |
| actions   | 列表操作组节点数组           | `ReactNode[]`   | -      |
| extra     | 额外展示区域（如右侧封面图） | `ReactNode`     | -      |
| children  | 列表项主体内容               | `ReactNode`     | -      |
| className | 自定义类名                   | `string`        | -      |
| style     | 自定义样式                   | `CSSProperties` | -      |

继承 `LiHTMLAttributes<HTMLLIElement>`。

### ListItemMetaProps

| 属性        | 说明       | 类型            | 默认值 |
| ----------- | ---------- | --------------- | ------ |
| avatar      | 头像或图标 | `ReactNode`     | -      |
| title       | 标题内容   | `ReactNode`     | -      |
| description | 描述内容   | `ReactNode`     | -      |
| className   | 自定义类名 | `string`        | -      |
| style       | 自定义样式 | `CSSProperties` | -      |

### ListGridType / ListPaginationConfig / ListVirtualConfig

| 配置类型               | 核心字段                                                                  | 说明                     |
| ---------------------- | ------------------------------------------------------------------------- | ------------------------ |
| `ListGridType`         | `gutter?: number \| [number, number]`, `column?: number`                  | 栅格列数与水平/垂直间距  |
| `ListPaginationConfig` | 继承 `Omit<PaginationProps, 'total'>` + `total?` + `position?` + `align?` | 集成 `Pagination` 分页器 |
| `ListVirtualConfig`    | `height: number`, `itemHeight: number`, `overscan?: number`               | 定高虚拟滚动视口配置     |
