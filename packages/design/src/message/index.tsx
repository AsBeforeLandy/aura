import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  CheckCircleFilled,
  CloseCircleFilled,
  WarningTriangleFilled,
  InfoCircleFilled,
  Loading,
} from '@aura-react-comp/icons';
import { renderOverlayPortal } from '../_utils/overlay';
import './index.less';

/* ===== 类型定义 ===== */
export type MessageVariant =
  'success' | 'error' | 'warning' | 'info' | 'loading';

export interface MessageArgs {
  /** 消息内容，支持任意 ReactNode（链接、按钮等） */
  content: React.ReactNode;
  /** 唯一标识；重复调用同 key 会原位更新内容与变体（loading → success 场景），不重新播放入场动画 */
  key?: string;
  /** 自动关闭延时（毫秒）；0 表示不自动关闭 */
  duration?: number;
  /** 鼠标悬停时是否暂停自动关闭倒计时
   *  @default true
   */
  pauseOnHover?: boolean;
  /** 自定义图标，覆盖变体默认图标 */
  icon?: React.ReactNode;
  /** 消息关闭（自动关闭 / destroy）后的回调 */
  onClose?: () => void;
}

/** 全局默认配置项 */
export interface MessageConfigOptions {
  /** 最大同时显示消息数，超过时自动裁剪最早消息 */
  maxCount?: number;
  /** 默认自动关闭时长（毫秒）
   *  @default 3000
   */
  duration?: number;
  /** 消息容器距离顶部的偏移像素 */
  top?: number;
  /** 全局默认是否开启悬停暂停倒计时
   *  @default true
   */
  pauseOnHover?: boolean;
}

interface MessageItem extends Omit<MessageArgs, 'duration'> {
  key: string;
  variant: MessageVariant;
  duration: number | null; // null = 不自动关闭
  pauseOnHover: boolean;
  /** 每次同 key 更新时自增，用于重置自动关闭计时器 */
  version: number;
}

/** 关闭单条消息的句柄函数 */
export type MessageCloseFn = () => void;

/** 首参：纯内容或完整参数对象 */
export type MessageContent = React.ReactNode | MessageArgs;

export interface MessageInstance {
  success(content: MessageContent, duration?: number): MessageCloseFn;
  error(content: MessageContent, duration?: number): MessageCloseFn;
  warning(content: MessageContent, duration?: number): MessageCloseFn;
  info(content: MessageContent, duration?: number): MessageCloseFn;
  loading(content: MessageContent, duration?: number): MessageCloseFn;
  /** 完整参数打开消息，变体由 variant 指定（缺省 info） */
  open(
    args: Omit<MessageArgs, 'key'> & { key?: string; variant?: MessageVariant },
  ): MessageCloseFn;
  /** 关闭指定消息；不传 key 关闭全部 */
  destroy(key?: string): void;
}

export interface MessageApi extends MessageInstance {
  /** 配置全局默认参数（maxCount / duration / top / pauseOnHover） */
  config(options: MessageConfigOptions): void;
  /** Hook 模式，返回 [api, contextHolder] 以消费当前 React 树上下文 */
  useMessage(
    config?: MessageConfigOptions,
  ): readonly [MessageInstance, React.ReactElement];
}

/* ===== 图标 ===== */
const variantIcons: Record<MessageVariant, React.ReactNode> = {
  success: <CheckCircleFilled size={16} />,
  error: <CloseCircleFilled size={16} />,
  warning: <WarningTriangleFilled size={16} />,
  info: <InfoCircleFilled size={16} />,
  loading: <Loading size={16} className={prefixCls('message-loading-icon')} />,
};

/* ===== 全局配置与静态容器管理 ===== */
const DEFAULT_GLOBAL_CONFIG: Required<
  Pick<MessageConfigOptions, 'duration' | 'pauseOnHover'>
> &
  Pick<MessageConfigOptions, 'maxCount' | 'top'> = {
  duration: 3000,
  pauseOnHover: true,
  maxCount: undefined,
  top: undefined,
};

let globalConfig = { ...DEFAULT_GLOBAL_CONFIG };
let containerEl: HTMLDivElement | null = null;
let rootInstance: Root | null = null;
let unmountTimer: ReturnType<typeof setTimeout> | null = null;
let messageList: MessageItem[] = [];
let messageKeyCounter = 0;

function resolveArgs(args: MessageContent, duration?: number): MessageArgs {
  if (
    args !== null &&
    typeof args === 'object' &&
    !React.isValidElement(args) &&
    'content' in args
  ) {
    const config = args as MessageArgs;
    return { ...config, duration: config.duration ?? duration };
  }
  return { content: args as React.ReactNode, duration };
}

