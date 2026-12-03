import type { XChatRequestContext, XMessage } from '../use-x-chat';
import { parseSSEStream, type XStreamChunk } from '../use-x-stream/parse-sse';

/** 工具调用增量片段 */
export interface XAdapterToolCallDelta {
  index?: number;
  id?: string;
  name?: string;
  argumentsDelta?: string;
  /** 截至当前分片已累积的参数 JSON 字符串 */
  arguments?: string;
}

/** 经流式适配器归并后的工具调用事件（保证 id / name / arguments 均为字符串） */
export interface XAdapterResolvedToolCall extends XAdapterToolCallDelta {
  id: string;
  name: string;
  arguments: string;
}

/** 面向 Agent 运行时的工具调用增量事件 */
export interface AgentToolCallDelta {
  type: 'tool-call';
  index?: number;
  id: string;
  name: string;
  argsDelta?: string;
  arguments?: Record<string, unknown> | string;
}

/** 面向 Agent 运行时的标准化流式事件 */
export type AgentStreamEvent =
  | { type: 'text'; delta: string }
  | { type: 'reasoning'; delta: string }
  | AgentToolCallDelta;

/** 适配器解析出的标准化增量块 */
export interface XChatAdapterChunk {
  type: 'text' | 'reasoning' | 'tool_call' | 'done' | 'error';
  text?: string;
  toolCall?: XAdapterToolCallDelta;
  error?: string;
  raw?: unknown;
}

/** `useXChat({ onRequest })` 兼容的请求函数签名 */
export type XChatRequestHandler = (
  context: XChatRequestContext,
) => Promise<void>;

/** 所有流式适配器共享的基础配置项 */
export interface BaseAdapterOptions {
  /** 流式接口地址（生产环境请指向自有后端代理） */
  url: string;
  /** 模型名称 */
  model?: string;
  /** HTTP 请求方法 @default 'POST' */
  method?: string;
  /** 额外请求头（支持静态对象或按请求上下文动态生成） */
  headers?:
    | Record<string, string>
    | ((context: XChatRequestContext) => Record<string, string>);
  /** 合并到默认请求体的额外字段 */
  body?: Record<string, unknown>;
  /** 自定义请求体构造器（传入时接管默认请求体） */
  transformRequest?: (context: XChatRequestContext) => unknown;
  /** 系统提示词 */
  systemPrompt?: string;
  /** 自定义 fetch 实现 */
  fetch?: typeof fetch;
  /** 标准增量块回调 */
  onChunk?: (chunk: XChatAdapterChunk) => void;
  /** 推理增量回调（第二个参数为已累积全文） */
  onReasoning?: (delta: string, accumulated: string) => void;
  /** 工具调用增量回调（已自动按分片归并 id / name / arguments） */
  onToolCall?: (toolCall: XAdapterResolvedToolCall, raw?: unknown) => void;
}

/** OpenAI 流式适配器配置项 */
export interface OpenAIAdapterOptions extends BaseAdapterOptions {
  /** 可选 API Key（自动设置 Authorization Bearer） */
  apiKey?: string;
  /** 请求协议模式 @default 'chat' */
  mode?: 'chat' | 'responses';
}

/** Anthropic Messages 流式适配器配置项 */
export interface AnthropicAdapterOptions extends BaseAdapterOptions {
  /** 可选 API Key（自动设置 x-api-key） */
  apiKey?: string;
  /** anthropic-version 请求头 @default '2023-06-01' */
  anthropicVersion?: string;
  /** 最大生成 token 数 @default 1024 */
  maxTokens?: number;
}

/** Vercel AI SDK 流式适配器配置项 */
export interface VercelAIAdapterOptions extends BaseAdapterOptions {
  /** 协议解析模式 @default 'auto' */
  protocol?: 'auto' | 'data' | 'sse';
}

type JsonRecord = Record<string, unknown>;

const isRec = (v: unknown): v is JsonRecord =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : undefined;
const num = (v: unknown): number | undefined =>
  typeof v === 'number' ? v : undefined;
const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const parseJsonObject = (raw: string): Record<string, unknown> | undefined => {
  const parsed = parseJson(raw);
  return isRec(parsed) ? parsed : undefined;
};

