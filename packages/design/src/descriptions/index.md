---
title: Descriptions
subtitle: 描述列表
group: 数据展示
category: Components
description: 成组展示多个只读字段的语义化详情列表，支持数据驱动与声明式双模式、边框表格、响应式列数与三档尺寸。
order: 11
demo:
  cols: 1
toc: content
---

# Descriptions 描述列表

成组展示多个只读键值对字段，常用于详情页、工单摘要与配置面板。底层使用纯语义 `<table>` 渲染，完整适配亮暗主题与三套色板。

```tsx | pure
import { Descriptions } from '@aura-react-comp/design';
```

## 何时使用

- 详情页需要结构化展示对象的基础属性（如用户信息、订单概览、资源配置）时
- 需要按列数（或响应式断点）对齐展示只读字段并支持跨列占满整行时
- 需要在无边框轻量排版与带边框表格视图之间灵活切换时

## 代码演示

<code src="./demo/basic.tsx" description="展示数据驱动 items 用法、标题与操作区，以及响应式列数配置。">基础用法</code>
<code src="./demo/bordered.tsx" description="展示带边框模式、跨列 span='filled'、垂直布局与三档尺寸。">带边框与声明式用法</code>

## API

### DescriptionsProps

| 属性         | 说明                                         | 类型                                                                               | 默认值         |
| ------------ | -------------------------------------------- | ---------------------------------------------------------------------------------- | -------------- |
| items        | 数据驱动条目配置（优先级高于子节点）         | `DescriptionsItemType[]`                                                           | -              |
| title        | 描述列表标题                                 | `ReactNode`                                                                        | -              |
| extra        | 右上角操作区内容                             | `ReactNode`                                                                        | -              |
| bordered     | 是否展示边框与标签底色                       | `boolean`                                                                          | `false`        |
| column       | 一行包含的列数，支持响应式断点对象           | `number \| Partial<Record<'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl', number>>` | `3`            |
| size         | 列表尺寸（缺省继承 `ConfigProvider`）        | `'sm' \| 'md' \| 'lg'`                                                             | `'md'`         |
| layout       | 描述布局方向                                 | `'horizontal' \| 'vertical'`                                                       | `'horizontal'` |
| colon        | 是否在标签后展示冒号（带边框模式默认不展示） | `boolean`                                                                          | `true`         |
| labelStyle   | 统一自定义标签样式                           | `CSSProperties`                                                                    | -              |
| contentStyle | 统一自定义内容样式                           | `CSSProperties`                                                                    | -              |

继承 `Omit<HTMLAttributes<HTMLDivElement>, 'title'>`。

### DescriptionsItemProps / DescriptionsItemType

| 属性         | 说明                                      | 类型                 | 默认值 |
| ------------ | ----------------------------------------- | -------------------- | ------ |
| key          | 条目唯一键（`items` 数据模式）            | `Key`                | -      |
| label        | 内容的描述标签                            | `ReactNode`          | -      |
| children     | 详情值内容                                | `ReactNode`          | -      |
| span         | 包含列数，`'filled'` 表示填满当前行剩余列 | `number \| 'filled'` | `1`    |
| className    | 自定义单元格类名                          | `string`             | -      |
| style        | 自定义单元格样式                          | `CSSProperties`      | -      |
| labelStyle   | 自定义标签样式                            | `CSSProperties`      | -      |
| contentStyle | 自定义内容样式                            | `CSSProperties`      | -      |
