---
title: ToolCallCard
subtitle: 工具调用卡片
group:
  title: 推理
  order: 406
category: Components
description: MCP / Agent 工具调用状态卡片：支持五态展示、安全序列化入参与输出、耗时统计与人工审批（Human-in-the-Loop）流。
order: 19
demo:
  cols: 1
toc: content
---

# ToolCallCard 工具调用卡片

## 何时使用

- Agent 调用 MCP 工具或函数（Function Calling）时，需要向用户透明呈现工具名、状态、入参、输出与耗时；
- 涉及文件写入、命令执行或敏感接口调用，需要介入人工审批（Human-in-the-Loop）让用户确认允许或拒绝；
- 与 [`ThoughtChain`](/x-components/thought-chain) 搭配使用时，ThoughtChain 展示宏观推理链路，ToolCallCard 呈现单次工具调用的结构化细节。

## 代码演示

### 基本用法

<code src="./demo/basic.tsx" description="展示运行中、已完成、等待中与失败四种工具调用状态及展开详情。">多状态展示</code>

### 人工审批流

<code src="./demo/approval.tsx" description="awaiting-approval 状态下默认展开入参供审查，用户点击允许或拒绝后流转状态。">Human-in-the-Loop 审批</code>

## API

### ToolCallCardProps

| 参数             | 说明                                                               | 类型                                                                    | 默认值       |
| ---------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------ |
| name             | 工具名称（如 `search_docs`）                                       | `string`                                                                | -            |
| title            | 人类可读的中文标题；缺省时直接以 `name` 作为主标题                 | `ReactNode`                                                             | -            |
| status           | 当前调用状态                                                       | `'pending' \| 'running' \| 'success' \| 'error' \| 'awaiting-approval'` | `'running'`  |
| args             | 调用入参（对象或文本）；自动安全 JSON 格式化，含循环引用也不会抛错 | `unknown`                                                               | -            |
| result           | 调用输出；React 元素直接渲染，对象与数组自动安全格式化为 JSON 文本 | `ReactNode \| unknown`                                                  | -            |
| error            | 错误详情；传入后以错误区块展示                                     | `ReactNode`                                                             | -            |
| duration         | 执行耗时（ms）；小于 1000 显示 `xxxms`，否则显示 `x.xxs`           | `number`                                                                | -            |
| defaultExpanded  | 非受控默认展开态；未传入时 `awaiting-approval` 与 `error` 默认展开 | `boolean`                                                               | `false`      |
| expanded         | 受控展开态；传入后由外部完全控制                                   | `boolean`                                                               | -            |
| onExpandedChange | 展开态变化回调（受控 / 非受控均会触发）                            | `(expanded: boolean) => void`                                           | -            |
| onApprove        | 人工审批通过回调（仅在 `awaiting-approval` 状态显示操作栏）        | `() => void`                                                            | -            |
| onReject         | 人工审批拒绝回调（仅在 `awaiting-approval` 状态显示操作栏）        | `() => void`                                                            | -            |
| approveText      | 审批通过按钮文案                                                   | `string`                                                                | `'允许执行'` |
| rejectText       | 审批拒绝按钮文案                                                   | `string`                                                                | `'拒绝'`     |
| actionLoading    | 审批操作加载态；为 `true` 时按钮禁用，防止重复提交                 | `boolean`                                                               | `false`      |
| extra            | 头部右侧自定义扩展区域（位于折叠触发按钮外部，不产生交互嵌套）     | `ReactNode`                                                             | -            |
| className        | 自定义类名                                                         | `string`                                                                | -            |
| style            | 自定义内联样式                                                     | `CSSProperties`                                                         | -            |

## 注意事项

- 当 `args` 或 `result` 包含循环引用对象或 `BigInt` 时，内部安全序列化会把循环引用替换为 `"[Circular]"`，不会抛出 `TypeError`；
- 审批操作栏位于卡片底部，即使手动折叠详情区，用户依然可直接完成审批或拒绝；
- `extra` 渲染在折叠 `<button>` 外部，方便放入独立按钮或标签而不违反无障碍交互嵌套规则。
