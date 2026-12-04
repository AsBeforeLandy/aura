---
title: Grid
subtitle: 栅格
group: 布局
category: Components
description: 基于 24 栏体系的纯 CSS 响应式栅格布局系统，提供 Row 与 Col 容器组件，SSR 完全安全。
order: 4
demo:
  cols: 1
toc: content
---

# Grid 栅格

基于 24 栏体系的响应式网格布局系统，通过 `Row` 与 `Col` 的组合快速构建对称、偏移、排序与多断点自适应页面骨架。

```tsx | pure
import { Row, Col } from '@aura-react-comp/design';
```

## 何时使用

- 需要将页面区域按 24 等分比例进行规则排布或左右分栏时
- 需要根据屏幕宽度（`xs` / `sm` / `md` / `lg` / `xl` / `xxl`）自动调整每行列数时
- 需要在列之间统一维护水平与垂直间距（`gutter`）而不手写外边距时

## 代码演示

<code src="./demo/basic.tsx" description="展示 24 栏等分、行列间距、列偏移与 Flex 自适应布局。">基础栅格与间距</code>
<code src="./demo/responsive.tsx" description="通过 xs/sm/md/lg/xl/xxl 断点属性实现纯 CSS 媒体查询响应式布局。">响应式栅格</code>

## API

### RowProps

| 属性    | 说明                                                  | 类型                                                                                  | 默认值 |
| ------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------- | ------ |
| gutter  | 栅格间隔，支持像素值、`[水平, 垂直]` 或响应式断点对象 | `number \| [number, number] \| Partial<Record<GridBreakpoint, number>>`               | `0`    |
| align   | 垂直对齐方式                                          | `'top' \| 'middle' \| 'bottom' \| 'stretch'`                                          | -      |
| justify | 水平排列方式                                          | `'start' \| 'end' \| 'center' \| 'space-around' \| 'space-between' \| 'space-evenly'` | -      |
| wrap    | 是否自动换行                                          | `boolean`                                                                             | `true` |

继承 `HTMLAttributes<HTMLDivElement>`。

### ColProps

| 属性   | 说明                                        | 类型                      | 默认值 |
| ------ | ------------------------------------------- | ------------------------- | ------ |
| span   | 栅格占位格数（0~24，为 0 时隐藏）           | `number`                  | -      |
| offset | 栅格左侧的间隔格数（0~24）                  | `number`                  | -      |
| order  | 栅格顺序（Flex `order`）                    | `number`                  | -      |
| push   | 栅格向右移动格数（0~24）                    | `number`                  | -      |
| pull   | 栅格向左移动格数（0~24）                    | `number`                  | -      |
| flex   | Flex 布局属性，支持数字、定宽或 CSS flex 值 | `number \| string`        | -      |
| xs     | `<576px` 响应式栅格                         | `number \| ColSizeConfig` | -      |
| sm     | `≥576px` 响应式栅格                         | `number \| ColSizeConfig` | -      |
| md     | `≥768px` 响应式栅格                         | `number \| ColSizeConfig` | -      |
| lg     | `≥992px` 响应式栅格                         | `number \| ColSizeConfig` | -      |
| xl     | `≥1200px` 响应式栅格                        | `number \| ColSizeConfig` | -      |
| xxl    | `≥1600px` 响应式栅格                        | `number \| ColSizeConfig` | -      |

继承 `HTMLAttributes<HTMLDivElement>`。

### ColSizeConfig

| 属性   | 说明             | 类型               | 默认值 |
| ------ | ---------------- | ------------------ | ------ |
| span   | 栅格占位格数     | `number`           | -      |
| offset | 栅格左侧间隔格数 | `number`           | -      |
| order  | 栅格顺序         | `number`           | -      |
| push   | 栅格向右移动格数 | `number`           | -      |
| pull   | 栅格向左移动格数 | `number`           | -      |
| flex   | Flex 布局属性    | `number \| string` | -      |
