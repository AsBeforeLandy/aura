import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useXChat, type XChatRequestContext } from '../use-x-chat';
import {
  createAnthropicAdapter,
  createOpenAIAdapter,
  createVercelAIAdapter,
  parseAnthropicStreamEvent,
  parseOpenAIStreamEvent,
  parseVercelDataStreamLine,
  parseVercelSSEEvent,
  type AgentStreamEvent,
  type XChatAdapterChunk,
} from './index';

/** 将多段字符串拼装为分片 ReadableStream，便于模拟真实流式传输 */
function byteStream(...chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const text of chunks) {
        controller.enqueue(encoder.encode(text));
      }
      controller.close();
    },
  });
}

function createMockContext(
  overrides: Partial<XChatRequestContext> = {},
): XChatRequestContext {
  const controller = new AbortController();
  return {
    message: '你好',
    messages: [
      { id: '1', role: 'user', content: '你好' },
      { id: '2', role: 'assistant', content: '', status: 'loading' },
    ],
    signal: controller.signal,
    update: vi.fn(),
    ...overrides,
  };
}

describe('纯解析函数单测', () => {
  it('parseOpenAIStreamEvent：兼容 Chat Completions（content / reasoning / tool_calls / [DONE]）', () => {
    expect(
      parseOpenAIStreamEvent({
        event: 'message',
        data: JSON.stringify({
          choices: [
            {
              delta: {
                reasoning_content: '思考中',
                content: '答案',
                tool_calls: [
                  {
                    index: 0,
                    id: 'call_1',
                    function: { name: 'search', arguments: '{"q":"aura"}' },
                  },
                ],
              },
            },
          ],
        }),
      }),
    ).toEqual([
      expect.objectContaining({ type: 'reasoning', text: '思考中' }),
      expect.objectContaining({ type: 'text', text: '答案' }),
      expect.objectContaining({
        type: 'tool_call',
        toolCall: {
          index: 0,
          id: 'call_1',
          name: 'search',
          argumentsDelta: '{"q":"aura"}',
        },
      }),
    ]);

    expect(
      parseOpenAIStreamEvent({ event: 'message', data: '[DONE]' }),
    ).toEqual([{ type: 'done', raw: '[DONE]' }]);
  });

  it('parseOpenAIStreamEvent：兼容 Responses API 与错误/异常帧', () => {
    expect(
      parseOpenAIStreamEvent({
        event: 'response.output_text.delta',
        data: JSON.stringify({
          type: 'response.output_text.delta',
          delta: 'Responses文本',
        }),
      }),
    ).toEqual([
      expect.objectContaining({ type: 'text', text: 'Responses文本' }),
    ]);

    expect(
      parseOpenAIStreamEvent({
        event: 'response.reasoning_summary_text.delta',
        data: JSON.stringify({
          type: 'response.reasoning_summary_text.delta',
          delta: '推理摘要',
        }),
      }),
    ).toEqual([
      expect.objectContaining({ type: 'reasoning', text: '推理摘要' }),
    ]);

    expect(
      parseOpenAIStreamEvent({
        event: 'response.output_item.added',
        data: JSON.stringify({
          type: 'response.output_item.added',
          item: {
            type: 'function_call',
            call_id: 'fc_1',
            name: 'get_weather',
            arguments: '',
          },
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 'fc_1', name: 'get_weather', argumentsDelta: '' },
      }),
    ]);

    expect(
      parseOpenAIStreamEvent({
        event: 'response.function_call_arguments.delta',
        data: JSON.stringify({
          type: 'response.function_call_arguments.delta',
          item_id: 'fc_1',
          delta: '{"city":"上海"}',
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: {
          id: 'fc_1',
          name: undefined,
          argumentsDelta: '{"city":"上海"}',
        },
      }),
    ]);

    expect(
      parseOpenAIStreamEvent({
        event: 'response.completed',
        data: JSON.stringify({ type: 'response.completed' }),
      }),
    ).toEqual([expect.objectContaining({ type: 'done' })]);

    expect(
      parseOpenAIStreamEvent({
        event: 'error',
        data: JSON.stringify({
          error: { message: 'Rate limit exceeded' },
        }),
      }),
    ).toEqual([
      expect.objectContaining({ type: 'error', error: 'Rate limit exceeded' }),
    ]);

    // 异常：空数据与畸形 JSON 宽容跳过
    expect(parseOpenAIStreamEvent({ event: 'message', data: '   ' })).toEqual(
      [],
    );
    expect(
      parseOpenAIStreamEvent({ event: 'message', data: '{not-json' }),
    ).toEqual([]);
  });

  it('parseAnthropicStreamEvent：支持 text_delta / thinking_delta / tool_use / input_json_delta / message_stop / error', () => {
    expect(
      parseAnthropicStreamEvent({
        event: 'content_block_delta',
        data: JSON.stringify({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'thinking_delta', thinking: '先推理' },
        }),
      }),
    ).toEqual([expect.objectContaining({ type: 'reasoning', text: '先推理' })]);

    expect(
      parseAnthropicStreamEvent({
        event: 'content_block_delta',
        data: JSON.stringify({
          type: 'content_block_delta',
          index: 1,
          delta: { type: 'text_delta', text: '再作答' },
        }),
      }),
    ).toEqual([expect.objectContaining({ type: 'text', text: '再作答' })]);

    expect(
      parseAnthropicStreamEvent({
        event: 'content_block_start',
        data: JSON.stringify({
          type: 'content_block_start',
          index: 2,
          content_block: { type: 'tool_use', id: 'toolu_1', name: 'read_file' },
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { index: 2, id: 'toolu_1', name: 'read_file' },
      }),
    ]);

    expect(
      parseAnthropicStreamEvent({
        event: 'content_block_delta',
        data: JSON.stringify({
          type: 'content_block_delta',
          index: 2,
          delta: { type: 'input_json_delta', partial_json: '{"path":"a.ts"}' },
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { index: 2, argumentsDelta: '{"path":"a.ts"}' },
      }),
    ]);

    expect(
      parseAnthropicStreamEvent({
        event: 'message_stop',
        data: JSON.stringify({ type: 'message_stop' }),
      }),
    ).toEqual([expect.objectContaining({ type: 'done' })]);

    expect(
      parseAnthropicStreamEvent({
        event: 'error',
        data: JSON.stringify({
          type: 'error',
          error: { type: 'overloaded_error', message: 'Overloaded' },
        }),
      }),
    ).toEqual([
      expect.objectContaining({ type: 'error', error: 'Overloaded' }),
    ]);

    // 边界：ping / 空帧 / 畸形 JSON 忽略
    expect(
      parseAnthropicStreamEvent({
        event: 'ping',
        data: JSON.stringify({ type: 'ping' }),
      }),
    ).toEqual([]);
    expect(parseAnthropicStreamEvent({ event: 'message', data: '' })).toEqual(
      [],
    );
    expect(
      parseAnthropicStreamEvent({ event: 'message', data: 'bad' }),
    ).toEqual([]);
  });

  it('parseVercelDataStreamLine & parseVercelSSEEvent：支持 Data Stream 与 SSE 回退', () => {
    expect(parseVercelDataStreamLine('0:"你好"\r')).toEqual({
      type: 'text',
      text: '你好',
      raw: '你好',
    });
    expect(parseVercelDataStreamLine('g:"思考中"')).toEqual({
      type: 'reasoning',
      text: '思考中',
      raw: '思考中',
    });
    expect(parseVercelDataStreamLine('3:"服务异常"')).toEqual({
      type: 'error',
      error: '服务异常',
      raw: '服务异常',
    });
    expect(
      parseVercelDataStreamLine(
        '9:{"toolCallId":"tc1","toolName":"calc","args":{"x":1}}',
      ),
    ).toEqual(
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 'tc1', name: 'calc', argumentsDelta: '{"x":1}' },
      }),
    );
    expect(
      parseVercelDataStreamLine('b:{"toolCallId":"tc2","toolName":"search"}'),
    ).toEqual(
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 'tc2', name: 'search' },
      }),
    );
    expect(
      parseVercelDataStreamLine(
        'c:{"toolCallId":"tc2","argsTextDelta":"{\\"q\\":\\"x\\"}"}',
      ),
    ).toEqual(
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 'tc2', argumentsDelta: '{"q":"x"}' },
      }),
    );
    expect(parseVercelDataStreamLine('e:{"finishReason":"stop"}')).toEqual(
      expect.objectContaining({ type: 'done' }),
    );
    expect(parseVercelDataStreamLine('d:{"finishReason":"stop"}')).toEqual(
      expect.objectContaining({ type: 'done' }),
    );

    // 边界与异常
    expect(parseVercelDataStreamLine('')).toBeNull();
    expect(parseVercelDataStreamLine('no-colon')).toBeNull();
    expect(parseVercelDataStreamLine('0:invalid-json')).toBeNull();
    expect(parseVercelDataStreamLine('2:[{"meta":1}]')).toBeNull();

    // SSE 回退
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({ type: 'text-delta', delta: '流式字' }),
      }),
    ).toEqual([expect.objectContaining({ type: 'text', text: '流式字' })]);
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({ type: 'reasoning-delta', delta: '推理字' }),
      }),
    ).toEqual([expect.objectContaining({ type: 'reasoning', text: '推理字' })]);
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({ type: 'error', errorText: '失败' }),
      }),
    ).toEqual([expect.objectContaining({ type: 'error', error: '失败' })]);
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({
          type: 'tool-input-start',
          toolCallId: 't1',
          toolName: 'run',
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 't1', name: 'run' },
      }),
    ]);
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({
          type: 'tool-input-delta',
          toolCallId: 't1',
          inputTextDelta: '{"a":1}',
        }),
      }),
    ).toEqual([
      expect.objectContaining({
        type: 'tool_call',
        toolCall: { id: 't1', argumentsDelta: '{"a":1}' },
      }),
    ]);
    expect(
      parseVercelSSEEvent({
        event: 'message',
        data: JSON.stringify({ choices: [{ delta: { content: '兼容OAI' } }] }),
      }),
    ).toEqual([expect.objectContaining({ type: 'text', text: '兼容OAI' })]);
    expect(
      parseVercelSSEEvent({ event: 'message', data: '纯文本增量' }),
    ).toEqual([{ type: 'text', text: '纯文本增量', raw: '纯文本增量' }]);
  });

  it('AgentStreamEvent 字符串重载：解析 OpenAI / Anthropic tool_calls 增量事件', () => {
    const oaiChat: AgentStreamEvent[] = parseOpenAIStreamEvent(
      JSON.stringify({
        choices: [
          {
            delta: {
              reasoning_content: '思考',
              content: '答复',
              tool_calls: [
                {
                  index: 0,
                  id: 'call_oai_1',
                  function: { name: 'search', arguments: '{"q":"aura"}' },
                },
              ],
            },
          },
        ],
      }),
    );
    expect(oaiChat).toEqual([
      { type: 'reasoning', delta: '思考' },
      { type: 'text', delta: '答复' },
      {
        type: 'tool-call',
        index: 0,
        id: 'call_oai_1',
        name: 'search',
        argsDelta: '{"q":"aura"}',
        arguments: { q: 'aura' },
      },
    ]);

    const oaiResponses = parseOpenAIStreamEvent(
      JSON.stringify({
        type: 'response.function_call_arguments.delta',
        item_id: 'fc_2',
        delta: '{"city":',
      }),
    );
    expect(oaiResponses).toEqual([
      {
        type: 'tool-call',
        id: 'fc_2',
        name: '',
        argsDelta: '{"city":',
      },
    ]);

    const anthropicStart = parseAnthropicStreamEvent(
      'content_block_start',
      JSON.stringify({
        type: 'content_block_start',
        index: 1,
        content_block: {
          type: 'tool_use',
          id: 'toolu_9',
          name: 'read_file',
          input: { path: 'README.md' },
        },
      }),
    );
    expect(anthropicStart).toEqual([
      {
        type: 'tool-call',
        index: 1,
        id: 'toolu_9',
        name: 'read_file',
        arguments: { path: 'README.md' },
      },
    ]);

    const anthropicDelta = parseAnthropicStreamEvent(
      'content_block_delta',
      JSON.stringify({
        type: 'content_block_delta',
        index: 1,
        delta: { type: 'input_json_delta', partial_json: '{"a":1}' },
      }),
    );
    expect(anthropicDelta).toEqual([
      {
        type: 'tool-call',
        index: 1,
        id: '1',
        name: '',
        argsDelta: '{"a":1}',
        arguments: { a: 1 },
      },
    ]);
  });
});

