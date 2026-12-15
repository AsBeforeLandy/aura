import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  extractTranscriptFromEvent,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  mapSpeechErrorMessage,
} from './utils';
import type { SpeechRecognitionInstance } from './utils';
import './index.less';

export { isSpeechRecognitionSupported } from './utils';

/** 语音输入运行状态 */
export type VoiceInputStatus =
  'idle' | 'listening' | 'processing' | 'error' | 'unsupported';

export interface VoiceInputProps {
  /**
   * 识别语言（BCP-47 标签）
   * @default 'zh-CN'
   */
  lang?: string;
  /**
   * 是否持续识别直到手动停止
   * @default false
   */
  continuous?: boolean;
  /**
   * 是否实时回调中间转写结果
   * @default true
   */
  interimResults?: boolean;
  /**
   * 是否禁用语音输入
   * @default false
   */
  disabled?: boolean;
  /**
   * 按钮尺寸
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 录音监听中是否展示声波动画
   * @default true
   */
  showWaveform?: boolean;
  /**
   * 是否在组件旁实时展示转写预览文本
   * @default false
   */
  showTranscript?: boolean;
  /** 最长录音时长（毫秒），超时后自动停止并回调结果 */
  maxDurationMs?: number;
  /**
   * 浏览器不支持时的提示文案
   * @default '当前浏览器不支持语音输入'
   */
  unsupportedTip?: string;
  /** 实时转写回调 */
  onTranscript?: (text: string, isFinal: boolean) => void;
  /** 识别结束后的最终文本回调 */
  onFinish?: (finalText: string) => void;
  /** 状态变化回调 */
  onStatusChange?: (status: VoiceInputStatus) => void;
  /** 识别错误回调 */
  onError?: (error: string) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-voice-input');
const c = (s: string) => `${B}${s}`;

const WAVE_BARS = [0, 1, 2, 3, 4] as const;

export const VoiceInput: FC<VoiceInputProps> = ({
  lang = 'zh-CN',
  continuous = false,
  interimResults = true,
  disabled = false,
  size = 'md',
  showWaveform = true,
  showTranscript = false,
  maxDurationMs,
  unsupportedTip = '当前浏览器不支持语音输入',
  onTranscript,
  onFinish,
  onStatusChange,
  onError,
  className,
  style,
}) => {
  // SSR 安全：首屏固定为 idle，挂载后在 effect 中检测浏览器能力，避免 hydration mismatch
  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const latestTextRef = useRef('');
  const latestFinalRef = useRef('');
  const erroredRef = useRef(false);
  const finishedRef = useRef(false);

  const callbacksRef = useRef({
    onTranscript,
    onFinish,
    onStatusChange,
    onError,
  });
  callbacksRef.current = {
    onTranscript,
    onFinish,
    onStatusChange,
    onError,
  };

  const updateStatus = useCallback((next: VoiceInputStatus) => {
    setStatus((prev) => {
      if (prev === next) return prev;
      callbacksRef.current.onStatusChange?.(next);
      return next;
    });
  }, []);

  const clearMaxDurationTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const detachRecognition = useCallback(
    (instance: SpeechRecognitionInstance | null) => {
      if (!instance) return;
      instance.onstart = null;
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
    },
    [],
  );

  // 客户端挂载后检测 Web Speech API 支持情况，并在卸载时彻底清理实例与定时器
  useEffect(() => {
    mountedRef.current = true;
    if (!isSpeechRecognitionSupported()) {
      updateStatus('unsupported');
    }

    return () => {
      mountedRef.current = false;
      clearMaxDurationTimer();
      const instance = recognitionRef.current;
      recognitionRef.current = null;
      if (instance) {
        detachRecognition(instance);
        try {
          instance.abort();
        } catch {
          // 忽略已停止实例的 abort 异常
        }
      }
    };
  }, [clearMaxDurationTimer, detachRecognition, updateStatus]);

  const stopListening = useCallback(() => {
    clearMaxDurationTimer();
    const instance = recognitionRef.current;
    if (!instance) {
      updateStatus('idle');
      return;
    }
    updateStatus('processing');
    try {
      instance.stop();
    } catch {
      detachRecognition(instance);
      recognitionRef.current = null;
      updateStatus('idle');
    }
  }, [clearMaxDurationTimer, detachRecognition, updateStatus]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      updateStatus('unsupported');
      return;
    }

    clearMaxDurationTimer();
    if (recognitionRef.current) {
      detachRecognition(recognitionRef.current);
      try {
        recognitionRef.current.abort();
      } catch {
        // 忽略旧实例清理异常
      }
      recognitionRef.current = null;
    }

    latestTextRef.current = '';
    latestFinalRef.current = '';
    erroredRef.current = false;
    finishedRef.current = false;
    setTranscript('');
    setErrorMessage(null);

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      if (!mountedRef.current) return;
      updateStatus('listening');
    };