/** 将标准适配器增量块转换为 AgentStreamEvent 列表 */
function toAgentStreamEvents(chunks: XChatAdapterChunk[]): AgentStreamEvent[] {
  const events: AgentStreamEvent[] = [];
  for (const chunk of chunks) {
    if (chunk.type === 'text' && chunk.text) {
      events.push({ type: 'text', delta: chunk.text });
    } else if (chunk.type === 'reasoning' && chunk.text) {
      events.push({ type: 'reasoning', delta: chunk.text });
    } else if (chunk.type === 'tool_call' && chunk.toolCall) {
      const tc = chunk.toolCall;
      const item: AgentToolCallDelta = {
        type: 'tool-call',
        ...(tc.index !== undefined ? { index: tc.index } : {}),
        id: tc.id ?? (tc.index !== undefined ? String(tc.index) : ''),
        name: tc.name ?? '',
      };
      if (tc.argumentsDelta !== undefined) {
        item.argsDelta = tc.argumentsDelta;
        const parsedArgs = parseJsonObject(tc.argumentsDelta);
        if (parsedArgs) item.arguments = parsedArgs;
      } else if (
        isRec(chunk.raw) &&
        isRec(chunk.raw.content_block) &&
        isRec(chunk.raw.content_block.input) &&
        Object.keys(chunk.raw.content_block.input).length > 0
      ) {
        item.arguments = chunk.raw.content_block.input;
      }
      events.push(item);
    }
  }
  return events;
}

function parseOpenAIChunk(chunk: XStreamChunk): XChatAdapterChunk[] {
  const data = chunk.data.trim();
  if (!data) return [];
  if (data === '[DONE]') return [{ type: 'done', raw: '[DONE]' }];

  const p = parseJson(data);
  if (!isRec(p)) return [];
  const ev = str(p.type) ?? chunk.event;

  if (
    ev === 'error' ||
    ev === 'response.failed' ||
    isRec(p.error) ||
    typeof p.error === 'string'
  ) {
    const eObj = isRec(p.error)
      ? p.error
      : isRec(p.response) && isRec(p.response.error)
        ? p.response.error
        : null;
    return [
      {
        type: 'error',
        error:
          str(eObj?.message) ??
          str(p.error) ??
          str(p.message) ??
          'OpenAI stream error',
        raw: p,
      },
    ];
  }

  // Responses API
  if (ev === 'response.output_text.delta') {
    const d = str(p.delta);
    return d ? [{ type: 'text', text: d, raw: p }] : [];
  }
  if (
    ev === 'response.reasoning_summary_text.delta' ||
    ev === 'response.reasoning.delta' ||
    ev === 'response.reasoning_text.delta'
  ) {
    const d = str(p.delta);
    return d ? [{ type: 'reasoning', text: d, raw: p }] : [];
  }
  if (ev === 'response.function_call_arguments.delta') {
    return [
      {
        type: 'tool_call',
        toolCall: {
          id: str(p.item_id) ?? str(p.call_id),
          name: str(p.name),
          argumentsDelta: str(p.delta),
        },
        raw: p,
      },
    ];
  }
  if (
    ev === 'response.output_item.added' &&
    isRec(p.item) &&
    p.item.type === 'function_call'
  ) {
    return [
      {
        type: 'tool_call',
        toolCall: {
          id: str(p.item.call_id) ?? str(p.item.id),
          name: str(p.item.name),
          argumentsDelta: str(p.item.arguments),
        },
        raw: p,
      },
    ];
  }
  if (ev === 'response.completed' || ev === 'response.done') {
    return [{ type: 'done', raw: p }];
  }

  // Chat Completions API
  const first =
    Array.isArray(p.choices) && isRec(p.choices[0]) ? p.choices[0] : null;
  const delta = first && isRec(first.delta) ? first.delta : null;
  if (!delta) return [];

  const out: XChatAdapterChunk[] = [];
  const reasoning = str(delta.reasoning_content) ?? str(delta.reasoning);
  if (reasoning) out.push({ type: 'reasoning', text: reasoning, raw: p });
  const content = str(delta.content);
  if (content) out.push({ type: 'text', text: content, raw: p });
  if (Array.isArray(delta.tool_calls)) {
    for (const tc of delta.tool_calls) {
      if (!isRec(tc)) continue;
      const fn = isRec(tc.function) ? tc.function : null;
      out.push({
        type: 'tool_call',
        toolCall: {
          index: num(tc.index),
          id: str(tc.id),
          name: str(fn?.name),
          argumentsDelta: str(fn?.arguments),
        },
        raw: p,
      });
    }
  }
  return out;
}