function createMessageItem(
  variant: MessageVariant,
  args: MessageContent,
  duration: number | undefined,
  currentList: MessageItem[],
  cfg: MessageConfigOptions,
): { item: MessageItem; nextList: MessageItem[] } {
  const resolved = resolveArgs(args, duration);
  const defaultDuration = cfg.duration ?? globalConfig.duration;
  const effectiveDuration =
    resolved.duration !== undefined
      ? resolved.duration > 0
        ? resolved.duration
        : null
      : variant === 'loading'
        ? null
        : defaultDuration > 0
          ? defaultDuration
          : null;

  const existingIndex = resolved.key
    ? currentList.findIndex((m) => m.key === resolved.key)
    : -1;

  const item: MessageItem = {
    ...resolved,
    key: resolved.key ?? `aura-msg-${++messageKeyCounter}`,
    variant,
    duration: effectiveDuration,
    pauseOnHover:
      resolved.pauseOnHover ?? cfg.pauseOnHover ?? globalConfig.pauseOnHover,
    version: existingIndex >= 0 ? currentList[existingIndex].version + 1 : 0,
  };

  let nextList: MessageItem[];
  if (existingIndex >= 0) {
    nextList = currentList.map((existing, i) =>
      i === existingIndex ? item : existing,
    );
  } else {
    nextList = [...currentList, item];
    const maxCount = cfg.maxCount ?? globalConfig.maxCount;
    if (maxCount !== undefined && maxCount > 0 && nextList.length > maxCount) {
      nextList = nextList.slice(nextList.length - maxCount);
    }
  }

  return { item, nextList };
}

function getContainer(): HTMLDivElement {
  if (unmountTimer !== null) {
    clearTimeout(unmountTimer);
    unmountTimer = null;
  }
  if (!containerEl) {
    containerEl = document.createElement('div');
    containerEl.className = prefixCls('message-container');
    document.body.appendChild(containerEl);
    rootInstance = createRoot(containerEl);
  }
  if (globalConfig.top !== undefined) {
    containerEl.style.top = `${globalConfig.top}px`;
  } else {
    containerEl.style.top = '';
  }
  return containerEl;
}

function renderMessages() {
  if (typeof document === 'undefined') return;
  if (messageList.length === 0) {
    if (rootInstance) {
      rootInstance.render(<MessageList items={[]} onRemove={removeMessage} />);
      if (unmountTimer !== null) clearTimeout(unmountTimer);
      unmountTimer = setTimeout(() => {
        unmountTimer = null;
        if (messageList.length === 0 && containerEl && rootInstance) {
          rootInstance.unmount();
          if (containerEl.parentNode) {
            containerEl.parentNode.removeChild(containerEl);
          }
          containerEl = null;
          rootInstance = null;
        }
      }, 300);
    }
    return;
  }

  getContainer();
  if (rootInstance) {
    rootInstance.render(
      <MessageList items={messageList} onRemove={removeMessage} />,
    );
  }
}

function addMessage(
  variant: MessageVariant,
  args: MessageContent,
  duration?: number,
): MessageCloseFn {
  const { item, nextList } = createMessageItem(
    variant,
    args,
    duration,
    messageList,
    globalConfig,
  );
  messageList = nextList;
  renderMessages();
  return () => removeMessage(item.key);
}

function removeMessage(key: string) {
  const item = messageList.find((m) => m.key === key);
  if (!item) return;
  messageList = messageList.filter((m) => m.key !== key);
  renderMessages();
  item.onClose?.();
}

/* ===== MessageList 组件 ===== */
const MessageList: React.FC<{
  items: MessageItem[];
  onRemove: (key: string) => void;
}> = ({ items, onRemove }) => {
  return (
    <>
      {items.map((item) => (
        <MessageItemComponent
          key={item.key}
          item={item}
          onClose={() => onRemove(item.key)}
        />
      ))}
    </>
  );
};

/* ===== 单条消息组件（支持 pauseOnHover 与退场 timer 清理） ===== */
const MessageItemComponent: React.FC<{
  item: MessageItem;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);
  const remainingRef = useRef<number | null>(item.duration);
  const startTimeRef = useRef<number>(0);
  const hoveredRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clearAutoTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const triggerClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearAutoTimer();
    setLeaving(true);
    leaveTimerRef.current = setTimeout(() => {
      leaveTimerRef.current = null;
      setVisible(false);
      onCloseRef.current();
    }, 300);
  }, [clearAutoTimer]);

  const startTimer = useCallback(
    (ms: number | null) => {
      clearAutoTimer();
      if (ms === null || ms <= 0 || closingRef.current) return;
      remainingRef.current = ms;
      startTimeRef.current = Date.now();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        triggerClose();
      }, ms);
    },
    [clearAutoTimer, triggerClose],
  );

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // 组件卸载时彻底清理自动关闭与退场定时器
  useEffect(() => {
    return () => {
      clearAutoTimer();
      if (leaveTimerRef.current !== null) {
        clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    };
  }, [clearAutoTimer]);

  useEffect(() => {
    remainingRef.current = item.duration;
    if (!hoveredRef.current) {
      startTimer(item.duration);
    } else {
      clearAutoTimer();
    }
    return clearAutoTimer;
  }, [item.duration, item.version, startTimer, clearAutoTimer]);

  const handleMouseEnter = () => {
    if (!item.pauseOnHover || closingRef.current) return;
    hoveredRef.current = true;
    if (timerRef.current !== null && remainingRef.current !== null) {
      const elapsed = Date.now() - startTimeRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      clearAutoTimer();
    }
  };

  const handleMouseLeave = () => {
    if (!item.pauseOnHover || closingRef.current) return;
    hoveredRef.current = false;
    if (remainingRef.current !== null && remainingRef.current > 0) {
      startTimer(remainingRef.current);
    } else if (remainingRef.current === 0) {
      triggerClose();
    }
  };

  const cls = classNames(
    prefixCls('message'),
    prefixCls(`message-${item.variant}`),
    visible && !leaving && prefixCls('message-visible'),
    leaving && prefixCls('message-leaving'),
  );

  return (
    <div
      className={cls}
      role="status"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span className={prefixCls('message-icon')}>
        {item.icon ?? variantIcons[item.variant]}
      </span>
      <span className={prefixCls('message-content')}>{item.content}</span>
    </div>
  );
};

