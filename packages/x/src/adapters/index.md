---
title: Adapters
subtitle: 主流 AI SDK 流式适配器
group:
  title: 数据流
  order: 401
category: Components
description: 零第三方依赖的 OpenAI、Anthropic 与 Vercel AI SDK 流式协议适配器，开箱直连 useXChat。
order: 4
toc: content
---

# Adapters 主流 AI SDK 流式适配器

提供面向 **OpenAI（Chat Completions & Responses API）**、**Anthropic Messages** 与 **Vercel AI SDK（Data Stream & SSE）** 的零依赖流式适配器工厂与纯协议解析函数，返回值可直接传给 [`useXChat`](/x-components/use-x-chat) 的 `onRequest`。

```tsx | pure
import {
  useXChat,
  createOpenAIAdapter,
  createAnthropicAdapter,
  createVercelAIAdapter,
} from '@aura-react-comp/x';
```

## 何时使用

- 希望用 `useXChat` 快速对接 OpenAI / Anthropic / Vercel AI SDK 后端流式接口，而不想在前端引入重型 SDK 依赖；
- 需要同时消费正文增量、推理思考流（联动 `Think` / `ThoughtChain`）与工具调用分片（联动 `ToolCallCard`）；
- 需要复用纯函数解析器（`parseOpenAIStreamEvent`、`parseAnthropicStreamEvent`、`parseVercelDataStreamLine`）构建自定义流式管道。

## 代码演示

### 多协议流式实况

切换不同协议适配器，通过本地模拟字节流观察思考增量（`Think`）与回复内容（`Bubble`）的实时更新与中止能力。

<code src="./demo/basic.tsx" description="切换 OpenAI / Anthropic / Vercel AI 协议，直连 useXChat 展示流式正文与推理过程。">多协议实况演示</code>

### 与 useXChat 直连

```tsx | pure
import { useXChat, createOpenAIAdapter } from '@aura-react-comp/x';

const onRequest = createOpenAIAdapter({
  url: '/api/chat', // 推荐指向自有后端代理，切勿在前端暴露真实 API Key
  model: 'gpt-4o-mini',
  headers: () => ({ 'X-Trace-Id': crypto.randomUUID() }),
  onReasoning: (_delta, fullReasoning) => {
    // 联动 Think 组件展示推理过程
  },
  onToolCall: (toolCall) => {
    // 联动 ToolCallCard 展示工具调用
  },
});

const { messages, loading, send, stop } = useXChat({ onRequest });
```

## API

### 适配器工厂函数

| 函数名                   | 说明                                                                                               | 签名                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `createOpenAIAdapter`    | 创建 OpenAI 适配器，同时兼容 Chat Completions SSE 与 Responses API SSE，自动过滤 `[DONE]`          | `(options: OpenAIAdapterOptions) => XChatRequestHandler`    |
| `createAnthropicAdapter` | 创建 Anthropic Messages 适配器，支持 `text_delta` / `thinking_delta` / `tool_use` / `message_stop` | `(options: AnthropicAdapterOptions) => XChatRequestHandler` |
| `createVercelAIAdapter`  | 创建 Vercel AI SDK 适配器，支持 Data Stream 协议（`0:` / `g:` / `e:` / `d:`）及纯 SSE 自动回退     | `(options: VercelAIAdapterOptions) => XChatRequestHandler`  |

### 纯解析函数

| 函数名                      | 说明                                                             | 签名                                           |
| --------------------------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| `parseOpenAIStreamEvent`    | 解析单条 OpenAI SSE 帧（兼容 Chat Completions 与 Responses API） | `(chunk: XStreamChunk) => XChatAdapterChunk[]` |
| `parseAnthropicStreamEvent` | 解析单条 Anthropic Messages SSE 帧                               | `(chunk: XStreamChunk) => XChatAdapterChunk[]` |
| `parseVercelDataStreamLine` | 解析单行 Vercel AI SDK Data Stream 协议帧                        | `(line: string) => XChatAdapterChunk \| null`  |
| `parseVercelSSEEvent`       | 解析单条 Vercel AI SDK SSE 回退帧（兼容 v5 UI Message Stream）   | `(chunk: XStreamChunk) => XChatAdapterChunk[]` |

### BaseAdapterOptions（公共配置项）