/** 解析 OpenAI SSE 事件帧（同时兼容 Chat Completions 与 Responses API，支持 XStreamChunk 或原始 data 字符串） */
export function parseOpenAIStreamEvent(
  chunk: XStreamChunk,
): XChatAdapterChunk[];
export function parseOpenAIStreamEvent(data: string): AgentStreamEvent[];
export function parseOpenAIStreamEvent(
  chunkOrData: XStreamChunk | string,
): XChatAdapterChunk[] | AgentStreamEvent[] {
  if (typeof chunkOrData === 'string') {
    return toAgentStreamEvents(
      parseOpenAIChunk({ event: 'message', data: chunkOrData }),
    );
  }
  return parseOpenAIChunk(chunkOrData);
}

function parseAnthropicChunk(chunk: XStreamChunk): XChatAdapterChunk[] {
  const data = chunk.data.trim();
  if (!data) return [];
  const p = parseJson(data);
  if (!isRec(p)) return [];
  const ev = str(p.type) ?? chunk.event;

  if (ev === 'error') {
    const eObj = isRec(p.error) ? p.error : null;
    return [
      {
        type: 'error',
        error: str(eObj?.message) ?? str(p.message) ?? 'Anthropic stream error',
        raw: p,
      },
    ];
  }
  if (ev === 'message_stop') return [{ type: 'done', raw: p }];
  if (
    ev === 'content_block_start' &&
    isRec(p.content_block) &&
    p.content_block.type === 'tool_use'
  ) {
    return [
      {
        type: 'tool_call',
        toolCall: {
          index: num(p.index),
          id: str(p.content_block.id),
          name: str(p.content_block.name),
        },
        raw: p,
      },
    ];
  }
  if (ev === 'content_block_delta' && isRec(p.delta)) {
    const dt = str(p.delta.type);
    if (dt === 'text_delta') {
      const t = str(p.delta.text);
      return t ? [{ type: 'text', text: t, raw: p }] : [];
    }
    if (dt === 'thinking_delta') {
      const t = str(p.delta.thinking);
      return t ? [{ type: 'reasoning', text: t, raw: p }] : [];
    }
    if (dt === 'input_json_delta') {
      const pj = str(p.delta.partial_json);
      return pj !== undefined
        ? [
            {
              type: 'tool_call',
              toolCall: { index: num(p.index), argumentsDelta: pj },
              raw: p,
            },
          ]
        : [];
    }
  }
  return [];
}

/** 解析 Anthropic Messages SSE 事件帧（支持 XStreamChunk 或 (event, data) 双字符串参数） */
export function parseAnthropicStreamEvent(
  chunk: XStreamChunk,
): XChatAdapterChunk[];
export function parseAnthropicStreamEvent(
  event: string,
  data: string,
): AgentStreamEvent[];
export function parseAnthropicStreamEvent(
  chunkOrEvent: XStreamChunk | string,
  data?: string,
): XChatAdapterChunk[] | AgentStreamEvent[] {
  if (typeof chunkOrEvent === 'string') {
    return toAgentStreamEvents(
      parseAnthropicChunk({ event: chunkOrEvent, data: data ?? '' }),
    );
  }
  return parseAnthropicChunk(chunkOrEvent);
}