/* ===== useMessage Hook（消费 React 上下文） ===== */
export function useMessage(
  hookConfig?: MessageConfigOptions,
): readonly [MessageInstance, React.ReactElement] {
  const [items, setItems] = useState<MessageItem[]>([]);
  const itemsRef = useRef<MessageItem[]>(items);
  itemsRef.current = items;
  const configRef = useRef(hookConfig);
  configRef.current = hookConfig;

  const remove = useCallback((key: string) => {
    const target = itemsRef.current.find((m) => m.key === key);
    if (!target) return;
    const next = itemsRef.current.filter((m) => m.key !== key);
    itemsRef.current = next;
    setItems(next);
    target.onClose?.();
  }, []);

  const add = useCallback(
    (
      variant: MessageVariant,
      content: MessageContent,
      duration?: number,
    ): MessageCloseFn => {
      const { item, nextList } = createMessageItem(
        variant,
        content,
        duration,
        itemsRef.current,
        configRef.current ?? globalConfig,
      );
      itemsRef.current = nextList;
      setItems(nextList);
      return () => remove(item.key);
    },
    [remove],
  );

  const destroy = useCallback(
    (key?: string) => {
      if (key === undefined) {
        const snapshot = [...itemsRef.current];
        itemsRef.current = [];
        setItems([]);
        snapshot.forEach((m) => m.onClose?.());
        return;
      }
      remove(key);
    },
    [remove],
  );

  const api = useMemo<MessageInstance>(
    () => ({
      success: (content, duration) => add('success', content, duration),
      error: (content, duration) => add('error', content, duration),
      warning: (content, duration) => add('warning', content, duration),
      info: (content, duration) => add('info', content, duration),
      loading: (content, duration) => add('loading', content, duration),
      open: (args) => add(args.variant ?? 'info', args),
      destroy,
    }),
    [add, destroy],
  );

  const effectiveTop = hookConfig?.top ?? globalConfig.top;
  const holderNode =
    items.length > 0
      ? renderOverlayPortal(
          <div
            className={prefixCls('message-container')}
            style={
              effectiveTop !== undefined ? { top: effectiveTop } : undefined
            }
          >
            <MessageList items={items} onRemove={remove} />
          </div>,
        )
      : null;

  const contextHolder = <>{holderNode}</>;

  return [api, contextHolder] as const;
}

/* ===== 重置内部状态（供测试使用） ===== */
export function _resetMessageState() {
  if (unmountTimer !== null) {
    clearTimeout(unmountTimer);
    unmountTimer = null;
  }
  messageList = [];
  globalConfig = { ...DEFAULT_GLOBAL_CONFIG };
  if (rootInstance) {
    rootInstance.unmount();
  }
  if (containerEl && containerEl.parentNode) {
    containerEl.parentNode.removeChild(containerEl);
  }
  containerEl = null;
  rootInstance = null;
}

/* ===== 对外导出 ===== */
export const message: MessageApi = {
  success: (content, duration) => addMessage('success', content, duration),
  error: (content, duration) => addMessage('error', content, duration),
  warning: (content, duration) => addMessage('warning', content, duration),
  info: (content, duration) => addMessage('info', content, duration),
  loading: (content, duration) => addMessage('loading', content, duration),
  open: (args) => addMessage(args.variant ?? 'info', args),
  destroy: (key) => {
    if (key === undefined) {
      const keys = messageList.map((item) => item.key);
      keys.forEach(removeMessage);
      return;
    }
    removeMessage(key);
  },
  config: (options) => {
    globalConfig = { ...globalConfig, ...options };
    if (containerEl) {
      containerEl.style.top =
        globalConfig.top !== undefined ? `${globalConfig.top}px` : '';
    }
  },
  useMessage,
};

export default message;
