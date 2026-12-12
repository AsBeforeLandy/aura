---
title: Timeline
subtitle: 时间轴
group: 数据展示
category: Components
description: 垂直展示按时间顺序排列的事件流，支持数据驱动与声明式双模式、交替排布、双侧时间戳标签、进行中节点与倒序切换。
order: 14
demo:
  cols: 2
toc: content
---

# Timeline 时间轴

垂直展示事件的时间线进程，采用语义化 `<ol>` / `<li>` 列表渲染，适用于工单流转、发布记录、审批追踪与日志动态。

```tsx | pure
import { Timeline } from '@aura-react-comp/design';
```

## 何时使用

- 需要按时间先后顺序清晰记录历史事件或操作流水时
- 需要在时间轴两侧交替排版，或在一侧展示时间戳 `label`、另一侧展示事件详情时
- 需要展示当前正在进行中的末尾/顶部加载节点，并支持正序与倒序切换时

## 代码演示

<code src="./demo/basic.tsx" description="展示数据驱动 items 与内置语义色（primary / success / warning / error / gray）及自定义色值。">基础与语义色</code>
<code src="./demo/alternate.tsx" description="展示左右交替排版与自定义时间轴图标节点 dot。">交替布局与自定义节点</code>
<code src="./demo/label-pending.tsx" description="展示带时间戳 label 的双侧布局、pending 进行中节点与 reverse 倒序切换。">标签、进行中与倒序</code>

## API

### TimelineProps

| 属性       | 说明                                         | 类型                               | 默认值   |
| ---------- | -------------------------------------------- | ---------------------------------- | -------- |
| items      | 数据驱动条目配置（优先级高于子节点）         | `TimelineItemProps[]`              | -        |
| mode       | 时间轴与内容的相对布局模式                   | `'left' \| 'alternate' \| 'right'` | `'left'` |
| pending    | 是否存在进行中幽灵节点，传入节点时展示其内容 | `ReactNode \| boolean`             | `false`  |
| pendingDot | 自定义幽灵节点的时间轴图标                   | `ReactNode`                        | -        |
| reverse    | 是否倒序排列（开启时 pending 节点置顶）      | `boolean`                          | `false`  |
| className  | 自定义类名                                   | `string`                           | -        |
| style      | 自定义样式                                   | `CSSProperties`                    | -        |
| children   | 声明式 `<Timeline.Item>` 子节点              | `ReactNode`                        | -        |

继承 `OlHTMLAttributes<HTMLOListElement>`。

### TimelineItemProps

| 属性      | 说明                                                       | 类型                                                                 | 默认值      |
| --------- | ---------------------------------------------------------- | -------------------------------------------------------------------- | ----------- |
| key       | 条目唯一标识（`items` 数据模式）                           | `Key`                                                                | -           |
| color     | 节点圆点颜色（预设语义色走主题令牌，其他按自定义颜色处理） | `'primary' \| 'success' \| 'warning' \| 'error' \| 'gray' \| string` | `'primary'` |
| dot       | 自定义时间轴节点图标                                       | `ReactNode`                                                          | -           |
| label     | 独立展示在轴线另一侧的标签（如时间戳）                     | `ReactNode`                                                          | -           |
| position  | 自定义节点内容位置（在交替或标签布局下生效）               | `'left' \| 'right'`                                                  | -           |
| children  | 节点描述内容                                               | `ReactNode`                                                          | -           |
| className | 自定义节点类名                                             | `string`                                                             | -           |
| style     | 自定义节点样式                                             | `CSSProperties`                                                      | -           |