/** 解析 Vercel AI SDK Data Stream 单行帧 */
export function parseVercelDataStreamLine(
  line: string,
): XChatAdapterChunk | null {
  const cleaned = line.replace(/\r$/, '');
  const idx = cleaned.indexOf(':');
  if (idx <= 0) return null;

  const prefix = cleaned.slice(0, idx);
  const parsed = parseJson(cleaned.slice(idx + 1));
  if (parsed === undefined) return null;

  if (prefix === '0') {
    return typeof parsed === 'string'
      ? { type: 'text', text: parsed, raw: parsed }
      : null;
  }
  if (prefix === 'g') {
    return typeof parsed === 'string'
      ? { type: 'reasoning', text: parsed, raw: parsed }
      : null;
  }
  if (prefix === '3') {
    return {
      type: 'error',
      error: typeof parsed === 'string' ? parsed : JSON.stringify(parsed),
      raw: parsed,
    };
  }
  if (prefix === 'e' || prefix === 'd') return { type: 'done', raw: parsed };
  if (!isRec(parsed)) return null;

  if (prefix === '9') {
    const args =
      typeof parsed.args === 'string'
        ? parsed.args
        : parsed.args !== undefined
          ? JSON.stringify(parsed.args)
          : undefined;
    return {
      type: 'tool_call',
      toolCall: {
        id: str(parsed.toolCallId),
        name: str(parsed.toolName),
        argumentsDelta: args,
      },
      raw: parsed,
    };
  }
  if (prefix === 'b') {
    return {
      type: 'tool_call',
      toolCall: { id: str(parsed.toolCallId), name: str(parsed.toolName) },
      raw: parsed,
    };
  }
  if (prefix === 'c') {
    return {
      type: 'tool_call',
      toolCall: {
        id: str(parsed.toolCallId),
        argumentsDelta: str(parsed.argsTextDelta),
      },
      raw: parsed,
    };
  }
  return null;
}

/** 解析 Vercel AI SDK SSE 兼容帧 */
export function parseVercelSSEEvent(chunk: XStreamChunk): XChatAdapterChunk[] {
  const data = chunk.data.trim();
  if (!data) return [];
  if (data === '[DONE]') return [{ type: 'done', raw: '[DONE]' }];

  const p = parseJson(data);
  if (!isRec(p)) return [{ type: 'text', text: chunk.data, raw: chunk.data }];

  const ev = str(p.type);
  if (ev === 'text-delta') {
    const d = str(p.delta) ?? str(p.textDelta);
    return d ? [{ type: 'text', text: d, raw: p }] : [];
  }
  if (ev === 'reasoning-delta') {
    const d = str(p.delta) ?? str(p.textDelta);
    return d ? [{ type: 'reasoning', text: d, raw: p }] : [];
  }
  if (ev === 'tool-input-start') {
    return [
      {
        type: 'tool_call',
        toolCall: { id: str(p.toolCallId), name: str(p.toolName) },
        raw: p,
      },
    ];
  }
  if (ev === 'tool-input-delta') {
    return [
      {
        type: 'tool_call',
        toolCall: {
          id: str(p.toolCallId),
          argumentsDelta: str(p.inputTextDelta),
        },
        raw: p,
      },
    ];
  }
  if (ev === 'error') {
    return [
      {
        type: 'error',
        error: str(p.errorText) ?? str(p.message) ?? 'Vercel AI stream error',
        raw: p,
      },
    ];
  }
  if (ev === 'finish') return [{ type: 'done', raw: p }];
  return parseOpenAIStreamEvent(chunk);
}

/** 过滤 useXChat 末尾空 assistant 占位消息 */
function cleanMessages(messages: XMessage[]) {
  return messages
    .filter(
      (m, i) =>
        !(
          i === messages.length - 1 &&
          m.role === 'assistant' &&
          m.status === 'loading' &&
          !m.content
        ),
    )
    .map(({ role, content }) => ({ role, content }));
}

function checkAbort(signal: AbortSignal): void {
  if (signal.aborted) {
    throw signal.reason ?? new DOMException('Aborted', 'AbortError');
  }
}

async function getStream(res: Response): Promise<ReadableStream<Uint8Array>> {
  if (res.body) return res.body;
  const text = await res.text();
  return new ReadableStream<Uint8Array>({
    start(ctrl) {
      if (text) ctrl.enqueue(new TextEncoder().encode(text));
      ctrl.close();
    },
  });
}

async function consumeSSE(
  res: Response,
  signal: AbortSignal,
  parse: (chunk: XStreamChunk) => XChatAdapterChunk[],
  emit: (chunk: XChatAdapterChunk) => void,
): Promise<void> {
  for await (const raw of parseSSEStream(await getStream(res))) {
    checkAbort(signal);
    for (const item of parse(raw)) {
      emit(item);
      if (item.type === 'done') return;
    }
  }
}

