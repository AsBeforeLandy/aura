import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAgent, type AgentMessage, type AgentToolDefinition } from './index';

describe('useAgent', () => {
  it('正常：单轮纯文本与推理增量流式输出，完成后收敛为 done / idle', async () => {
    const { result } = renderHook(() =>
      useAgent({
        onModelStep: async ({ emitReasoning, emitText }) => {
          emitReasoning('先分析问题');
          emitText('你好，');
          emitText('我是 Aura Agent。');
        },
      }),
    );

    expect(result.current.status).toBe('idle');
    expect(result.current.loading).toBe(false);

    act(() => {
      result.current.send('介绍一下你自己');
    });

    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.loading).toBe(false);
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[0]).toMatchObject({
      role: 'user',
      content: '介绍一下你自己',
      status: 'done',
    });
    expect(result.current.messages[1]).toMatchObject({
      role: 'assistant',
      reasoning: '先分析问题',
      content: '你好，我是 Aura Agent。',
      status: 'done',
    });
  });

  it('正常：无需审批的工具自动执行并将结果回传下一步模型推理', async () => {
    const executeWeather = vi.fn(async (args: Record<string, unknown>) => ({
      city: args.city,
      temp: 24,
    }));
    const stepsSeen: number[] = [];

    const tools: AgentToolDefinition[] = [
      {
        name: 'get_weather',
        description: '查询天气',
        execute: executeWeather,
      },
    ];

    const { result } = renderHook(() =>
      useAgent({
        tools,
        onModelStep: async ({ messages, step, emitText, emitToolCall }) => {
          stepsSeen.push(step);
          if (step === 1) {
            emitText('正在查询天气…');
            emitToolCall({
              id: 'call-weather-1',
              name: 'get_weather',
              arguments: { city: '上海' },
            });
            return;
          }
          const last = messages[messages.length - 1];
          const toolRes = last.toolCalls?.[0]?.result as
            { city: string; temp: number } | undefined;
          emitText(` ${toolRes?.city}当前 ${toolRes?.temp}°C。`);
        },
      }),
    );

    act(() => result.current.send('上海天气如何'));

    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(stepsSeen).toEqual([1, 2]);
    expect(executeWeather).toHaveBeenCalledTimes(1);
    expect(executeWeather).toHaveBeenCalledWith(
      { city: '上海' },
      expect.objectContaining({ callId: 'call-weather-1' }),
    );

    const assistant = result.current.messages[1];
    expect(assistant.status).toBe('done');
    expect(assistant.content).toBe('正在查询天气… 上海当前 24°C。');
    expect(assistant.toolCalls?.[0]).toMatchObject({
      id: 'call-weather-1',
      name: 'get_weather',
      status: 'success',
      result: { city: '上海', temp: 24 },
    });
    expect(typeof assistant.toolCalls?.[0]?.duration).toBe('number');
  });

  it('正常：requiresApproval 暂停等待审批，approveToolCall 后自动续跑下一步推理', async () => {
    const writeTool = vi.fn(async (args: Record<string, unknown>) => ({
      saved: true,
      path: args.path,
    }));
    const readTool = vi.fn(async () => ({ ok: true }));

    const { result } = renderHook(() =>
      useAgent({
        tools: [
          { name: 'read_cfg', execute: readTool },
          {
            name: 'write_file',
            requiresApproval: true,
            execute: writeTool,
          },
        ],
        onModelStep: async ({ messages, step, emitText, emitToolCall }) => {
          if (step === 1) {
            // 混合一个自动工具和一个需审批工具
            emitToolCall({ id: 'c-read', name: 'read_cfg', arguments: {} });
            emitToolCall({
              id: 'c-write-1',
              name: 'write_file',
              arguments: { path: 'a.css' },
            });
            emitToolCall({
              id: 'c-write-2',
              name: 'write_file',
              arguments: { path: 'b.css' },
            });
            return;
          }
          const last = messages[messages.length - 1];
          const okCount =
            last.toolCalls?.filter((t) => t.status === 'success').length ?? 0;
          emitText(`全部完成，共成功执行 ${okCount} 个工具。`);
        },
      }),
    );

    act(() => result.current.send('更新样式文件'));

    await waitFor(() =>
      expect(result.current.status).toBe('awaiting-approval'),
    );
    expect(result.current.loading).toBe(false);
    expect(readTool).toHaveBeenCalledTimes(1);
    expect(writeTool).not.toHaveBeenCalled();
    expect(result.current.pendingApprovals.map((t) => t.id)).toEqual([
      'c-write-1',
      'c-write-2',
    ]);

    // 审批第 1 个后，仍有第 2 个待审批，不应提前续跑第 2 步
    await act(async () => {
      await result.current.approveToolCall('c-write-1');
    });
    expect(result.current.status).toBe('awaiting-approval');
    expect(result.current.pendingApprovals.map((t) => t.id)).toEqual([
      'c-write-2',
    ]);
    expect(result.current.messages[1].content).toBe('');

    // 审批第 2 个后，所有工具完成并自动续跑第 2 步模型推理
    await act(async () => {
      await result.current.approveToolCall('c-write-2');
    });
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(writeTool).toHaveBeenCalledTimes(2);
    expect(result.current.pendingApprovals).toEqual([]);
    expect(result.current.messages[1]).toMatchObject({
      status: 'done',
      content: '全部完成，共成功执行 3 个工具。',
    });

    // 幂等：对不存在或已终态的 callId 再次调用不会报错
    await act(async () => {
      await result.current.approveToolCall('c-write-2');
    });
    expect(writeTool).toHaveBeenCalledTimes(2);
  });

  it('正常：rejectToolCall 标记为 error、记录拒绝原因并恢复闭环', async () => {
    const dangerousTool = vi.fn();

    const { result } = renderHook(() =>
      useAgent({
        tools: [
          {
            name: 'delete_db',
            requiresApproval: true,
            execute: dangerousTool,
          },
        ],
        onModelStep: async ({ messages, step, emitText, emitToolCall }) => {
          if (step === 1) {
            emitToolCall({
              id: 'call-del',
              name: 'delete_db',
              arguments: { table: 'users' },
            });
            return;
          }
          const call = messages[messages.length - 1].toolCalls?.[0];
          emitText(`操作取消：${call?.error}`);
        },
      }),
    );

    act(() => result.current.send('清空表'));
    await waitFor(() =>
      expect(result.current.status).toBe('awaiting-approval'),
    );

    act(() => {
      result.current.rejectToolCall('call-del', '高风险操作已拦截');
    });

    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(dangerousTool).not.toHaveBeenCalled();
    expect(result.current.pendingApprovals).toEqual([]);
    expect(result.current.messages[1].toolCalls?.[0]).toMatchObject({
      id: 'call-del',
      status: 'error',
      error: '高风险操作已拦截',
    });
    expect(result.current.messages[1].content).toBe(
      '操作取消：高风险操作已拦截',
    );
  });

  it('边界：maxSteps 上限防止工具调用死循环', async () => {
    const stepMock = vi.fn(
      async ({
        step,
        emitToolCall,
      }: {
        step: number;
        emitToolCall: (c: {
          name: string;
          arguments: Record<string, unknown>;
        }) => void;
      }) => {
        emitToolCall({ name: 'ping', arguments: { step } });
      },
    );

    const { result } = renderHook(() =>
      useAgent({
        maxSteps: 3,
        tools: [{ name: 'ping', execute: () => 'pong' }],
        onModelStep: stepMock,
      }),
    );

    act(() => result.current.send('无限循环测试'));
    await waitFor(() => expect(result.current.status).toBe('idle'));

    expect(stepMock).toHaveBeenCalledTimes(3);
    expect(result.current.messages[1].status).toBe('done');
    expect(result.current.messages[1].toolCalls).toHaveLength(3);
  });

  it('边界：stop() 中止在途模型推理与工具执行，保留已生成内容且不触发 onError', async () => {
    const onError = vi.fn();
    const holder: { release: (() => void) | null } = { release: null };

    const { result } = renderHook(() =>
      useAgent({
        onError,
        onModelStep: async ({ signal, emitText }) => {
          emitText('已生成部分内容');
          await new Promise<void>((resolve, reject) => {
            holder.release = resolve;
            signal.addEventListener('abort', () => {
              reject(
                signal.reason ?? new DOMException('Aborted', 'AbortError'),
              );
            });
          });
          emitText('不该出现');
        },
      }),
    );

    act(() => result.current.send('长耗时任务'));
    await waitFor(() =>
      expect(result.current.messages[1]?.content).toBe('已生成部分内容'),
    );
    expect(result.current.loading).toBe(true);

    act(() => result.current.stop());
    holder.release?.();

    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.messages[1]).toMatchObject({
      content: '已生成部分内容',
      status: 'done',
    });
    expect(onError).not.toHaveBeenCalled();

    // 工具执行中途被 stop() 中止，标记该工具为已中止并回到 idle
    const { result: toolAbortRes } = renderHook(() =>
      useAgent({
        tools: [
          {
            name: 'slow_tool',
            execute: async (_args, { signal }) => {
              await new Promise<void>((_resolve, reject) => {
                signal.addEventListener('abort', () => {
                  reject(
                    signal.reason ?? new DOMException('Aborted', 'AbortError'),
                  );
                });
              });
              return 'done';
            },
          },
        ],
        onModelStep: async ({ step, emitToolCall }) => {
          if (step === 1) {
            emitToolCall({ id: 'slow-1', name: 'slow_tool', arguments: {} });
          }
        },
      }),
    );
    act(() => toolAbortRes.current.send('慢工具'));
    await waitFor(() =>
      expect(toolAbortRes.current.messages[1]?.toolCalls?.[0]?.status).toBe(
        'running',
      ),
    );
    act(() => toolAbortRes.current.stop());
    await waitFor(() => expect(toolAbortRes.current.status).toBe('idle'));
    expect(toolAbortRes.current.messages[1]?.toolCalls?.[0]).toMatchObject({
      id: 'slow-1',
      status: 'error',
      error: '已中止',
    });
  });

  it('异常：未注册工具与工具执行抛错记录 error 态，不中断闭环；模型抛错触发 onError', async () => {
    const onError = vi.fn();

    const { result } = renderHook(() =>
      useAgent({
        onError,
        tools: [
          {
            name: 'broken_tool',
            execute: async () => {
              throw new Error('数据库连接超时');
            },
          },
        ],
        onModelStep: async ({ messages, step, emitText, emitToolCall }) => {
          const lastUser = [...messages]
            .reverse()
            .find((m) => m.role === 'user');
          if (lastUser?.content === '触发模型异常') {
            throw new Error('模型服务不可用');
          }
          if (step === 1) {
            emitToolCall({ id: 'u1', name: 'not_found', arguments: {} });
            emitToolCall({ id: 'b1', name: 'broken_tool', arguments: {} });
            return;
          }
          emitText('已捕获工具错误并完成降级答复。');
        },
      }),
    );

    // 1. 未注册工具 + 执行抛错
    act(() => result.current.send('执行工具'));
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.messages[1].toolCalls).toEqual([
      expect.objectContaining({
        id: 'u1',
        status: 'error',
        error: '未注册的工具：not_found',
      }),
      expect.objectContaining({
        id: 'b1',
        status: 'error',
        error: '数据库连接超时',
      }),
    ]);
    expect(result.current.messages[1].content).toBe(
      '已捕获工具错误并完成降级答复。',
    );
    expect(onError).not.toHaveBeenCalled();

    // 2. onModelStep 抛错
    act(() => result.current.send('触发模型异常'));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.messages.at(-1)).toMatchObject({
      status: 'error',
      error: '模型服务不可用',
    });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: '模型服务不可用' }),
    );
  });

  it('边界：空白输入忽略、reset() 恢复初始消息、setMessages 与卸载自动 abort', async () => {
    const initial: AgentMessage[] = [
      {
        id: 'init-1',
        role: 'assistant',
        content: '欢迎使用',
        status: 'done',
      },
    ];
    const sigBox: { current: AbortSignal | null } = { current: null };

    const { result, unmount } = renderHook(() =>
      useAgent({
        initialMessages: initial,
        onModelStep: async ({ signal, emitText }) => {
          sigBox.current = signal;
          emitText('工作中');
          await new Promise<void>(() => {
            // 保持挂起以便测试 reset / unmount abort
          });
        },
      }),
    );

    // 空白输入忽略
    act(() => result.current.send('   '));
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.status).toBe('idle');

    // setMessages 函数式更新与数组直接替换
    act(() =>
      result.current.setMessages((prev) => [
        ...prev,
        { id: 'custom-1', role: 'user', content: '手动注入', status: 'done' },
      ]),
    );
    expect(result.current.messages).toHaveLength(2);
    act(() => result.current.setMessages(initial));
    expect(result.current.messages).toHaveLength(1);

    // send 后 reset 中止并恢复初始消息
    act(() => result.current.send('开始'));
    await waitFor(() => expect(result.current.loading).toBe(true));
    const firstSignal = sigBox.current;

    act(() => result.current.reset());
    expect(firstSignal?.aborted).toBe(true);
    expect(result.current.status).toBe('idle');
    expect(result.current.messages).toEqual(initial);

    // 卸载时自动 abort 在途请求
    act(() => result.current.send('卸载测试'));
    await waitFor(() => expect(result.current.loading).toBe(true));
    const secondSignal = sigBox.current;
    unmount();
    expect(secondSignal?.aborted).toBe(true);
  });

  it('边界：initialMessages 自带待审批工具、默认拒绝原因及多次拒绝分支', async () => {
    const initialWithApproval: AgentMessage[] = [
      {
        id: 'init-a',
        role: 'assistant',
        content: '请审批',
        status: 'streaming',
        toolCalls: [
          {
            id: 'init-c1',
            name: 't1',
            arguments: {},
            status: 'awaiting-approval',
          },
          {
            id: 'init-c2',
            name: 't2',
            arguments: {},
            status: 'awaiting-approval',
          },
        ],
      },
    ];

    const { result } = renderHook(() =>
      useAgent({
        initialMessages: initialWithApproval,
        onModelStep: async ({ emitText }) => {
          emitText(' · 已全部处理');
        },
      }),
    );

    expect(result.current.status).toBe('awaiting-approval');
    expect(result.current.pendingApprovals).toHaveLength(2);

    // 拒绝不存在的 id 应安全忽略
    act(() => result.current.rejectToolCall('non-existent'));
    expect(result.current.pendingApprovals).toHaveLength(2);

    // 拒绝第 1 个（使用默认拒绝原因），仍有第 2 个待审批
    act(() => result.current.rejectToolCall('init-c1'));
    expect(result.current.status).toBe('awaiting-approval');
    expect(result.current.messages[0].toolCalls?.[0]).toMatchObject({
      status: 'error',
      error: '用户已拒绝该工具调用',
    });

    // 拒绝第 2 个后自动触发续跑并收敛为 idle
    act(() => result.current.rejectToolCall('init-c2'));
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.messages[0].content).toBe('请审批 · 已全部处理');

    // reset 应回到 awaiting-approval
    act(() => result.current.reset());
    expect(result.current.status).toBe('awaiting-approval');
    expect(result.current.pendingApprovals).toHaveLength(2);
  });

  it('边界：工具审批执行期间（running）忽略并发 approveToolCall 与 rejectToolCall', async () => {
    let releaseFirst: (() => void) | null = null;
    const secondExecute = vi.fn(() => 'second-ok');

    const { result } = renderHook(() =>
      useAgent({
        tools: [
          {
            name: 't1',
            requiresApproval: true,
            execute: async () => {
              await new Promise<void>((resolve) => {
                releaseFirst = resolve;
              });
              return 'first-ok';
            },
          },
          {
            name: 't2',
            requiresApproval: true,
            execute: secondExecute,
          },
        ],
        onModelStep: async ({ step, emitToolCall, emitText }) => {
          if (step === 1) {
            emitToolCall({ id: 'c1', name: 't1', arguments: {} });
            emitToolCall({ id: 'c2', name: 't2', arguments: {} });
            return;
          }
          emitText('完成');
        },
      }),
    );

    act(() => result.current.send('双审批任务'));
    await waitFor(() =>
      expect(result.current.status).toBe('awaiting-approval'),
    );

    // 开始执行 c1（挂起中），状态立即切到 running
    let approveFirstPromise!: Promise<void>;
    act(() => {
      approveFirstPromise = result.current.approveToolCall('c1');
    });
    expect(result.current.status).toBe('running');

    // 并发审批 / 拒绝 c2 必须被守卫忽略
    await act(async () => {
      await result.current.approveToolCall('c2');
      result.current.rejectToolCall('c2', '不应生效');
    });
    expect(secondExecute).not.toHaveBeenCalled();
    expect(
      result.current.messages[1].toolCalls?.find((t) => t.id === 'c2')?.status,
    ).toBe('awaiting-approval');

    // 放行 c1 后回到 awaiting-approval 等待 c2
    await act(async () => {
      releaseFirst?.();
      await approveFirstPromise;
    });
    expect(result.current.status).toBe('awaiting-approval');
    expect(result.current.pendingApprovals.map((t) => t.id)).toEqual(['c2']);
  });

  it('边界：存在遗留 awaiting-approval 时调用 send() 先取消旧审批再启动新轮次', async () => {
    const { result } = renderHook(() =>
      useAgent({
        tools: [
          {
            name: 'danger_op',
            requiresApproval: true,
            execute: () => 'executed',
          },
        ],
        onModelStep: async ({ messages, step, emitToolCall, emitText }) => {
          const lastUser = [...messages]
            .reverse()
            .find((m) => m.role === 'user');
          if (lastUser?.content === '第一轮' && step === 1) {
            emitToolCall({
              id: 'stale-call',
              name: 'danger_op',
              arguments: {},
            });
            return;
          }
          emitText('新轮次回复');
        },
      }),
    );

    act(() => result.current.send('第一轮'));
    await waitFor(() =>
      expect(result.current.status).toBe('awaiting-approval'),
    );
    expect(result.current.pendingApprovals).toHaveLength(1);

    // 未审批直接发起新轮次
    act(() => result.current.send('第二轮'));
    await waitFor(() => expect(result.current.status).toBe('idle'));

    expect(result.current.pendingApprovals).toHaveLength(0);
    expect(result.current.messages[1].toolCalls?.[0]).toMatchObject({
      id: 'stale-call',
      status: 'error',
    });
    expect(result.current.messages.at(-1)?.content).toBe('新轮次回复');
  });
});
