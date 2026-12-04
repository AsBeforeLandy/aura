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
  Close,
} from '@aura-react-comp/icons';
import { renderOverlayPortal } from '../_utils/overlay';
import { useLocale } from '../locale';
import './index.less';

/* ===== 类型定义 ===== */
export type NotificationVariant =
  'default' | 'success' | 'warning' | 'error' | 'info';

export type NotificationPlacement =
  'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export interface NotificationOptions {
  /** 通知标题，支持任意 ReactNode */
  title?: React.ReactNode;
  /** 通知内容（必填），支持任意 ReactNode */
  content: React.ReactNode;
  /** 唯一标识；重复调用同 key 会原位更新（不重新弹出新通知），并重置自动关闭计时 */
  key?: string;
  /** 自动关闭延时（毫秒）；0 表示不自动关闭 */
  duration?: number;
  /** 鼠标悬停时是否暂停自动关闭倒计时
   *  @default true
   */
  pauseOnHover?: boolean;
  /** 通知类型 */
  variant?: NotificationVariant;
  /** 弹出位置 */
  placement?: NotificationPlacement;
  /** 底部操作区（按钮组等） */
  actions?: React.ReactNode;
  /** 关闭回调（自动关闭 / 手动关闭 / destroy 均触发） */
  onClose?: () => void;
}

/** 通知全局配置项 */
export interface NotificationConfigOptions {
  /** 最大同时展示条数，超过时自动裁剪最早通知 */
  maxCount?: number;
  /** 默认弹出方位
   *  @default 'topRight'
   */
  placement?: NotificationPlacement;
  /** 默认自动关闭时长（毫秒）
   *  @default 4500
   */
  duration?: number;
  /** 全局默认是否开启悬停暂停倒计时
   *  @default true
   */
  pauseOnHover?: boolean;
}

interface NotificationItem extends Omit<NotificationOptions, 'duration'> {
  key: string;
  _placement: NotificationPlacement;
  /** 实际生效时长；null = 不自动关闭 */
  duration: number | null;
  pauseOnHover: boolean;
  /** 每次同 key 更新时自增，用于重置自动关闭计时器 */
  version: number;
}

/** 关闭单条通知句柄 */
export type NotificationCloseFn = () => void;

export interface NotificationInstance {
  open(options: NotificationOptions): NotificationCloseFn;
  success(options: Omit<NotificationOptions, 'variant'>): NotificationCloseFn;
  error(options: Omit<NotificationOptions, 'variant'>): NotificationCloseFn;
  warning(options: Omit<NotificationOptions, 'variant'>): NotificationCloseFn;
  info(options: Omit<NotificationOptions, 'variant'>): NotificationCloseFn;
  /** 关闭指定通知；不传 key 关闭全部 */
  destroy(key?: string): void;
}

export interface NotificationApi extends NotificationInstance {
  /** 配置全局默认参数（maxCount / placement / duration / pauseOnHover） */
  config(options: NotificationConfigOptions): void;
  /** Hook 模式，返回 [api, contextHolder] 消费当前 React 上下文 */
  useNotification(
    config?: NotificationConfigOptions,
  ): readonly [NotificationInstance, React.ReactElement];
}

/* ===== 图标 ===== */
const variantIcons: Record<NotificationVariant, React.ReactNode> = {
  default: null,
  success: <CheckCircleFilled size={18} />,
  error: <CloseCircleFilled size={18} />,
  warning: <WarningTriangleFilled size={18} />,
  info: <InfoCircleFilled size={18} />,
};

/* ===== 全局配置与容器管理 ===== */
const DEFAULT_GLOBAL_CONFIG: Required<
  Pick<NotificationConfigOptions, 'placement' | 'duration' | 'pauseOnHover'>
> &
  Pick<NotificationConfigOptions, 'maxCount'> = {
  placement: 'topRight',
  duration: 4500,
  pauseOnHover: true,
  maxCount: undefined,
};

let globalConfig = { ...DEFAULT_GLOBAL_CONFIG };
const containers: Map<
  NotificationPlacement,
  {
    el: HTMLDivElement;
    root: Root;
    cleanupTimer: ReturnType<typeof setTimeout> | null;
  }
> = new Map();
let notificationList: NotificationItem[] = [];
let notificationKeyCounter = 0;

