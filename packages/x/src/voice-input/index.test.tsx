import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VoiceInput, isSpeechRecognitionSupported } from './index';
import type {
  SpeechRecognitionErrorEventLike,
  SpeechRecognitionEventLike,
  SpeechRecognitionInstance,
} from './utils';
import { extractTranscriptFromEvent, mapSpeechErrorMessage } from './utils';

class MockSpeechRecognition implements SpeechRecognitionInstance {
  static instances: MockSpeechRecognition[] = [];
  static throwOnStart = false;

  lang = '';
  continuous = false;
  interimResults = false;
  onstart: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;

  start = vi.fn(() => {
    if (MockSpeechRecognition.throwOnStart) {
      throw new Error('microphone busy');
    }
    this.onstart?.();
  });

  stop = vi.fn(() => {
    this.onend?.();
  });

  abort = vi.fn();

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }
}

function makeEvent(
  items: Array<{ transcript: string; isFinal: boolean }>,
): SpeechRecognitionEventLike {
  return {
    results: {
      length: items.length,
      ...items.reduce<
        Record<
          number,
          { isFinal: boolean; length: number; 0: { transcript: string } }
        >
      >((acc, item, idx) => {
        acc[idx] = {
          isFinal: item.isFinal,
          length: 1,
          0: { transcript: item.transcript },
        };
        return acc;
      }, {}),
    },
  };
}

describe('VoiceInput utils', () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;
  });

  it('正常：isSpeechRecognitionSupported 识别标准与 webkit 前缀', () => {
    expect(isSpeechRecognitionSupported()).toBe(false);

    (window as unknown as Record<string, unknown>).webkitSpeechRecognition =
      MockSpeechRecognition;
    expect(isSpeechRecognitionSupported()).toBe(true);

    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;
    (window as unknown as Record<string, unknown>).SpeechRecognition =
      MockSpeechRecognition;
    expect(isSpeechRecognitionSupported()).toBe(true);
  });

  it('正常：extractTranscriptFromEvent 与 mapSpeechErrorMessage 覆盖全部路径', () => {
    const mixed = extractTranscriptFromEvent(
      makeEvent([
        { transcript: '你好', isFinal: true },
        { transcript: '世界', isFinal: false },
      ]),
    );
    expect(mixed).toEqual({
      finalText: '你好',
      interimText: '世界',
      combinedText: '你好世界',
      isFinal: false,
    });

    const empty = extractTranscriptFromEvent({
      results: { length: 0 },
    });
    expect(empty.combinedText).toBe('');

    expect(mapSpeechErrorMessage('not-allowed')).toContain('麦克风权限被拒绝');
    expect(mapSpeechErrorMessage('custom-code', '自定义错误')).toBe(
      '自定义错误',
    );
    expect(mapSpeechErrorMessage('custom-code')).toBe(
      '语音识别异常（custom-code）',
    );
    expect(mapSpeechErrorMessage()).toBe('语音识别发生未知错误');
  });
});

