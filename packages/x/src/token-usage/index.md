---
title: TokenUsage
subtitle: Token 与上下文用量
group:
  title: 推理
  order: 406
category: Components
description: 上下文窗口与 Token 消耗仪表条：支持 Input / Cached / Output / Reasoning 多段堆叠占比、三档水位告警、费用估算、紧凑胶囊模式与一键压缩上下文。
order: 5
demo:
  cols: 1
toc: content
---

# TokenUsage Token 与上下文用量

## 何时使用

- 长会话或多轮 Agent 工具调用场景中，向用户实时呈现当前上下文窗口占用率及 Input / Cached / Output / Reasoning 细分构成；
- 需要在对话顶栏或输入框旁以紧凑胶囊形态提示当前水位与估算费用（USD）；
- 当上下文逼近模型窗口上限（如 75% 警告 / 90% 危险）时，提供一键「压缩上下文」快捷操作入口。

## 代码演示

### 标准多段占比与费用卡片

<code src="./demo/basic.tsx" description="展示多段堆叠占比进度条、分类图例与费用估算，可切换不同推理场景观察水位变化。">标准用量卡片</code>

### 紧凑顶栏模式与高水位一键压缩

<code src="./demo/compact-warning.tsx" description="在紧凑单行胶囊模式下监控高水位，并演示点击「压缩上下文」回收窗口空间。">紧凑模式与压缩</code>

## API

### TokenUsageProps

| 参数             | 说明                                               | 类型            | 默认值         |
| ---------------- | -------------------------------------------------- | --------------- | -------------- |
| inputTokens      | 输入 Token 数                                      | `number`        | -              |
| outputTokens     | 输出 Token 数                                      | `number`        | `0`            |
| cachedTokens     | 命中缓存（Prompt Cache）Token 数                   | `number`        | `0`            |
| reasoningTokens  | 深度推理（Reasoning / Thinking）Token 数           | `number`        | `0`            |
| maxTokens        | 上下文窗口上限                                     | `number`        | `128000`       |
| warningThreshold | 警告水位阈值（0~1）                                | `number`        | `0.75`         |
| dangerThreshold  | 危险水位阈值（0~1）                                | `number`        | `0.9`          |
| costUsd          | 可选费用估算（美元，如 `0.0142` 展示为 `$0.0142`） | `number`        | -              |
| compact          | 紧凑单行胶囊模式                                   | `boolean`       | `false`        |
| showBreakdown    | 是否展示多段堆叠进度条与分类图例                   | `boolean`       | `true`         |
| onCompact        | 压缩上下文快捷回调（提供时展示压缩按钮）           | `() => void`    | -              |
| compactLabel     | 压缩按钮文案                                       | `string`        | `'压缩上下文'` |
| className        | 自定义类名                                         | `string`        | -              |
| style            | 自定义内联样式                                     | `CSSProperties` | -              |

### 工具函数

- `formatTokenCount(count: number): string`：格式化 Token 数量（如 `12.5k`、`128k`、`1.25M`）。
- `computeTokenMetrics(data: TokenUsageData)`：纯函数计算总量、占比、三档水位（`normal` / `warning` / `danger`）与堆叠分段宽度。