| 参数             | 说明                                                                | 类型                                                                               | 默认值       |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------ |
| url              | 服务端流式接口地址                                                  | `string`                                                                           | -            |
| model            | 模型名称（可选）                                                    | `string`                                                                           | -            |
| method           | HTTP 请求方法                                                       | `string`                                                                           | `'POST'`     |
| headers          | 额外请求头（支持静态对象或基于上下文动态生成）                      | `Record<string, string> \| ((ctx: XChatRequestContext) => Record<string, string>)` | -            |
| body             | 合并到默认请求体中的额外参数（如 `temperature`、`top_p`）           | `Record<string, unknown>`                                                          | -            |
| transformRequest | 自定义请求体构造器，传入后接管默认请求体生成                        | `(context: XChatRequestContext) => unknown`                                        | -            |
| systemPrompt     | 系统提示词（自动按各厂商协议放置到 `system` / `instructions` 字段） | `string`                                                                           | -            |
| fetch            | 自定义 `fetch` 实现                                                 | `typeof fetch`                                                                     | 全局 `fetch` |
| onChunk          | 每解析出一条标准增量块时的回调                                      | `(chunk: XChatAdapterChunk) => void`                                               | -            |
| onReasoning      | 思考 / 推理增量便捷回调，第二个参数为已累积全文                     | `(delta: string, accumulated: string) => void`                                     | -            |
| onToolCall       | 工具调用增量便捷回调                                                | `(toolCall: XAdapterToolCallDelta, raw?: unknown) => void`                         | -            |

### OpenAIAdapterOptions（继承 `BaseAdapterOptions`）

| 参数   | 说明                                                                 | 类型                    | 默认值   |
| ------ | -------------------------------------------------------------------- | ----------------------- | -------- |
| apiKey | 可选 API Key，自动写入 `Authorization: Bearer ...`（仅限本地调试）   | `string`                | -        |
| mode   | 请求体构造模式；响应解析器始终自动兼容 Chat Completions 与 Responses | `'chat' \| 'responses'` | `'chat'` |

### AnthropicAdapterOptions（继承 `BaseAdapterOptions`）

| 参数             | 说明                                                      | 类型     | 默认值         |
| ---------------- | --------------------------------------------------------- | -------- | -------------- |
| apiKey           | 可选 API Key，自动写入 `x-api-key` 请求头（仅限本地调试） | `string` | -              |
| anthropicVersion | `anthropic-version` 请求头版本号                          | `string` | `'2023-06-01'` |
| maxTokens        | 默认最大输出 token 数（Anthropic Messages API 必填项）    | `number` | `1024`         |

### VercelAIAdapterOptions（继承 `BaseAdapterOptions`）

| 参数     | 说明                                                                           | 类型                        | 默认值   |
| -------- | ------------------------------------------------------------------------------ | --------------------------- | -------- |
| protocol | 响应协议模式：`auto` 自动识别 Data Stream 与 SSE；也可强制指定 `data` 或 `sse` | `'auto' \| 'data' \| 'sse'` | `'auto'` |

### XChatAdapterChunk

| 参数     | 说明               | 类型                                                        |
| -------- | ------------------ | ----------------------------------------------------------- |
| type     | 标准化增量类型     | `'text' \| 'reasoning' \| 'tool_call' \| 'done' \| 'error'` |
| text     | 文本或推理增量内容 | `string`                                                    |
| toolCall | 工具调用增量片段   | `XAdapterToolCallDelta`                                     |
| error    | 流内错误消息       | `string`                                                    |
| raw      | 原始解析载荷       | `unknown`                                                   |

## 注意事项

- **密钥安全**：请务必通过自有服务端代理转发请求，不要在生产前端代码中直接硬编码 `apiKey`。
- **自动清洗占位消息**：`useXChat` 在触发 `onRequest` 时会在 `messages` 末尾放置空的 `assistant` 占位，适配器会自动过滤该占位消息，仅将有效对话历史发往模型接口。
- **中止与错误语义**：所有适配器均透传 `context.signal`；非 2xx HTTP 状态码或流内 `error` 事件会抛出明确 `Error`，触发 `useXChat` 的错误态与 `onError` 回调；用户主动 `stop()` 产生的 `AbortError` 会被 `useXChat` 静默收敛并保留已生成内容。
