import React, { useMemo, useState } from 'react';
import { Button, Tag } from '@aura-react-comp/design';
import {
  Bubble,
  Sender,
  Think,
  ToolCallCard,
  useAgent,
  type AgentToolDefinition,
} from '@aura-react-comp/x';

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });

export default () => {
  const [input, setInput] = useState('');

  const tools = useMemo<AgentToolDefinition[]>(
    () => [
      {
        name: 'scan_tokens',
        description: '扫描当前主题令牌（只读，自动执行）',
        execute: async (args, { signal }) => {
          await sleep(320, signal);
          return {
            palette: args.palette ?? 'violet',
            tokenCount: 42,
            missing: [],
          };
        },
      },
      {
        name: 'write_theme_file',
        description: '写入自定义主题覆写文件（需人工审批）',
        requiresApproval: true,
        execute: async (args, { signal }) => {
          await sleep(420, signal);
          return {
            written: true,
            file: String(args.file ?? 'aura-theme.css'),
          };
        },
      },
    ],
    [],
  );

  const {
    messages,
    status,
    loading,
    pendingApprovals,
    send,
    approveToolCall,
    rejectToolCall,
    stop,
    reset,
  } = useAgent({
    tools,
    onModelStep: async ({
      messages: history,
      step,
      signal,
      emitReasoning,
      emitText,
      emitToolCall,
    }) => {
      const lastAssistant = history[history.length - 1];
      const calls = lastAssistant?.toolCalls ?? [];

      if (step === 1) {
        emitReasoning('第 1 步：先扫描现有令牌，再判断是否需要写入覆盖文件。');
        await sleep(220, signal);
        emitToolCall({
          name: 'scan_tokens',
          arguments: { palette: 'violet' },
        });
        return;
      }

      if (step === 2) {
        emitReasoning('\n第 2 步：令牌扫描完成，准备发起需审批的写入操作。');
        await sleep(220, signal);
        emitText(
          '已完成令牌扫描，准备写入主题覆盖文件，请审批以下工具调用：\n',
        );
        emitToolCall({
          name: 'write_theme_file',
          arguments: { file: 'src/styles/aura-theme.css', palette: 'violet' },
        });
        return;
      }

      const writeCall = calls.find((c) => c.name === 'write_theme_file');
      await sleep(180, signal);
      if (writeCall?.status === 'success') {
        emitText('\n主题覆盖文件已写入成功，现在可以直接在入口文件引入。');
      } else {
        emitText(
          `\n已收到拒绝决策（${writeCall?.error ?? '未执行'}），未对本地文件做出修改。`,
        );
      }
    },
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxWidth: 680,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Tag variant={status === 'awaiting-approval' ? 'warning' : 'primary'}>
          状态：{status}
        </Tag>
        {pendingApprovals.length > 0 ? (
          <Tag variant="warning">待审批：{pendingApprovals.length}</Tag>
        ) : null}
        <Button size="sm" onClick={reset}>
          重置会话
        </Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            {msg.reasoning ? (
              <Think
                content={msg.reasoning}
                thinking={msg.status === 'streaming' && loading}
              />
            ) : null}
            <Bubble
              role={msg.role}
              content={
                msg.content || (msg.status === 'loading' ? '思考中…' : '')
              }
              loading={msg.status === 'loading'}
            />
            {msg.toolCalls?.map((tc) => (
              <ToolCallCard
                key={tc.id}
                name={tc.name}
                status={tc.status}
                args={tc.arguments}
                result={tc.result}
                error={tc.error}
                duration={tc.duration}
                onApprove={
                  tc.status === 'awaiting-approval'
                    ? () => void approveToolCall(tc.id)
                    : undefined
                }
                onReject={
                  tc.status === 'awaiting-approval'
                    ? () => rejectToolCall(tc.id, '本次仅做预览，不写入文件')
                    : undefined
                }
              />
            ))}
          </div>
        ))}
      </div>

      <Sender
        value={input}
        onChange={setInput}
        loading={loading}
        placeholder="输入任意需求，体验多步工具自动执行与人工审批闭环"
        onSubmit={(text) => {
          setInput('');
          send(text);
        }}
        onCancel={stop}
      />
    </div>
  );
};
