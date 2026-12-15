---
title: DashboardGrid
subtitle: 大屏栅格与面板
group: 图表 · 指标
category: Charts
description: 面向数据大屏的响应式 12 列网格与面板容器，内置暗色主题切换与一键图表导出。
order: 5
demo:
  cols: 1
toc: content
---

# DashboardGrid 大屏栅格与面板

`DashboardGrid` 与 `DashboardPanel` 提供开箱即用的大屏排布骨架：桌面端按 `columns`（默认 12 列）铺排，在平板（`<= 1024px`）与移动端（`<= 640px`）自动降级为 2 列 / 1 列，防止宽屏看板溢出；面板内置标题区、加载骨架与一键导出 SVG / PNG 按钮。

## 代码演示

<code src="./demo/basic.tsx" description="12 列网格组合 KpiCard 与基础图表，面板传入 exportFilename 即开启一键导出。">基础大屏布局</code>

<code src="./demo/synced-dashboard.tsx" description="使用 theme='dark' 与 ChartSyncProvider 串联 KpiCard 和多张联动图表。">暗色大屏与跨图联动</code>

## API

### DashboardGridProps

| 属性      | 说明                                | 类型                          | 默认值   |
| --------- | ----------------------------------- | ----------------------------- | -------- |
| columns   | 栅格列数                            | `number`                      | `12`     |
| gap       | 面板间距                            | `number \| string`            | `16`     |
| rowHeight | 默认行高（CSS `grid-auto-rows`）    | `number \| string`            | —        |
| theme     | 大屏局部主题（`auto` 继承外层主题） | `'auto' \| 'dark' \| 'light'` | `'auto'` |
| children  | 子面板内容                          | `ReactNode`                   | —        |
| className | 自定义类名                          | `string`                      | —        |
| style     | 自定义行内样式                      | `CSSProperties`               | —        |

### DashboardPanelProps

| 属性           | 说明                                    | 类型               | 默认值  |
| -------------- | --------------------------------------- | ------------------ | ------- |
| title          | 面板标题                                | `ReactNode`        | —       |
| subtitle       | 面板副标题                              | `ReactNode`        | —       |
| extra          | 头部右侧附加操作                        | `ReactNode`        | —       |
| colSpan        | 跨越列数                                | `number`           | `4`     |
| rowSpan        | 跨越行数                                | `number`           | `1`     |
| minHeight      | 面板最小高度                            | `number \| string` | —       |
| loading        | 加载骨架状态                            | `boolean`          | `false` |
| exportFilename | 非空时在头部渲染 PNG / SVG 一键导出按钮 | `string`           | —       |
| children       | 面板主体内容（图表 / 指标卡）           | `ReactNode`        | —       |
| className      | 自定义类名                              | `string`           | —       |
| style          | 自定义行内样式                          | `CSSProperties`    | —       |