/** 共用流式请求执行器 */
function makeAdapter(
  provider: string,
  options: BaseAdapterOptions,
  baseHeaders: Record<string, string>,
  buildBody: (ctx: XChatRequestContext) => unknown,
  consume: (
    res: Response,
    signal: AbortSignal,
    emit: (chunk: XChatAdapterChunk) => void,
  ) => Promise<void>,
): XChatRequestHandler {
  return async (ctx) => {
    checkAbort(ctx.signal);
    const extra =
      typeof options.headers === 'function'
        ? options.headers(ctx)
        : options.headers;
    const headers: Record<string, string> = { ...baseHeaders, ...extra };
    const rawBody = options.transformRequest
      ? options.transformRequest(ctx)
      : buildBody(ctx);

    let body: BodyInit | undefined;
    if (rawBody !== undefined && rawBody !== null) {
      if (typeof rawBody === 'string') {
        body = rawBody;
      } else {
        body = JSON.stringify(rawBody);
        headers['Content-Type'] ??= 'application/json';
      }
    }

    const res = await (options.fetch ?? fetch)(options.url, {
      method: options.method ?? 'POST',
      headers,
      body,
      signal: ctx.signal,
    });

    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.text()).trim().slice(0, 240);
      } catch {
        // 忽略读取错误体失败
      }
      const status = `${res.status} ${res.statusText || ''}`.trim();
      throw new Error(
        detail
          ? `[Aura X ${provider}] 请求失败：${status} — ${detail}`
          : `[Aura X ${provider}] 请求失败：${status}`,
      );
    }

    let accText = '';
    let accReasoning = '';
    let doneSent = false;
    const toolSlots = new Map<
      string,
      { id: string; name: string; arguments: string }
    >();
    const toolAlias = new Map<string, string>();

    const mergeToolCall = (
      tc: XAdapterToolCallDelta,
      raw: unknown,
    ): XAdapterResolvedToolCall => {
      const rawKey =
        tc.index !== undefined
          ? `idx:${tc.index}`
          : tc.id
            ? (toolAlias.get(tc.id) ?? `id:${tc.id}`)
            : 'default';
      let slot = toolSlots.get(rawKey);
      if (!slot) {
        slot = { id: tc.id ?? '', name: tc.name ?? '', arguments: '' };
        toolSlots.set(rawKey, slot);
      }
      if (tc.id) slot.id = tc.id;
      if (tc.name) slot.name = tc.name;
      if (tc.argumentsDelta) slot.arguments += tc.argumentsDelta;
      if (isRec(raw) && isRec(raw.item)) {
        const itemId = str(raw.item.id);
        if (itemId) toolAlias.set(itemId, rawKey);
      }
      return {
        ...tc,
        id: slot.id,
        name: slot.name,
        arguments: slot.arguments,
      };
    };

    await consume(res, ctx.signal, (chunk) => {
      checkAbort(ctx.signal);
      if (chunk.type === 'error') {
        options.onChunk?.(chunk);
        throw new Error(chunk.error || `[Aura X ${provider}] 流式错误`);
      }
      if (chunk.type === 'done') {
        if (!doneSent) {
          doneSent = true;
          options.onChunk?.(chunk);
        }
        return;
      }
      if (chunk.type === 'text' && chunk.text) {
        accText += chunk.text;
        ctx.update({ content: accText });
      } else if (chunk.type === 'reasoning' && chunk.text) {
        accReasoning += chunk.text;
        options.onReasoning?.(chunk.text, accReasoning);
      } else if (chunk.type === 'tool_call' && chunk.toolCall) {
        const resolved = mergeToolCall(chunk.toolCall, chunk.raw);
        options.onToolCall?.(resolved, chunk.raw);
      }
      options.onChunk?.(chunk);
    });
  };
}