function createNotificationItem(
  options: NotificationOptions & { _variantOverride?: NotificationVariant },
  currentList: NotificationItem[],
  cfg: NotificationConfigOptions,
): { item: NotificationItem; nextList: NotificationItem[] } {
  const variant = options._variantOverride ?? options.variant ?? 'default';
  const placement =
    options.placement ?? cfg.placement ?? globalConfig.placement;
  const defaultDuration = cfg.duration ?? globalConfig.duration;
  const duration =
    options.duration !== undefined
      ? options.duration > 0
        ? options.duration
        : null
      : defaultDuration > 0
        ? defaultDuration
        : null;

  const existingIndex = options.key
    ? currentList.findIndex((n) => n.key === options.key)
    : -1;

  const item: NotificationItem = {
    ...options,
    key: options.key ?? `aura-notify-${++notificationKeyCounter}`,
    variant,
    _placement: placement,
    duration,
    pauseOnHover:
      options.pauseOnHover ?? cfg.pauseOnHover ?? globalConfig.pauseOnHover,
    version: existingIndex >= 0 ? currentList[existingIndex].version + 1 : 0,
  };

  let nextList: NotificationItem[];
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

function getContainer(placement: NotificationPlacement) {
  const existing = containers.get(placement);
  if (existing) {
    if (existing.cleanupTimer !== null) {
      clearTimeout(existing.cleanupTimer);
      existing.cleanupTimer = null;
    }
    return existing;
  }

  const el = document.createElement('div');
  el.className = classNames(
    prefixCls('notification-container'),
    prefixCls(`notification-container-${placement}`),
  );
  document.body.appendChild(el);
  const root = createRoot(el);
  const record = { el, root, cleanupTimer: null };
  containers.set(placement, record);
  return record;
}

function renderNotifications() {
  if (typeof document === 'undefined') return;
  const groups: Map<NotificationPlacement, NotificationItem[]> = new Map();
  notificationList.forEach((item) => {
    const placement = item._placement;
    if (!groups.has(placement)) groups.set(placement, []);
    groups.get(placement)!.push(item);
  });

  // 渲染有内容的容器
  groups.forEach((items, placement) => {
    const { root } = getContainer(placement);
    root.render(
      <NotificationList items={items} onRemove={removeNotification} />,
    );
  });

  // 清空并延迟卸载空容器
  containers.forEach((container, placement) => {
    if (!groups.has(placement)) {
      container.root.render(
        <NotificationList items={[]} onRemove={removeNotification} />,
      );
      if (container.cleanupTimer !== null) {
        clearTimeout(container.cleanupTimer);
      }
      container.cleanupTimer = setTimeout(() => {
        container.cleanupTimer = null;
        if (!notificationList.some((n) => n._placement === placement)) {
          container.root.unmount();
          if (container.el.parentNode) {
            document.body.removeChild(container.el);
          }
          containers.delete(placement);
        }
      }, 400);
    }
  });
}

function addNotification(
  options: NotificationOptions & { _variantOverride?: NotificationVariant },
): NotificationCloseFn {
  const { item, nextList } = createNotificationItem(
    options,
    notificationList,
    globalConfig,
  );
  notificationList = nextList;
  renderNotifications();
  return () => removeNotification(item.key);
}

function removeNotification(key: string) {
  const item = notificationList.find((n) => n.key === key);
  if (!item) return;
  notificationList = notificationList.filter((n) => n.key !== key);
  renderNotifications();
  item.onClose?.();
}

function destroyNotifications(key?: string) {
  if (key === undefined) {
    const keys = notificationList.map((n) => n.key);
    keys.forEach(removeNotification);
    return;
  }
  removeNotification(key);
}

/* ===== NotificationList 组件 ===== */
const NotificationList: React.FC<{
  items: NotificationItem[];
  onRemove: (key: string) => void;
}> = ({ items, onRemove }) => {
  return (
    <>
      {items.map((item) => (
        <NotificationItemComponent
          key={item.key}
          item={item}
          onClose={() => onRemove(item.key)}
        />
      ))}
    </>
  );
};

/* ===== 单条通知组件（role="status"、防重入关闭、pauseOnHover、i18n） ===== */
const NotificationItemComponent: React.FC<{
  item: NotificationItem;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const locale = useLocale();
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

  const handleClose = useCallback(() => {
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
        handleClose();
      }, ms);
    },
    [clearAutoTimer, handleClose],
  );

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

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
      handleClose();
    }
  };

  const cls = classNames(
    prefixCls('notification'),
    prefixCls(`notification-${item.variant ?? 'default'}`),
    visible && !leaving && prefixCls('notification-visible'),
    leaving && prefixCls('notification-leaving'),
  );

  return (
    <div
      className={cls}
      role="status"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {item.variant && item.variant !== 'default' && (
        <span className={prefixCls('notification-icon')}>
          {variantIcons[item.variant]}
        </span>
      )}
      <div className={prefixCls('notification-body')}>
        {item.title && (
          <div className={prefixCls('notification-title')}>{item.title}</div>
        )}
        <div className={prefixCls('notification-content')}>{item.content}</div>
        {item.actions && (
          <div className={prefixCls('notification-actions')}>
            {item.actions}
          </div>
        )}
      </div>
      <button
        type="button"
        className={prefixCls('notification-close')}
        onClick={handleClose}
        aria-label={locale.notification.closeAriaLabel}
      >
        <Close size={14} />
      </button>
    </div>
  );
};

