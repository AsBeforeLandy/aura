import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAbortError } from '../use-x-stream';

export interface AgentToolExecutionContext {
  signal: AbortSignal;
  callId: string;
}

export interface AgentToolDefinition {
  name: string;
  description?: string;
  /** @default false */
  requiresApproval?: boolean;
  execute: (
    args: Record<string, unknown>,
    ctx: AgentToolExecutionContext,
  ) => unknown | Promise<unknown>;
}

export type AgentToolCallStatus =
  'pending' | 'awaiting-approval' | 'running' | 'success' | 'error';

export interface AgentToolCallRecord {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  status: AgentToolCallStatus;
  result?: unknown;
  error?: string;
  duration?: number;
}

export type AgentMessageStatus = 'loading' | 'streaming' | 'done' | 'error';

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  status: AgentMessageStatus;
  toolCalls?: AgentToolCallRecord[];
  error?: string;
}

export interface AgentModelStepContext {
  messages: AgentMessage[];
  step: number;
  signal: AbortSignal;
  emitText: (delta: string) => void;
  emitReasoning: (delta: string) => void;
  emitToolCall: (call: {
    id?: string;
    name: string;
    arguments: Record<string, unknown>;
  }) => void;
}

export type AgentStatus = 'idle' | 'running' | 'awaiting-approval' | 'error';

export interface UseAgentOptions {
  tools?: AgentToolDefinition[];
  /** @default 6 */
  maxSteps?: number;
  initialMessages?: AgentMessage[];
  onModelStep: (ctx: AgentModelStepContext) => void | Promise<void>;
  onError?: (error: Error) => void;
}

export interface UseAgentResult {
  messages: AgentMessage[];
  status: AgentStatus;
  loading: boolean;
  pendingApprovals: AgentToolCallRecord[];
  send: (input: string) => void;
  approveToolCall: (callId: string) => Promise<void>;
  rejectToolCall: (callId: string, reason?: string) => void;
  stop: () => void;
  reset: () => void;
  setMessages: (
    next: AgentMessage[] | ((prev: AgentMessage[]) => AgentMessage[]),
  ) => void;
}

const now = () =>
  typeof performance !== 'undefined' ? performance.now() : Date.now();
const toErr = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));
const cloneList = (list: AgentMessage[]): AgentMessage[] =>
  list.map((m) => ({
    ...m,
    ...(m.toolCalls
      ? {
          toolCalls: m.toolCalls.map((t) => ({
            ...t,
            arguments: { ...t.arguments },
          })),
        }
      : {}),
  }));
const hasAwaiting = (list: AgentMessage[]) =>
  list.some((m) => m.toolCalls?.some((t) => t.status === 'awaiting-approval'));