/** 创建 OpenAI 流式适配器（兼容 Chat Completions 与 Responses API SSE） */
export function createOpenAIAdapter(
  options: OpenAIAdapterOptions,
): XChatRequestHandler {
  const mode = options.mode ?? 'chat';
  const headers: Record<string, string> = { Accept: 'text/event-stream' };
  if (options.apiKey) headers.Authorization = `Bearer ${options.apiKey}`;

  return makeAdapter(
    'OpenAI',
    options,
    headers,
    (ctx) => {
      const history = cleanMessages(ctx.messages);
      const base = {
        ...(options.model ? { model: options.model } : {}),
        stream: true,
      };
      if (mode === 'responses') {
        return {
          ...base,
          ...(options.systemPrompt
            ? { instructions: options.systemPrompt }
            : {}),
          input: history,
          ...options.body,
        };
      }
      return {
        ...base,
        messages: options.systemPrompt
          ? [
              { role: 'system' as const, content: options.systemPrompt },
              ...history,
            ]
          : history,
        ...options.body,
      };
    },
    (res, signal, emit) => consumeSSE(res, signal, parseOpenAIChunk, emit),
  );
}

/** 创建 Anthropic Messages 流式适配器 */
export function createAnthropicAdapter(
  options: AnthropicAdapterOptions,
): XChatRequestHandler {
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'anthropic-version': options.anthropicVersion ?? '2023-06-01',
  };
  if (options.apiKey) headers['x-api-key'] = options.apiKey;

  return makeAdapter(
    'Anthropic',
    options,
    headers,
    (ctx) => {
      const sys: string[] = options.systemPrompt ? [options.systemPrompt] : [];
      const msgs: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      for (const m of cleanMessages(ctx.messages)) {
        if (m.role === 'system') {
          if (m.content) sys.push(m.content);
        } else {
          msgs.push({ role: m.role, content: m.content });
        }
      }
      return {
        ...(options.model ? { model: options.model } : {}),
        max_tokens: options.maxTokens ?? 1024,
        stream: true,
        ...(sys.length > 0 ? { system: sys.join('\n\n') } : {}),
        messages: msgs,
        ...options.body,
      };
    },
    (res, signal, emit) => consumeSSE(res, signal, parseAnthropicChunk, emit),
  );
}

/** 创建 Vercel AI SDK 流式适配器（兼容 Data Stream 与 SSE 回退） */
export function createVercelAIAdapter(
  options: VercelAIAdapterOptions,
): XChatRequestHandler {
  const protocol = options.protocol ?? 'auto';
  return makeAdapter(
    'VercelAI',
    options,
    { Accept: 'text/event-stream, text/plain;q=0.9' },
    (ctx) => {
      const history = cleanMessages(ctx.messages);
      return {
        ...(options.model ? { model: options.model } : {}),
        messages: options.systemPrompt
          ? [
              { role: 'system' as const, content: options.systemPrompt },
              ...history,
            ]
          : history,
        ...options.body,
      };
    },
    async (res, signal, emit) => {
      const ct = res.headers.get('Content-Type') ?? '';
      if (
        protocol === 'sse' ||
        (protocol === 'auto' && ct.includes('text/event-stream'))
      ) {
        await consumeSSE(res, signal, parseVercelSSEEvent, emit);
        return;
      }

      const reader = (await getStream(res)).getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';

      const handleLine = (line: string): boolean => {
        checkAbort(signal);
        const chunk = parseVercelDataStreamLine(line);
        if (chunk) {
          emit(chunk);
          return chunk.type === 'done';
        }
        if (protocol === 'auto' && line.startsWith('data:')) {
          for (const item of parseVercelSSEEvent({
            event: 'message',
            data: line.slice(5).trimStart(),
          })) {
            emit(item);
            if (item.type === 'done') return true;
          }
        }
        return false;
      };

      try {
        while (true) {
          checkAbort(signal);
          const { done, value } = await reader.read();
          if (done) break;
          buf = (buf + decoder.decode(value, { stream: true })).replace(
            /^\uFEFF/,
            '',
          );
          let nl = buf.indexOf('\n');
          while (nl !== -1) {
            const line = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (handleLine(line)) return;
            nl = buf.indexOf('\n');
          }
        }
        buf += decoder.decode();
        if (buf) handleLine(buf);
      } finally {
        reader.releaseLock();
      }
    },
  );
}