describe('VoiceInput', () => {
  beforeEach(() => {
    MockSpeechRecognition.instances = [];
    MockSpeechRecognition.throwOnStart = false;
    (window as unknown as Record<string, unknown>).SpeechRecognition =
      MockSpeechRecognition;
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>)
      .webkitSpeechRecognition;
  });

  // ── 正常 ──────────────────────────────────────────
  it('正常：完整覆盖开始录音、实时 interim、final 回调、声波展示与结束', () => {
    const onTranscript = vi.fn();
    const onFinish = vi.fn();
    const onStatusChange = vi.fn();

    const { container } = render(
      <VoiceInput
        lang="en-US"
        continuous
        interimResults
        size="lg"
        showTranscript
        onTranscript={onTranscript}
        onFinish={onFinish}
        onStatusChange={onStatusChange}
      />,
    );

    const btn = screen.getByRole('button', { name: '开始语音输入' });
    fireEvent.click(btn);

    expect(MockSpeechRecognition.instances).toHaveLength(1);
    const inst = MockSpeechRecognition.instances[0];
    expect(inst.lang).toBe('en-US');
    expect(inst.continuous).toBe(true);
    expect(inst.interimResults).toBe(true);
    expect(onStatusChange).toHaveBeenCalledWith('listening');
    expect(
      container.querySelector('.aura-x-voice-input-waveform'),
    ).not.toBeNull();
    expect(screen.getByText('正在聆听...')).toBeDefined();

    // 触发实时 interim 结果
    act(() => {
      inst.onresult?.(makeEvent([{ transcript: '帮我分析', isFinal: false }]));
    });
    expect(onTranscript).toHaveBeenCalledWith('帮我分析', false);
    expect(screen.getByText('帮我分析')).toBeDefined();

    // 触发 final 结果并结束
    act(() => {
      inst.onresult?.(
        makeEvent([{ transcript: '帮我分析这段代码', isFinal: true }]),
      );
      inst.onend?.();
    });
    expect(onTranscript).toHaveBeenCalledWith('帮我分析这段代码', true);
    expect(onFinish).toHaveBeenCalledWith('帮我分析这段代码');
    expect(onStatusChange).toHaveBeenCalledWith('idle');
  });

  it('正常：手动点击停止录音并清理实例', () => {
    const onStatusChange = vi.fn();
    render(<VoiceInput onStatusChange={onStatusChange} />);

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    const inst = MockSpeechRecognition.instances[0];
    expect(inst.start).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '停止语音输入' }));
    expect(inst.stop).toHaveBeenCalledTimes(1);
    expect(onStatusChange).toHaveBeenCalledWith('processing');
    expect(onStatusChange).toHaveBeenCalledWith('idle');
  });

  // ── 边界 ──────────────────────────────────────────
  it('边界：maxDurationMs 超时自动停止，且卸载时中止识别与清理定时器', () => {
    vi.useFakeTimers();
    const { unmount } = render(<VoiceInput maxDurationMs={3000} />);

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    const inst1 = MockSpeechRecognition.instances[0];

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(inst1.stop).toHaveBeenCalledTimes(1);

    // 再次开启后直接卸载，验证 abort 被调用
    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    const inst2 = MockSpeechRecognition.instances[1];
    unmount();
    expect(inst2.abort).toHaveBeenCalledTimes(1);
  });

  it('边界：不支持 Web Speech API 时优雅降级禁用按钮并展示提示', () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    const onStatusChange = vi.fn();

    render(
      <VoiceInput
        size="sm"
        unsupportedTip="当前环境暂不支持语音"
        onStatusChange={onStatusChange}
      />,
    );

    const btn = screen.getByRole('button', {
      name: '当前环境暂不支持语音',
    }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.getByText('当前环境暂不支持语音')).toBeDefined();
    expect(onStatusChange).toHaveBeenCalledWith('unsupported');
  });

  // ── 异常 ──────────────────────────────────────────
  it('异常：onerror 事件与 start 同步抛错均正确切入 error 并触发 onError', () => {
    const onError = vi.fn();
    const onStatusChange = vi.fn();
    render(
      <VoiceInput
        showWaveform={false}
        onError={onError}
        onStatusChange={onStatusChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    const inst = MockSpeechRecognition.instances[0];

    act(() => {
      inst.onerror?.({ error: 'not-allowed' });
      inst.onend?.();
    });

    expect(onStatusChange).toHaveBeenCalledWith('error');
    expect(onError).toHaveBeenCalledWith(
      '麦克风权限被拒绝，请在浏览器设置中允许访问麦克风',
    );
    expect(screen.getByRole('alert').textContent).toContain('麦克风权限被拒绝');

    // start 同步抛错
    MockSpeechRecognition.throwOnStart = true;
    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    expect(onError).toHaveBeenCalledWith('microphone busy');

    // stop 抛错时也能安全回到 idle
    MockSpeechRecognition.throwOnStart = false;
    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    const inst2 =
      MockSpeechRecognition.instances[
        MockSpeechRecognition.instances.length - 1
      ];
    inst2.stop.mockImplementationOnce(() => {
      throw new Error('stop failed');
    });
    fireEvent.click(screen.getByRole('button', { name: '停止语音输入' }));
    expect(onStatusChange).toHaveBeenCalledWith('idle');
  });

  // ── 无障碍 ────────────────────────────────────────
  it('a11y：空闲态、监听态与降级态均无 axe 违规', async () => {
    const { container } = render(<VoiceInput showTranscript />);
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }));
    expect(await axe(container)).toHaveNoViolations();

    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    const { container: unsupportedContainer } = render(<VoiceInput />);
    expect(await axe(unsupportedContainer)).toHaveNoViolations();
  });
});