/* ===== useNotification Hook（消费 React 上下文） ===== */
export function useNotification(
  hookConfig?: NotificationConfigOptions,
): readonly [NotificationInstance, React.ReactElement] {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const itemsRef = useRef<NotificationItem[]>(items);
  itemsRef.current = items;
  const configRef = useRef(hookConfig);
  configRef.current = hookConfig;

  const remove = useCallback((key: string) => {
    const target = itemsRef.current.find((n) => n.key === key);
    if (!target) return;
    const next = itemsRef.current.filter((n) => n.key !== key);
    itemsRef.current = next;
    setItems(next);
    target.onClose?.();
  }, []);

  const add = useCallback(
    (
      options: NotificationOptions & {
        _variantOverride?: NotificationVariant;
      },
    ): NotificationCloseFn => {
      const { item, nextList } = createNotificationItem(
        options,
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
        snapshot.forEach((n) => n.onClose?.());
        return;
      }
      remove(key);
    },
    [remove],
  );

  const api = useMemo<NotificationInstance>(
    () => ({
      open: (options) => add(options),
      success: (options) => add({ ...options, _variantOverride: 'success' }),
      error: (options) => add({ ...options, _variantOverride: 'error' }),
      warning: (options) => add({ ...options, _variantOverride: 'warning' }),
      info: (options) => add({ ...options, _variantOverride: 'info' }),
      destroy,
    }),
    [add, destroy],
  );

  const grouped = useMemo(() => {
    const map = new Map<NotificationPlacement, NotificationItem[]>();
    items.forEach((item) => {
      const list = map.get(item._placement) ?? [];
      list.push(item);
      map.set(item._placement, list);
    });
    return Array.from(map.entries());
  }, [items]);

  const contextHolder = (
    <>
      {grouped.map(([placement, groupItems]) =>
        renderOverlayPortal(
          <div
            key={placement}
            className={classNames(
              prefixCls('notification-container'),
              prefixCls(`notification-container-${placement}`),
            )}
          >
            <NotificationList items={groupItems} onRemove={remove} />
          </div>,
        ),
      )}
    </>
  );

  return [api, contextHolder] as const;
}

/* ===== 重置内部状态（供测试使用） ===== */
export function _resetNotificationState() {
  notificationList = [];
  globalConfig = { ...DEFAULT_GLOBAL_CONFIG };
  containers.forEach((container) => {
    if (container.cleanupTimer !== null) {
      clearTimeout(container.cleanupTimer);
    }
    container.root.unmount();
    if (container.el.parentNode) {
      container.el.parentNode.removeChild(container.el);
    }
  });
  containers.clear();
}

/* ===== 对外导出 ===== */
export const notification: NotificationApi = {
  open: (options) => addNotification(options),
  success: (options) =>
    addNotification({ ...options, _variantOverride: 'success' }),
  error: (options) =>
    addNotification({ ...options, _variantOverride: 'error' }),
  warning: (options) =>
    addNotification({ ...options, _variantOverride: 'warning' }),
  info: (options) => addNotification({ ...options, _variantOverride: 'info' }),
  destroy: (key) => destroyNotifications(key),
  config: (options) => {
    globalConfig = { ...globalConfig, ...options };
  },
  useNotification,
};

export default notification;
