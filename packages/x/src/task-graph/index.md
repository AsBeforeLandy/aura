---
title: TaskGraph
subtitle: 多 Agent 任务图
group:
  title: 推理
  order: 406
category: Components
description: 多 Agent 协同任务看板与状态流水线：支持纵向 / 横向布局、嵌套子任务、总进度与耗时 Token 汇总、可折叠日志详情以及失败节点重试。
order: 4
demo:
  cols: 1
toc: content
---

# TaskGraph 多 Agent 任务图

## 何时使用

- 多个专业 Agent（如 Planner、Researcher、Coder、Reviewer）协同拆解复杂目标时，需要可视化全局执行进度与依赖链路；
- 需要向用户透明展示每个子任务的耗时、Token 消耗、简要结论与终端执行日志，且支持按需折叠减少信息噪音；
- 当流水线中某个节点执行失败时，提供局部「重试」入口以支持断点恢复而非整条链路重跑。

## 代码演示

### 多 Agent 编排流水线

<code src="./demo/basic.tsx" description="纵向呈现包含嵌套子任务与前置依赖的多 Agent 编排流程，点击节点可展开查看结论与详细日志。">纵向编排与展开日志</code>

### 横向阶段看板与失败重试

<code src="./demo/horizontal.tsx" description="采用横向看板布局展示阶段流转，并演示点击失败节点的重试按钮恢复执行。">横向看板与重试</code>

## API

### TaskGraphProps

| 参数         | 说明                                               | 类型                            | 默认值       |
| ------------ | -------------------------------------------------- | ------------------------------- | ------------ |
| nodes        | 任务节点列表（支持通过 `children` 嵌套子任务）     | `TaskGraphNode[]`               | -            |
| layout       | 排列布局方向                                       | `'vertical' \| 'horizontal'`    | `'vertical'` |
| showProgress | 是否在顶部展示总进度条及状态 / 耗时 / Token 汇总   | `boolean`                       | `true`       |
| collapsible  | 是否允许点击节点展开/收起 `summary` 与 `logs` 详情 | `boolean`                       | `true`       |
| activeId     | 当前高亮激活的节点 ID                              | `string`                        | -            |
| onNodeClick  | 点击节点触发回调                                   | `(node: TaskGraphNode) => void` | -            |
| onRetry      | 失败节点点击「重试」按钮回调                       | `(node: TaskGraphNode) => void` | -            |
| className    | 自定义类名                                         | `string`                        | -            |
| style        | 自定义内联样式                                     | `CSSProperties`                 | -            |

### TaskGraphNode

| 参数       | 说明                       | 类型                                                          |
| ---------- | -------------------------- | ------------------------------------------------------------- |
| id         | 节点唯一标识               | `string`                                                      |
| title      | 任务标题                   | `string`                                                      |
| agent      | 负责执行的 Agent 名称      | `string`                                                      |
| status     | 节点状态                   | `'pending' \| 'running' \| 'success' \| 'error' \| 'skipped'` |
| durationMs | 执行耗时（毫秒）           | `number`                                                      |
| tokens     | 消耗 Token 数              | `number`                                                      |
| summary    | 执行结果摘要               | `string`                                                      |
| logs       | 执行过程日志列表           | `string[]`                                                    |
| dependsOn  | 前置依赖的任务节点 ID 列表 | `string[]`                                                    |
| children   | 嵌套子任务列表             | `TaskGraphNode[]`                                             |
