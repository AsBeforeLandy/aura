import React, { useMemo, useState } from 'react';
import { Button } from '@aura-react-comp/design';
import {
  Bubble,
  Think,
  createAnthropicAdapter,
  createOpenAIAdapter,
  createVercelAIAdapter,
  useXChat,
} from '@aura-react-comp/x';

type ProviderKey = 'openai' | 'anthropic' | 'vercel';

/** 构造逐帧产出的模拟流，便于在无后端环境下体验真实协议解析效果 */
function createMockFetch(provider: ProviderKey): typeof fetch {
  return async (_input, init) => {
    const signal = init?.signal;
    const frames: string[] =
      provider === 'openai'
        ? [
            'data: {"choices":[{"delta":{"reasoning_content":"先梳理 OpenAI SSE 字段映射，"}}]}\n\n',
            'data: {"choices":[{"delta":{"reasoning_content":"再按增量更新消息。"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"已通过 **OpenAI** 适配器完成流式解析，"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"自动兼容 Chat Completions 与 Responses API。"}}]}\n\n',
            'data: [DONE]\n\n',
          ]
        : provider === 'anthropic'
          ? [
              'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"解析 Anthropic thinking_delta 块…"}}\n\n',
              'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"已通过 **Anthropic Messages** 适配器完成流式解析，"}}\n\n',
              'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"支持 text_delta、thinking_delta 与 message_stop。"}}\n\n',
              'event: message_stop\ndata: {"type":"message_stop"}\n\n',
            ]
          : [
              'g:"解析 Vercel AI Data Stream g: 思考帧…"\n',
              '0:"已通过 **Vercel AI SDK** 适配器完成流式解析，"\n',
              '0:"支持 Data Stream 协议与纯 SSE 自动回退。"\n',
              'd:{"finishReason":"stop"}\n',
            ];

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const frame of frames) {
          if (signal?.aborted) {
            controller.error(
              signal.reason ?? new DOMException('Aborted', 'AbortError'),
            );
            return;
          }
          controller.enqueue(encoder.encode(frame));
          await new Promise((resolve) => setTimeout(resolve, 140));
        }
        controller.close();
      },
    });

    const contentType =
      provider === 'vercel'
        ? 'text/plain; charset=utf-8'
        : 'text/event-stream; charset=utf-8';

    return new Response(stream, {
      status: 200,
      headers: { 'Content-Type': contentType },
    });
  };
}

/** 演示通过三种流式适配器直接驱动 useXChat 与 Think。 */
export default () => {
  const [provider, setProvider] = useState<ProviderKey>('openai');
  const [reasoning, setReasoning] = useState('');

  const onRequest = useMemo(() => {
    const mockFetch = createMockFetch(provider);
    if (provider === 'openai') {
      return createOpenAIAdapter({
        url: '/api/openai/chat',
        model: 'gpt-4o-mini',
        fetch: mockFetch,
        onReasoning: (_delta, acc) => setReasoning(acc),
      });
    }
    if (provider === 'anthropic') {
      return createAnthropicAdapter({
        url: '/api/anthropic/messages',
        model: 'claude-sonnet-4-20250514',
        fetch: mockFetch,
        onReasoning: (_delta, acc) => setReasoning(acc),
      });
    }
    return createVercelAIAdapter({
      url: '/api/vercel/chat',
      fetch: mockFetch,
      onReasoning: (_delta, acc) => setReasoning(acc),
    });
  }, [provider]);

  const { messages, loading, send, stop, clear } = useXChat({ onRequest });

  const handleSend = () => {
    setReasoning('');
    send(`用 ${provider} 协议演示一次流式回复`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxWidth: 640,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {(
          [
            ['openai', 'OpenAI SSE'],
            ['anthropic', 'Anthropic Messages'],
            ['vercel', 'Vercel AI Data Stream'],
          ] as const
        ).map(([key, label]) => (
          <Button
            key={key}
            variant={provider === key ? 'primary' : 'default'}
            size="sm"
            disabled={loading}
            onClick={() => {
              setProvider(key);
              setReasoning('');
              clear();
            }}
          >
            {label}
          </Button>
        ))}
      </div>

      {reasoning ? (
        <Think content={reasoning} thinking={loading} defaultExpanded />
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {messages.map((msg) => (
          <Bubble
            key={msg.id}
            role={msg.role === 'user' ? 'user' : 'assistant'}
            content={msg.content || '正在连接流式通道…'}
            loading={msg.status === 'loading' && !msg.content}
          />
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <Button variant="primary" disabled={loading} onClick={handleSend}>
          发送测试请求
        </Button>
        <Button disabled={!loading} onClick={stop}>
          停止
        </Button>
        <Button
          onClick={() => {
            setReasoning('');
            clear();
          }}
        >
          清空
        </Button>
      </div>
    </div>
  );
};
