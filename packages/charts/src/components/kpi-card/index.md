---
title: KpiCard
subtitle: 核心指标卡
group: 图表 · 指标
category: Charts
description: 面向数据大屏与监控总览的指标卡片，内置纯 SVG 迷你趋势图与目标进度条。
order: 4
demo:
  cols: 1
toc: content
---

# KpiCard 核心指标卡

`KpiCard` 将大屏首排最常用的元素打包成标准单元：标题、千分位数值、前后缀与单位、同比/环比趋势、零依赖纯 SVG 迷你趋势图与可选完成度进度条。

## 何时使用

- 数据大屏、监控看板顶部的核心 KPI 指标行
- 需要点击切换主视图维度的可交互指标卡
- 展示单指标当前值 + 近期走势 + 目标达成率

## 代码演示

<code src="./demo/basic.tsx" description="展示前缀/后缀/单位、自动趋势推导、进度条与点击选中联动。">基础用法与选中态</code>

<code src="./demo/sparkline-variants.tsx" description="支持 area / line / bar 三种内置迷你趋势图以及骨架加载态。">迷你图形态与加载态</code>

## API

### KpiCardProps

| 属性          | 说明                                      | 类型                                              | 默认值      |
| ------------- | ----------------------------------------- | ------------------------------------------------- | ----------- |
| title         | 指标标题                                  | `ReactNode`                                       | —           |
| value         | 核心指标值（数字自动千分位格式化）        | `number \| string`                                | —           |
| prefix        | 数值前缀（如 `¥`）                        | `ReactNode`                                       | —           |
| suffix        | 数值后缀（如 `%`）                        | `ReactNode`                                       | —           |
| unit          | 指标单位                                  | `string`                                          | —           |
| delta         | 同比 / 环比变化值                         | `string \| number`                                | —           |
| deltaLabel    | 变化说明标签                              | `string`                                          | —           |
| trend         | 趋势方向（缺省按 `delta` 正负自动推导）   | `'up' \| 'down' \| 'flat'`                        | 自动推导    |
| sparkline     | 内置纯 SVG 迷你趋势图数据序列             | `number[]`                                        | —           |
| sparklineType | 迷你趋势图形态                            | `'line' \| 'area' \| 'bar'`                       | `'area'`    |
| progress      | 目标完成进度（0~100）                     | `number`                                          | —           |
| status        | 语义状态色                                | `'default' \| 'success' \| 'warning' \| 'danger'` | `'default'` |
| loading       | 骨架屏加载状态                            | `boolean`                                         | `false`     |
| active        | 选中高亮状态                              | `boolean`                                         | `false`     |
| onClick       | 点击回调（传入后自动支持键盘 Enter/空格） | `() => void`                                      | —           |
| extra         | 右上角自定义扩展区                        | `ReactNode`                                       | —           |
| className     | 自定义类名                                | `string`                                          | —           |
| style         | 自定义行内样式                            | `CSSProperties`                                   | —           |
