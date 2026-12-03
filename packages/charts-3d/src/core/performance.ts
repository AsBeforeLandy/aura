/** 3D 场景性能档位 */
export type ScenePerformance = 'auto' | 'high' | 'low';

/** 硬件探测覆盖项 */
export interface ScenePerformanceOptions {
  hardwareConcurrency?: number;
  deviceMemory?: number;
}

/** 规范化后的 WebGL 渲染性能参数 */
export interface ResolvedScenePerformance {
  dpr: [number, number];
  antialias: boolean;
  maxPixelRatio: number;
}

function readMetric(
  explicit: number | undefined,
  key: 'hardwareConcurrency' | 'deviceMemory',
): number | undefined {
  if (typeof explicit === 'number' && Number.isFinite(explicit)) {
    return explicit;
  }
  if (typeof navigator === 'undefined') return undefined;
  const raw = (navigator as unknown as Record<string, unknown>)[key];
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : undefined;
}

/** 解析 3D 场景硬件性能分级配置（纯函数，SSR 安全） */
export function resolveScenePerformance(
  performance: ScenePerformance = 'auto',
  opts?: ScenePerformanceOptions,
): ResolvedScenePerformance {
  if (performance === 'low') {
    return { dpr: [1, 1], antialias: false, maxPixelRatio: 1 };
  }
  if (performance === 'high') {
    return { dpr: [1, 2], antialias: true, maxPixelRatio: 2 };
  }
  const cores = readMetric(opts?.hardwareConcurrency, 'hardwareConcurrency');
  const mem = readMetric(opts?.deviceMemory, 'deviceMemory');
  if ((cores !== undefined && cores <= 4) || (mem !== undefined && mem <= 4)) {
    return { dpr: [1, 1.5], antialias: true, maxPixelRatio: 1.5 };
  }
  return { dpr: [1, 2], antialias: true, maxPixelRatio: 2 };
}
