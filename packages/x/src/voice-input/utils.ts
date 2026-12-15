/** Web Speech API 单条候选识别结果最小类型约束 */
export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence?: number;
}

/** Web Speech API 单段识别结果最小类型约束 */
export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

/** Web Speech API 结果列表最小类型约束 */
export interface SpeechRecognitionResultListLike {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResultLike | undefined;
}

/** Web Speech API result 事件最小类型约束 */
export interface SpeechRecognitionEventLike {
  readonly resultIndex?: number;
  readonly results: SpeechRecognitionResultListLike;
}

/** Web Speech API error 事件最小类型约束 */
export interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
  readonly message?: string;
}

/** Web Speech API 识别实例最小接口 */
export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

/** Web Speech API 识别构造函数签名 */
export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface SpeechWindowLike {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

/**
 * 获取当前浏览器支持的原生 SpeechRecognition 构造函数（SSR 安全）。
 */
export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as SpeechWindowLike;
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  return typeof Ctor === 'function' ? Ctor : null;
}

/**
 * 检测当前运行环境是否支持原生 Web Speech API（SSR 环境下返回 `false`）。
 */
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

/** 解析识别事件后的文本结构 */
export interface ExtractedTranscript {
  /** 已确认的最终文本片段 */
  finalText: string;
  /** 仍在实时变化的中间文本片段 */
  interimText: string;
  /** 合并后的完整文本 */
  combinedText: string;
  /** 本次事件是否全部处于最终确认态 */
  isFinal: boolean;
}

/**
 * 从 SpeechRecognitionResultList 提取 final / interim 与合并文本。
 */
export function extractTranscriptFromEvent(
  event: SpeechRecognitionEventLike,
): ExtractedTranscript {
  const results = event?.results;
  if (!results || typeof results.length !== 'number') {
    return { finalText: '', interimText: '', combinedText: '', isFinal: false };
  }

  let finalText = '';
  let interimText = '';
  let seenFinal = false;
  let seenInterim = false;

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result || result.length <= 0) continue;
    const alt = result[0];
    const chunk = alt?.transcript ?? '';
    if (result.isFinal) {
      finalText += chunk;
      seenFinal = true;
    } else {
      interimText += chunk;
      seenInterim = true;
    }
  }

  const combinedText = `${finalText}${interimText}`;
  return {
    finalText,
    interimText,
    combinedText,
    isFinal: seenFinal && !seenInterim,
  };
}

const ERROR_MESSAGE_MAP: Record<string, string> = {
  'not-allowed': '麦克风权限被拒绝，请在浏览器设置中允许访问麦克风',
  'service-not-allowed': '语音识别服务未授权，请检查浏览器权限设置',
  'no-speech': '未检测到语音输入，请重试',
  'audio-capture': '未找到可用的麦克风设备',
  network: '语音识别网络异常，请检查网络连接',
  aborted: '语音输入已中止',
};

/**
 * 将 Web Speech API 错误码映射为可读中文错误提示。
 */
export function mapSpeechErrorMessage(
  errorCode?: string,
  fallbackMessage?: string,
): string {
  if (errorCode && ERROR_MESSAGE_MAP[errorCode]) {
    return ERROR_MESSAGE_MAP[errorCode];
  }
  if (fallbackMessage && fallbackMessage.trim()) {
    return fallbackMessage.trim();
  }
  if (errorCode && errorCode.trim()) {
    return `语音识别异常（${errorCode}）`;
  }
  return '语音识别发生未知错误';
}
