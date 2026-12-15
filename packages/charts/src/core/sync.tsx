import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/** 跨图表联动广播载荷 */
export interface ChartSyncPayload {
  /** 触发本次联动的图表实例 ID */
  sourceId: string;
  /** 高亮类目索引；null 表示离开 / 清除高亮 */
  index: number | null;
  /** 对应的 x 轴类目标签（用于多图表类目对齐） */
  label?: string | number;
}

type SyncListener = (payload: ChartSyncPayload | null) => void;

interface SyncChannel {
  state: ChartSyncPayload | null;
  listeners: Set<SyncListener>;
}

interface ChartSyncStore {
  subscribe: (group: string, listener: SyncListener) => () => void;
  publish: (group: string, payload: ChartSyncPayload | null) => void;
  getSnapshot: (group: string) => ChartSyncPayload | null;
}

function isSamePayload(
  a: ChartSyncPayload | null,
  b: ChartSyncPayload | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.sourceId === b.sourceId && a.index === b.index && a.label === b.label
  );
}

/** 创建轻量级按 group 隔离的发布订阅 store */
function createChartSyncStore(): ChartSyncStore {
  const channels = new Map<string, SyncChannel>();

  const getOrCreate = (group: string): SyncChannel => {
    let channel = channels.get(group);
    if (!channel) {
      channel = { state: null, listeners: new Set() };
      channels.set(group, channel);
    }
    return channel;
  };

  return {
    subscribe(group, listener) {
      const channel = getOrCreate(group);
      channel.listeners.add(listener);
      return () => {
        channel.listeners.delete(listener);
        if (channel.listeners.size === 0) {
          channels.delete(group);
        }
      };
    },
    publish(group, payload) {
      const channel = channels.get(group);
      if (!channel) return;
      if (isSamePayload(channel.state, payload)) return;
      channel.state = payload;
      channel.listeners.forEach((listener) => listener(payload));
    },
    getSnapshot(group) {
      return channels.get(group)?.state ?? null;
    },
  };
}

/** 模块级默认注册表：未包裹 ChartSyncProvider 时按 group 隔离生效 */
const defaultSyncStore = createChartSyncStore();

const ChartSyncContext = createContext<ChartSyncStore>(defaultSyncStore);

/** ChartSyncProvider 属性 */
export interface ChartSyncProviderProps {
  children: React.ReactNode;
}

/**
 * 跨图表联动作用域容器。
 *
 * 内部通过恒定引用的订阅 store 分发联动事件，Context 值永不变更，
 * 因此不会引发无关子组件的整树重渲染；同时为多面板或单测提供完全隔离的作用域。
 */
export function ChartSyncProvider({ children }: ChartSyncProviderProps) {
  const storeRef = useRef<ChartSyncStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createChartSyncStore();
  }
  return (
    <ChartSyncContext.Provider value={storeRef.current}>
      {children}
    </ChartSyncContext.Provider>
  );
}

ChartSyncProvider.displayName = 'ChartSyncProvider';

/** useChartSync 返回值 */
export interface UseChartSyncResult {
  /** 当前图表唯一源标识 */
  sourceId: string;
  /** 来自同组其他图表的联动载荷；无联动或已清除时为 null */
  synced: ChartSyncPayload | null;
  /** 向同组广播高亮索引与标签 */
  emit: (index: number | null, label?: string | number) => void;
  /** 清除本图表发出的联动高亮 */
  clear: () => void;
}

/**
 * 订阅并参与跨图表联动。
 * 未传入 `group` 时为空操作，不建立订阅、不产生额外渲染。
 */
export function useChartSync(group?: string): UseChartSyncResult {
  const store = useContext(ChartSyncContext);
  const sourceId = useId();
  const [synced, setSynced] = useState<ChartSyncPayload | null>(null);

  useEffect(() => {
    if (!group) {
      setSynced(null);
      return undefined;
    }

    // 若挂载时通道已有其他图表的活跃态，立即对齐
    const initial = store.getSnapshot(group);
    if (initial && initial.sourceId !== sourceId && initial.index !== null) {
      setSynced(initial);
    } else {
      setSynced(null);
    }

    const unsubscribe = store.subscribe(group, (payload) => {
      if (!payload || payload.sourceId === sourceId) {
        setSynced(null);
        return;
      }
      setSynced(payload.index === null ? null : payload);
    });

    return () => {
      unsubscribe();
      const latest = store.getSnapshot(group);
      if (latest && latest.sourceId === sourceId && latest.index !== null) {
        store.publish(group, { sourceId, index: null });
      }
    };
  }, [store, group, sourceId]);

  const emit = useCallback(
    (index: number | null, label?: string | number) => {
      if (!group) return;
      if (index === null) {
        const latest = store.getSnapshot(group);
        if (latest && latest.sourceId !== sourceId) return;
      }
      store.publish(group, { sourceId, index, label });
    },
    [store, group, sourceId],
  );

  const clear = useCallback(() => {
    if (!group) return;
    const latest = store.getSnapshot(group);
    if (latest && latest.sourceId !== sourceId) return;
    store.publish(group, { sourceId, index: null });
  }, [store, group, sourceId]);

  return { sourceId, synced, emit, clear };
}