describe('createOpenAIAdapter', () => {
  it('正常：Chat Completions SSE 直连 useXChat，自动过滤占位消息与 [DONE]', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        byteStream(
          'data: {"choices":[{"delta":{"reasoning_content":"想"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"你"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"好"}}]}\n\n',
          'data: [DONE]\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const onReasoning = vi.fn();
    const onChunk = vi.fn();

    const onRequest = createOpenAIAdapter({
      url: '/api/openai',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test',
      systemPrompt: '你是助手',
      headers: () => ({ 'X-Custom': 'yes' }),
      body: { temperature: 0.2 },
      fetch: fetchMock as unknown as typeof fetch,
      onReasoning,
      onChunk,
    });

    const { result } = renderHook(() => useXChat({ onRequest }));
    act(() => result.current.send('测试问题'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: '你好',
      status: 'success',
    });
    expect(onReasoning).toHaveBeenCalledWith('想', '想');

    // 验证请求头与清洗后的请求体（不含末尾空 assistant 占位）
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('/api/openai');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer sk-test',
    );
    expect((init.headers as Record<string, string>)['X-Custom']).toBe('yes');
    const parsedBody = JSON.parse(init.body as string);
    expect(parsedBody).toEqual({
      model: 'gpt-4o-mini',
      stream: true,
      temperature: 0.2,
      messages: [
        { role: 'system', content: '你是助手' },
        { role: 'user', content: '测试问题' },
      ],
    });
  });

  it('正常：Responses API 模式支持 transformRequest 与工具调用回调', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        byteStream(
          'event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"OK"}\n\n',
          'event: response.function_call_arguments.delta\ndata: {"type":"response.function_call_arguments.delta","call_id":"c1","delta":"{}"}\n\n',
          'event: response.completed\ndata: {"type":"response.completed"}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const onToolCall = vi.fn();
    const update = vi.fn();

    const handler = createOpenAIAdapter({
      url: '/api/responses',
      mode: 'responses',
      model: 'gpt-4.1',
      systemPrompt: '简明回答',
      fetch: fetchMock as unknown as typeof fetch,
      onToolCall,
    });

    await handler(createMockContext({ update }));
    expect(update).toHaveBeenCalledWith({ content: 'OK' });
    expect(onToolCall).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c1', argumentsDelta: '{}' }),
      expect.any(Object),
    );
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string,
    );
    expect(body.instructions).toBe('简明回答');
    expect(body.input).toEqual([{ role: 'user', content: '你好' }]);

    // 自定义 transformRequest（含字符串体）
    const customHandler = createOpenAIAdapter({
      url: '/api/custom',
      transformRequest: (ctx) => JSON.stringify({ q: ctx.message }),
      fetch: fetchMock as unknown as typeof fetch,
    });
    await customHandler(createMockContext());
    expect(
      (fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body,
    ).toBe('{"q":"你好"}');
  });

  it('异常：非 2xx 状态码抛出明确错误，流内 error 触发 useXChat error 态', async () => {
    const errorFetch = vi.fn(
      async () =>
        new Response('Invalid API key', {
          status: 401,
          statusText: 'Unauthorized',
        }),
    );
    const onError = vi.fn();
    const onRequest = createOpenAIAdapter({
      url: '/api/openai',
      fetch: errorFetch as unknown as typeof fetch,
    });

    const { result } = renderHook(() => useXChat({ onRequest, onError }));
    act(() => result.current.send('hi'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.messages.at(-1)?.status).toBe('error');
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('401'),
      }),
    );
    expect(onError.mock.calls[0][0].message).toContain('Invalid API key');
  });

  it('边界：signal 中止透传，stop() 保留已生成部分且不报错', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const signal = init?.signal;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(
              'data: {"choices":[{"delta":{"content":"已生成"}}]}\n\n',
            ),
          );
          signal?.addEventListener('abort', () => {
            controller.error(
              signal.reason ?? new DOMException('Aborted', 'AbortError'),
            );
          });
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream' },
      });
    });

    const onError = vi.fn();
    const onRequest = createOpenAIAdapter({
      url: '/api/openai',
      fetch: fetchMock as unknown as typeof fetch,
    });

    const { result } = renderHook(() => useXChat({ onRequest, onError }));
    act(() => result.current.send('长回答'));
    await waitFor(() =>
      expect(result.current.messages.at(-1)?.content).toBe('已生成'),
    );

    act(() => result.current.stop());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.messages.at(-1)).toMatchObject({
      content: '已生成',
      status: 'success',
    });
    expect(onError).not.toHaveBeenCalled();
  });
});

