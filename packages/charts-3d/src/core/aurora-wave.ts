import { resolveScenePerformance, type ScenePerformance } from './performance';

/** 极光主题模式 */
export type AuroraThemeMode = 'light' | 'dark';

/** 极光性能分级档位 */
export type AuroraPerformance = ScenePerformance;

/** 解析后的极光色板配置 */
export interface AuroraPalette {
  colors: [string, string, string];
  background: string;
  glowIntensity: number;
  mode: AuroraThemeMode;
}

/** 解析后的极光网格与渲染质量配置 */
export interface AuroraQuality {
  segmentsX: number;
  segmentsZ: number;
  dpr: [number, number];
  frameFactor: number;
  antialias: boolean;
}

function readToken(token: string, fallback: string): string {
  if (
    typeof getComputedStyle !== 'function' ||
    typeof document === 'undefined'
  ) {
    return fallback;
  }
  return (
    getComputedStyle(document.documentElement).getPropertyValue(token).trim() ||
    fallback
  );
}

function pickColor(value: string | undefined, fallback: string): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return s || fallback;
}

/** 解析极光三色色带、背景底色与发光强度（纯函数，不依赖 React） */
export function resolveAuroraPalette(
  mode: AuroraThemeMode = 'dark',
  colors?: [string, string, string],
): AuroraPalette {
  const m: AuroraThemeMode = mode === 'light' ? 'light' : 'dark';
  const dark = m === 'dark';
  const defaults: [string, string, string] = dark
    ? [
        readToken('--aura-primary-500', '#a855f7'),
        readToken('--aura-info', '#38bdf8'),
        readToken('--aura-primary-300', '#c4b5fd'),
      ]
    : [
        readToken('--aura-primary-600', '#7c3aed'),
        readToken('--aura-info', '#0ea5e9'),
        readToken('--aura-primary-300', '#d8b4fe'),
      ];
  return {
    colors: [
      pickColor(colors?.[0], defaults[0]),
      pickColor(colors?.[1], defaults[1]),
      pickColor(colors?.[2], defaults[2]),
    ],
    background: readToken('--aura-bg', dark ? '#070b18' : '#f8fafc'),
    glowIntensity: dark ? 1.15 : 0.72,
    mode: m,
  };
}

/** 解析极光网格细分密度、DPR 上限与动画帧率因子（纯函数，不依赖 React） */
export function resolveAuroraQuality(
  performance: AuroraPerformance = 'auto',
  deviceMemory?: number,
  hardwareConcurrency?: number,
): AuroraQuality {
  const { dpr, antialias, maxPixelRatio } = resolveScenePerformance(
    performance,
    { deviceMemory, hardwareConcurrency },
  );
  if (maxPixelRatio <= 1) {
    return {
      segmentsX: 36,
      segmentsZ: 18,
      dpr,
      frameFactor: 0.65,
      antialias,
    };
  }
  if (maxPixelRatio <= 1.5) {
    return {
      segmentsX: 64,
      segmentsZ: 32,
      dpr,
      frameFactor: 0.85,
      antialias,
    };
  }
  return { segmentsX: 96, segmentsZ: 48, dpr, frameFactor: 1, antialias };
}

/** 确定性多层正弦波叠加高度模型（与 GLSL Vertex Shader 同源） */
export function computeAuroraWaveHeight(
  x: number,
  z: number,
  time: number,
  amplitude: number,
  frequency: number,
): number {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    !Number.isFinite(time) ||
    !Number.isFinite(amplitude) ||
    !Number.isFinite(frequency) ||
    amplitude === 0
  ) {
    return 0;
  }
  const w =
    Math.sin(x * 0.45 * frequency + time * 0.9) * 0.55 +
    Math.cos(z * 0.55 * frequency - time * 0.72 + x * 0.22 * frequency) * 0.3 +
    Math.sin((x * 0.32 - z * 0.48) * frequency + time * 1.18) * 0.15;
  const h = w * amplitude;
  return h === 0 ? 0 : h;
}