    recognition.onresult = (event) => {
      if (!mountedRef.current) return;
      const extracted = extractTranscriptFromEvent(event);
      latestTextRef.current = extracted.combinedText;
      if (extracted.finalText) {
        latestFinalRef.current = extracted.finalText;
      }
      setTranscript(extracted.combinedText);
      callbacksRef.current.onTranscript?.(
        extracted.combinedText,
        extracted.isFinal,
      );
    };

    recognition.onerror = (event) => {
      clearMaxDurationTimer();
      erroredRef.current = true;
      if (!mountedRef.current) return;
      const msg = mapSpeechErrorMessage(event?.error, event?.message);
      setErrorMessage(msg);
      updateStatus('error');
      callbacksRef.current.onError?.(msg);
    };

    recognition.onend = () => {
      clearMaxDurationTimer();
      detachRecognition(recognition);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      if (!mountedRef.current) return;

      if (!erroredRef.current) {
        updateStatus('idle');
        if (!finishedRef.current) {
          finishedRef.current = true;
          const finalOutput = (
            latestFinalRef.current || latestTextRef.current
          ).trim();
          if (finalOutput) {
            callbacksRef.current.onFinish?.(finalOutput);
          }
        }
      }
    };

    try {
      recognition.start();
      updateStatus('listening');
      if (
        typeof maxDurationMs === 'number' &&
        Number.isFinite(maxDurationMs) &&
        maxDurationMs > 0
      ) {
        timeoutRef.current = setTimeout(() => {
          stopListening();
        }, maxDurationMs);
      }
    } catch (err) {
      clearMaxDurationTimer();
      detachRecognition(recognition);
      recognitionRef.current = null;
      const msg =
        err instanceof Error && err.message ? err.message : '无法启动语音识别';
      setErrorMessage(msg);
      updateStatus('error');
      callbacksRef.current.onError?.(msg);
    }
  }, [
    clearMaxDurationTimer,
    continuous,
    detachRecognition,
    interimResults,
    lang,
    maxDurationMs,
    stopListening,
    updateStatus,
  ]);

  const isUnsupported = status === 'unsupported';
  const isListening = status === 'listening';
  const isProcessing = status === 'processing';
  const isButtonDisabled = disabled || isUnsupported || isProcessing;

  const handleToggle = () => {
    if (isButtonDisabled) return;
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const buttonLabel = isUnsupported
    ? unsupportedTip
    : isListening
      ? '停止语音输入'
      : isProcessing
        ? '正在处理语音'
        : '开始语音输入';

  return (
    <div
      className={classNames(
        B,
        c(`--${size}`),
        c(`--${status}`),
        disabled && c('--disabled'),
        className,
      )}
      style={style}
    >
      <button
        type="button"
        className={c('-btn')}
        disabled={isButtonDisabled}
        aria-label={buttonLabel}
        aria-pressed={isListening}
        title={isUnsupported ? unsupportedTip : buttonLabel}
        onClick={handleToggle}
      >
        <svg
          className={c('-icon')}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>

        {showWaveform && isListening && (
          <span className={c('-waveform')} aria-hidden="true">
            {WAVE_BARS.map((idx) => (
              <span key={idx} className={c('-bar')} />
            ))}
          </span>
        )}
      </button>

      {isUnsupported && unsupportedTip && (
        <span className={c('-tip')} role="note">
          {unsupportedTip}
        </span>
      )}

      {status === 'error' && errorMessage && (
        <span className={c('-error')} role="alert">
          {errorMessage}
        </span>
      )}

      {showTranscript && (isListening || transcript) && (
        <span className={c('-transcript')} aria-live="polite">
          {transcript || '正在聆听...'}
        </span>
      )}
    </div>
  );
};

VoiceInput.displayName = 'VoiceInput';