describe('createAnthropicAdapter', () => {
  it('正常：提取顶层 system、解析 thinking_delta 与 text_delta 并响应 message_stop', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        byteStream(
          'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"步骤一"}}\n\n',
          'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"Claude 回复"}}\n\n',
          'event: message_stop\ndata: {"type":"message_stop"}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const chunks: XChatAdapterChunk[] = [];
    const onRequest = createAnthropicAdapter({
      url: '/api/anthropic',
      model: 'claude-sonnet-4-20250514',
      apiKey: 'ant-key',
      maxTokens: 2048,
      systemPrompt: '顶层系统设定',
      fetch: fetchMock as unknown as typeof fetch,
      onChunk: (c) => chunks.push(c),
    });

    const update = vi.fn();
    await onRequest(
      createMockContext({
        messages: [
          { id: 's', role: 'system', content: '补充设定' },
          { id: 'u', role: 'user', content: '你好' },
          { id: 'a', role: 'assistant', content: '', status: 'loading' },
        ],
        update,
      }),
    );

    expect(update).toHaveBeenCalledWith({ content: 'Claude 回复' });
    expect(chunks.map((c) => c.type)).toEqual(['reasoning', 'text', 'done']);

    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect((init.headers as Record<string, string>)['x-api-key']).toBe(
      'ant-key',
    );
    expect((init.headers as Record<string, string>)['anthropic-version']).toBe(
      '2023-06-01',
    );
    const body = JSON.parse(init.body as string);
    expect(body.system).toBe('顶层系统设定\n\n补充设定');
    expect(body.max_tokens).toBe(2048);
    expect(body.messages).toEqual([{ role: 'user', content: '你好' }]);
  });

  it('异常：Anthropic 流内 error 事件抛出错误', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        byteStream(
          'event: error\ndata: {"type":"error","error":{"message":"Quota exceeded"}}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const onRequest = createAnthropicAdapter({
      url: '/api/anthropic',
      fetch: fetchMock as unknown as typeof fetch,
    });

    await expect(onRequest(createMockContext())).rejects.toThrow(
      'Quota exceeded',
    );
  });

  it('正常：OpenAI 与 Anthropic 适配器按分片归并 tool_calls 参数并触发 onToolCall', async () => {
    const oaiEvents: Array<{ id: string; name: string; arguments: string }> =
      [];
    const oaiFetch = vi.fn(async () => {
      return new Response(
        byteStream(
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","function":{"name":"lookup","arguments":"{\\"q\\":"}}]}}]}\n\n',
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"aura\\"}"}}]}}]}\n\n',
          'data: [DONE]\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const oaiHandler = createOpenAIAdapter({
      url: '/api/openai',
      fetch: oaiFetch as unknown as typeof fetch,
      onToolCall: (ev: { id: string; name: string; arguments: string }) => {
        oaiEvents.push({ id: ev.id, name: ev.name, arguments: ev.arguments });
      },
    });
    await oaiHandler(createMockContext());
    expect(oaiEvents).toEqual([
      { id: 'call_1', name: 'lookup', arguments: '{"q":' },
      { id: 'call_1', name: 'lookup', arguments: '{"q":"aura"}' },
    ]);

    const antEvents: Array<{ id: string; name: string; arguments: string }> =
      [];
    const antFetch = vi.fn(async () => {
      return new Response(
        byteStream(
          'event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"tool_use","id":"toolu_1","name":"write_file"}}\n\n',
          'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"{\\"file\\":"}}\n\n',
          'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"\\"a.css\\"}"}}\n\n',
          'event: message_stop\ndata: {"type":"message_stop"}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const antHandler = createAnthropicAdapter({
      url: '/api/anthropic',
      fetch: antFetch as unknown as typeof fetch,
      onToolCall: (ev: { id: string; name: string; arguments: string }) => {
        antEvents.push({ id: ev.id, name: ev.name, arguments: ev.arguments });
      },
    });
    await antHandler(createMockContext());
    expect(antEvents.at(-1)).toEqual({
      id: 'toolu_1',
      name: 'write_file',
      arguments: '{"file":"a.css"}',
    });
  });
});

describe('createVercelAIAdapter', () => {
  it('正常：Data Stream 跨分片解析 0: / g: / d: 并正确累积文本', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        byteStream(
          'g:"先分析"\n0:"Ver',
          'cel "\n0:"AI"\nd:{"finishReason":"stop"}\n',
        ),
        { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
      );
    });
    const onReasoning = vi.fn();
    const update = vi.fn();

    const onRequest = createVercelAIAdapter({
      url: '/api/vercel',
      fetch: fetchMock as unknown as typeof fetch,
      onReasoning,
    });

    await onRequest(createMockContext({ update }));
    expect(onReasoning).toHaveBeenCalledWith('先分析', '先分析');
    expect(update).toHaveBeenLastCalledWith({ content: 'Vercel AI' });
  });

  it('正常：SSE 响应头触发纯 SSE 回退（兼容 v5 UI Message Stream 与无 body 响应）', async () => {
    const sseFetch = vi.fn(async () => {
      return new Response(
        byteStream(
          'data: {"type":"text-delta","delta":"SSE回退"}\n\n',
          'data: {"type":"finish"}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    });
    const update = vi.fn();
    const handler = createVercelAIAdapter({
      url: '/api/vercel-sse',
      fetch: sseFetch as unknown as typeof fetch,
    });
    await handler(createMockContext({ update }));
    expect(update).toHaveBeenCalledWith({ content: 'SSE回退' });

    // auto 模式下 text/plain 中出现 data: SSE 行也能兼容回退
    const fallbackFetch = vi.fn(async () => {
      return new Response(byteStream('data: 行级回退\n', 'data: [DONE]\n'), {
        headers: { 'Content-Type': 'text/plain' },
      });
    });
    const update2 = vi.fn();
    const handler2 = createVercelAIAdapter({
      url: '/api/vercel-fallback',
      fetch: fallbackFetch as unknown as typeof fetch,
    });
    await handler2(createMockContext({ update: update2 }));
    expect(update2).toHaveBeenCalledWith({ content: '行级回退' });
  });

  it('异常：Data Stream 3: 错误帧与非 2xx 响应均抛出明确错误', async () => {
    const streamErrFetch = vi.fn(async () => {
      return new Response(byteStream('3:"模型超时"\n'), {
        headers: { 'Content-Type': 'text/plain' },
      });
    });
    const handler = createVercelAIAdapter({
      url: '/api/vercel',
      fetch: streamErrFetch as unknown as typeof fetch,
    });
    await expect(handler(createMockContext())).rejects.toThrow('模型超时');

    const httpErrFetch = vi.fn(
      async () => new Response('', { status: 503, statusText: 'Unavailable' }),
    );
    const handler503 = createVercelAIAdapter({
      url: '/api/vercel',
      fetch: httpErrFetch as unknown as typeof fetch,
    });
    await expect(handler503(createMockContext())).rejects.toThrow('503');

    // 边界：无 response.body 时的 response.text() 兜底 + 静态 headers + systemPrompt + protocol='sse'
    const noBodyFetch = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'Content-Type': 'text/plain' }),
          body: null,
          text: async () => '0:"兜底文本"\nd:{"finishReason":"stop"}\n',
        }) as unknown as Response,
    );
    const updateNoBody = vi.fn();
    const fallbackHandler = createVercelAIAdapter({
      url: '/api/vercel',
      model: 'gpt-4o-mini',
      systemPrompt: '系统提示',
      headers: { 'X-Static': '1' },
      fetch: noBodyFetch as unknown as typeof fetch,
    });
    await fallbackHandler(createMockContext({ update: updateNoBody }));
    expect(updateNoBody).toHaveBeenCalledWith({ content: '兜底文本' });

    // 边界：预先 aborted 的 signal 直接抛 AbortError 且不触发 fetch
    const abortedController = new AbortController();
    abortedController.abort(new DOMException('Aborted', 'AbortError'));
    const unusedFetch = vi.fn();
    const abortedHandler = createVercelAIAdapter({
      url: '/api/vercel',
      protocol: 'sse',
      fetch: unusedFetch as unknown as typeof fetch,
    });
    await expect(
      abortedHandler(createMockContext({ signal: abortedController.signal })),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(unusedFetch).not.toHaveBeenCalled();
  });
});