/** 面向 Agentic UI 的多步推理与工具审批运行时 Hook */
export function useAgent(options: UseAgentOptions): UseAgentResult {
  const optRef = useRef(options);
  optRef.current = options;

  const initList = useMemo(
    () => cloneList(options.initialMessages ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const initStatus: AgentStatus = hasAwaiting(initList)
    ? 'awaiting-approval'
    : 'idle';

  const [messages, setMsgsState] = useState<AgentMessage[]>(initList);
  const [status, setStatState] = useState<AgentStatus>(initStatus);

  const rt = useRef({
    messages: initList,
    status: initStatus as AgentStatus,
    baseline: initList,
    mounted: true,
    seq: 0,
    runId: 0,
    abort: null as AbortController | null,
    paused: null as { id: string; step: number } | null,
  });

  useEffect(() => {
    const s = rt.current;
    s.mounted = true;
    return () => {
      s.mounted = false;
      s.runId += 1;
      s.abort?.abort();
      s.abort = null;
    };
  }, []);

  const setMsgs = useCallback((fn: (p: AgentMessage[]) => AgentMessage[]) => {
    const next = fn(rt.current.messages);
    rt.current.messages = next;
    if (rt.current.mounted) setMsgsState(next);
  }, []);

  const setStat = useCallback((next: AgentStatus) => {
    rt.current.status = next;
    if (rt.current.mounted) setStatState(next);
  }, []);

  const patchMsg = useCallback(
    (id: string, fn: (m: AgentMessage) => AgentMessage) =>
      setMsgs((prev) => prev.map((m) => (m.id === id ? fn(m) : m))),
    [setMsgs],
  );

  const patchCall = useCallback(
    (msgId: string, callId: string, patch: Partial<AgentToolCallRecord>) =>
      patchMsg(msgId, (m) => ({
        ...m,
        toolCalls: (m.toolCalls ?? []).map((t) =>
          t.id === callId ? { ...t, ...patch } : t,
        ),
      })),
    [patchMsg],
  );

  const stale = (runId: number, ctrl: AbortController) =>
    runId !== rt.current.runId || ctrl.signal.aborted;

  const maxSteps = () => Math.max(1, Math.floor(optRef.current.maxSteps ?? 6));
  const getTool = (name: string) =>
    optRef.current.tools?.find((t) => t.name === name);

  const settle = useCallback(
    (id: string, next: AgentStatus, ctrl?: AbortController) => {
      if (ctrl && rt.current.abort !== ctrl) return;
      if (ctrl) rt.current.abort = null;
      patchMsg(id, (m) =>
        m.status === 'loading' || m.status === 'streaming'
          ? { ...m, status: 'done' }
          : m,
      );
      setStat(next);
    },
    [patchMsg, setStat],
  );

  const startRun = useCallback(() => {
    const runId = ++rt.current.runId;
    const ctrl = new AbortController();
    rt.current.abort = ctrl;
    setStat('running');
    return { runId, ctrl };
  }, [setStat]);

  const execTool = useCallback(
    async (
      msgId: string,
      call: AgentToolCallRecord,
      runId: number,
      ctrl: AbortController,
    ): Promise<boolean> => {
      const def = getTool(call.name);
      if (!def) {
        patchCall(msgId, call.id, {
          status: 'error',
          error: `未注册的工具：${call.name}`,
        });
        return true;
      }
      patchCall(msgId, call.id, { status: 'running', error: undefined });
      const t0 = now();
      try {
        const result = await def.execute(
          { ...call.arguments },
          { signal: ctrl.signal, callId: call.id },
        );
        if (stale(runId, ctrl)) return false;
        patchCall(msgId, call.id, {
          status: 'success',
          result,
          duration: Math.max(0, Math.round(now() - t0)),
        });
        return true;
      } catch (err) {
        const dur = Math.max(0, Math.round(now() - t0));
        if (isAbortError(err) || stale(runId, ctrl)) {
          patchCall(msgId, call.id, {
            status: 'error',
            error: '已中止',
            duration: dur,
          });
          return false;
        }
        patchCall(msgId, call.id, {
          status: 'error',
          error: toErr(err).message,
          duration: dur,
        });
        return true;
      }
    },
    [patchCall],
  );

  const runLoop = useCallback(
    async (
      id: string,
      startStep: number,
      runId: number,
      ctrl: AbortController,
    ) => {
      let step = startStep;
      while (step <= maxSteps()) {
        if (stale(runId, ctrl)) return;
        const calls: AgentToolCallRecord[] = [];
        try {
          await optRef.current.onModelStep({
            messages: cloneList(rt.current.messages),
            step,
            signal: ctrl.signal,
            emitText: (d) => {
              if (d && !stale(runId, ctrl)) {
                patchMsg(id, (m) => ({
                  ...m,
                  content: m.content + d,
                  status: 'streaming',
                }));
              }
            },
            emitReasoning: (d) => {
              if (d && !stale(runId, ctrl)) {
                patchMsg(id, (m) => ({
                  ...m,
                  reasoning: (m.reasoning ?? '') + d,
                  status: 'streaming',
                }));
              }
            },
            emitToolCall: (c) => {
              if (stale(runId, ctrl)) return;
              const rec: AgentToolCallRecord = {
                id: c.id || `agent-call-${++rt.current.seq}`,
                name: c.name,
                arguments: { ...c.arguments },
                status: 'pending',
              };
              calls.push(rec);
              patchMsg(id, (m) => ({
                ...m,
                status: 'streaming',
                toolCalls: [...(m.toolCalls ?? []), rec],
              }));
            },
          });
        } catch (err) {
          if (isAbortError(err) || stale(runId, ctrl)) {
            settle(id, 'idle', ctrl);
            return;
          }
          const e = toErr(err);
          patchMsg(id, (m) => ({ ...m, status: 'error', error: e.message }));
          if (rt.current.abort === ctrl) rt.current.abort = null;
          setStat('error');
          optRef.current.onError?.(e);
          return;
        }

        if (stale(runId, ctrl) || calls.length === 0) {
          settle(id, 'idle', ctrl);
          return;
        }

        const auto: AgentToolCallRecord[] = [];
        for (const c of calls) {
          if (getTool(c.name)?.requiresApproval) {
            patchCall(id, c.id, { status: 'awaiting-approval' });
          } else {
            auto.push(c);
          }
        }
        for (const c of auto) {
          if (!(await execTool(id, c, runId, ctrl)) || stale(runId, ctrl)) {
            settle(id, 'idle', ctrl);
            return;
          }
        }

        const cur = rt.current.messages.find((m) => m.id === id);
        if (cur?.toolCalls?.some((t) => t.status === 'awaiting-approval')) {
          rt.current.paused = { id, step: step + 1 };
          if (rt.current.abort === ctrl) rt.current.abort = null;
          setStat('awaiting-approval');
          return;
        }
        step += 1;
      }
      settle(id, 'idle', ctrl);
    },
    [execTool, patchCall, patchMsg, setStat, settle],
  );

  const resume = useCallback(
    async (id: string, runId: number, ctrl: AbortController) => {
      const msg = rt.current.messages.find((m) => m.id === id);
      if (
        msg?.toolCalls?.some(
          (t) =>
            t.status === 'awaiting-approval' ||
            t.status === 'pending' ||
            t.status === 'running',
        )
      ) {
        if (rt.current.abort === ctrl) rt.current.abort = null;
        setStat('awaiting-approval');
        return;
      }
      const nextStep =
        rt.current.paused?.id === id ? rt.current.paused.step : 2;
      rt.current.paused = null;
      if (nextStep > maxSteps()) {
        settle(id, 'idle', ctrl);
        return;
      }
      await runLoop(id, nextStep, runId, ctrl);
    },
    [runLoop, setStat, settle],
  );

  const findAwaiting = (callId: string) => {
    for (const msg of rt.current.messages) {
      const call = msg.toolCalls?.find(
        (t) => t.id === callId && t.status === 'awaiting-approval',
      );
      if (call) return { msg, call };
    }
    return null;
  };

  const send = useCallback(
    (input: string) => {
      if (rt.current.status === 'running' || !input.trim()) return;
      rt.current.paused = null;
      const userId = `agent-msg-${++rt.current.seq}`;
      const aid = `agent-msg-${++rt.current.seq}`;
      setMsgs((prev) => [
        ...prev.map((m) => {
          const hasAwaitingCall = m.toolCalls?.some(
            (t) => t.status === 'awaiting-approval',
          );
          if (!hasAwaitingCall) return m;
          return {
            ...m,
            status:
              m.status === 'loading' || m.status === 'streaming'
                ? 'done'
                : m.status,
            toolCalls: m.toolCalls?.map((t) =>
              t.status === 'awaiting-approval'
                ? { ...t, status: 'error' as const, error: '已取消审批' }
                : t,
            ),
          };
        }),
        { id: userId, role: 'user', content: input, status: 'done' },
        { id: aid, role: 'assistant', content: '', status: 'loading' },
      ]);
      const { runId, ctrl } = startRun();
      void runLoop(aid, 1, runId, ctrl);
    },
    [runLoop, setMsgs, startRun],
  );

  const approveToolCall = useCallback(
    async (callId: string) => {
      if (rt.current.status === 'running') return;
      const hit = findAwaiting(callId);
      if (!hit) return;
      const { runId, ctrl } = startRun();
      if (
        !(await execTool(hit.msg.id, hit.call, runId, ctrl)) ||
        stale(runId, ctrl)
      ) {
        settle(hit.msg.id, 'idle', ctrl);
        return;
      }
      await resume(hit.msg.id, runId, ctrl);
    },
    [execTool, resume, settle, startRun],
  );

  const rejectToolCall = useCallback(
    (callId: string, reason?: string) => {
      if (rt.current.status === 'running') return;
      const hit = findAwaiting(callId);
      if (!hit) return;
      patchCall(hit.msg.id, callId, {
        status: 'error',
        error: reason?.trim() || '用户已拒绝该工具调用',
      });
      const msg = rt.current.messages.find((m) => m.id === hit.msg.id);
      if (msg?.toolCalls?.some((t) => t.status === 'awaiting-approval')) {
        setStat('awaiting-approval');
        return;
      }
      const { runId, ctrl } = startRun();
      void resume(hit.msg.id, runId, ctrl);
    },
    [patchCall, resume, setStat, startRun],
  );

  const stop = useCallback(() => {
    rt.current.runId += 1;
    rt.current.abort?.abort();
    rt.current.abort = null;
    rt.current.paused = null;
    setMsgs((prev) =>
      prev.map((m) => ({
        ...m,
        status:
          m.status === 'loading' || m.status === 'streaming'
            ? 'done'
            : m.status,
        ...(m.toolCalls
          ? {
              toolCalls: m.toolCalls.map((t) =>
                t.status === 'running' || t.status === 'pending'
                  ? { ...t, status: 'error' as const, error: '已中止' }
                  : t,
              ),
            }
          : {}),
      })),
    );
    setStat('idle');
  }, [setMsgs, setStat]);

  const reset = useCallback(() => {
    rt.current.runId += 1;
    rt.current.abort?.abort();
    rt.current.abort = null;
    rt.current.paused = null;
    const base = cloneList(rt.current.baseline);
    setMsgs(() => base);
    setStat(hasAwaiting(base) ? 'awaiting-approval' : 'idle');
  }, [setMsgs, setStat]);

  const setMessages = useCallback(
    (next: AgentMessage[] | ((prev: AgentMessage[]) => AgentMessage[])) =>
      setMsgs((prev) =>
        cloneList(typeof next === 'function' ? next(prev) : next),
      ),
    [setMsgs],
  );

  const pendingApprovals = useMemo(
    () =>
      messages.flatMap((m) =>
        (m.toolCalls ?? []).filter((t) => t.status === 'awaiting-approval'),
      ),
    [messages],
  );

  return {
    messages,
    status,
    loading: status === 'running',
    pendingApprovals,
    send,
    approveToolCall,
    rejectToolCall,
    stop,
    reset,
    setMessages,
  };
}
