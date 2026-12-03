---
title: useAgent
subtitle: Agent 多步推理与工具审批
group:
  title: 数据流
  order: 401
category: Components
description: 零依赖的 Agentic UI 运行时状态机：串联多步模型推理、自动工具执行、人工审批暂停续跑与 maxSteps 保护。
order: 5
toc: content
---

# useAgent Agent 多步推理与工具审批

面向 Agentic UI 的轻量级状态机 Hook，将「模型推理 → 工具执行 / 人工审批 → 工具结果回传续跑」编排为完整闭环，与 [`ToolCallCard`](/x-components/tool-call-card)、[`Bubble`](/x-components/bubble)、[`Sender`](/x-components/sender) 和 [`Adapters`](/x-components/adapters) 天然契合。

## 何时使用

- 需要在一个对话轮次内驱动模型执行多步「思考 → 调工具 → 汇总结果」循环；
- 需要对高风险工具（如写文件、发请求、改配置）启用 **Human-in-the-Loop 人工审批**，审批通过后自动续跑下一步推理；
- 希望零第三方依赖，灵活对接 OpenAI / Anthropic / Vercel AI 或自有后端流式协议。

## 代码演示

### 工具调用与人工审批闭环

演示两类工具的协作：无需审批的只读工具（`scan_tokens`）自动执行并进入下一步推理；标注 `requiresApproval: true` 的写工具（`write_theme_file`）自动暂停，点击 **允许执行** 或 **拒绝** 后恢复闭环并由模型输出最终总结。

<code src="./demo/basic.tsx" description="多步自动工具调用 + 人工审批暂停续跑完整演示。">Agent 闭环演示</code>

## API

### useAgent(options)

参数 `UseAgentOptions`：

| 参数            | 说明                                                                          | 类型                                                    | 默认值 |
| --------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- | ------ |
| tools           | 可供模型调用的工具定义列表                                                    | `AgentToolDefinition[]`                                 | `[]`   |
| maxSteps        | 单次对话最大模型步数，防止工具循环死锁                                        | `number`                                                | `6`    |
| initialMessages | 初始消息列表                                                                  | `AgentMessage[]`                                        | `[]`   |
| onModelStep     | 单步模型推理回调，通过 `emitText` / `emitReasoning` / `emitToolCall` 产出增量 | `(ctx: AgentModelStepContext) => void \| Promise<void>` | -      |
| onError         | 模型步骤抛出未捕获错误时的回调（abort 不触发）                                | `(error: Error) => void`                                | -      |

返回值 `UseAgentResult`：

| 属性             | 说明                                                       | 类型                                                                           |
| ---------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| messages         | 完整对话消息列表                                           | `AgentMessage[]`                                                               |
| status           | 当前 Agent 运行态                                          | `'idle' \| 'running' \| 'awaiting-approval' \| 'error'`                        |
| loading          | 是否正在运行模型或工具（等同于 `status === 'running'`）    | `boolean`                                                                      |
| pendingApprovals | 当前所有处于 `awaiting-approval` 态的工具调用记录          | `AgentToolCallRecord[]`                                                        |
| send             | 发送一条用户输入并启动 Agent 循环                          | `(input: string) => void`                                                      |
| approveToolCall  | 审批通过指定工具调用；当前消息所有工具终态时自动续跑下一步 | `(callId: string) => Promise<void>`                                            |
| rejectToolCall   | 拒绝指定工具调用；标记为 `error` 并记录原因，恢复闭环      | `(callId: string, reason?: string) => void`                                    |
| stop             | 中止在途模型推理或工具执行，保留已生成内容                 | `() => void`                                                                   |
| reset            | 中止执行并重置回 `initialMessages`                         | `() => void`                                                                   |
| setMessages      | 直接替换或函数式更新消息列表                               | `(next: AgentMessage[] \| ((prev: AgentMessage[]) => AgentMessage[])) => void` |

### AgentToolDefinition

| 属性             | 说明                                           | 类型                                                                                                           | 默认值  |
| ---------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------- |
| name             | 工具名称（与 `emitToolCall` 中的 `name` 对应） | `string`                                                                                                       | -       |
| description      | 工具说明                                       | `string`                                                                                                       | -       |
| requiresApproval | 执行前是否暂停等待人工审批                     | `boolean`                                                                                                      | `false` |
| execute          | 工具执行函数，支持同步或异步返回               | `(args: Record<string, unknown>, ctx: { signal: AbortSignal; callId: string }) => unknown \| Promise<unknown>` | -       |

### AgentToolCallRecord

| 属性      | 说明                                | 类型                                                                    |
| --------- | ----------------------------------- | ----------------------------------------------------------------------- |
| id        | 工具调用唯一标识                    | `string`                                                                |
| name      | 工具名称                            | `string`                                                                |
| arguments | 工具调用参数对象                    | `Record<string, unknown>`                                               |
| status    | 调用状态（直接匹配 `ToolCallCard`） | `'pending' \| 'awaiting-approval' \| 'running' \| 'success' \| 'error'` |
| result    | 工具成功输出                        | `unknown`                                                               |
| error     | 失败或拒绝原因                      | `string`                                                                |
| duration  | 执行耗时（毫秒）                    | `number`                                                                |

### AgentMessage

| 属性      | 说明                               | 类型                                            |
| --------- | ---------------------------------- | ----------------------------------------------- |
| id        | 消息唯一标识                       | `string`                                        |
| role      | 角色                               | `'user' \| 'assistant'`                         |
| content   | 消息正文                           | `string`                                        |
| reasoning | 推理思考文本                       | `string`                                        |
| status    | 消息状态                           | `'loading' \| 'streaming' \| 'done' \| 'error'` |
| toolCalls | 该条助手消息触发的工具调用记录列表 | `AgentToolCallRecord[]`                         |
| error     | 异常信息                           | `string`                                        |
