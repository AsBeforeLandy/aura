import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Flex,
  Input,
  Progress,
  Tag,
} from '@aura-react-comp/design';
import type { ThemeMode, ThemePalette } from '@aura-react-comp/design';

type DensityMode = 'comfortable' | 'compact';
type SurfaceKey = `${ThemeMode}-${ThemePalette}`;
type RgbTuple = readonly [number, number, number];

interface ColorPreset {
  label: string;
  hex: string;
}

const DEFAULT_MODE: ThemeMode = 'light';
const DEFAULT_PALETTE: ThemePalette = 'violet';
const DEFAULT_RADIUS_MD = 10;
const DEFAULT_DENSITY: DensityMode = 'comfortable';

const PALETTE_META: Record<ThemePalette, { label: string; anchorHex: string }> =
  {
    violet: { label: '紫罗兰 Violet', anchorHex: '#7c3aed' },
    ocean: { label: '海洋蓝 Ocean', anchorHex: '#2563eb' },
    sunset: { label: '落日橙 Sunset', anchorHex: '#ea580c' },
  };

const COLOR_PRESETS: readonly ColorPreset[] = [
  { label: '紫罗兰', hex: '#7c3aed' },
  { label: '海洋蓝', hex: '#2563eb' },
  { label: '落日橙', hex: '#ea580c' },
  { label: '翡翠绿', hex: '#059669' },
  { label: '玫瑰红', hex: '#e11d48' },
  { label: '靛蓝青', hex: '#4f46e5' },
];

/**
 * 与 packages/design/src/theme/tokens.css 严格对齐的 6 套双轴基准表面令牌。
 * 显式注入局部预览沙箱后，无论外层文档站处于何种亮暗模式，沙箱内均可完全独立预览。
 */
const SURFACE_BASE_TOKENS: Record<SurfaceKey, Record<string, string>> = {
  'light-violet': {
    '--aura-bg': '#ffffff',
    '--aura-bg-secondary': '#f9fafb',
    '--aura-bg-tertiary': '#f3f4f6',
    '--aura-text': '#111827',
    '--aura-text-secondary': '#6b7280',
    '--aura-text-tertiary': '#9ca3af',
    '--aura-text-inverse': '#ffffff',
    '--aura-border': '#e5e7eb',
    '--aura-border-hover': '#d1d5db',
    '--aura-success': '#10b981',
    '--aura-success-light': '#d1fae5',
    '--aura-warning': '#f59e0b',
    '--aura-warning-light': '#fef3c7',
    '--aura-error': '#ef4444',
    '--aura-error-light': '#fee2e2',
    '--aura-info': '#3b82f6',
    '--aura-info-light': '#dbeafe',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  },
  'dark-violet': {
    '--aura-bg': '#0f0c29',
    '--aura-bg-secondary': '#1a1a3e',
    '--aura-bg-tertiary': '#252550',
    '--aura-text': '#f3f4f6',
    '--aura-text-secondary': '#9ca3af',
    '--aura-text-tertiary': '#6b7280',
    '--aura-text-inverse': '#111827',
    '--aura-border': 'rgba(139, 92, 246, 0.24)',
    '--aura-border-hover': 'rgba(139, 92, 246, 0.42)',
    '--aura-success': '#34d399',
    '--aura-success-light': 'rgba(16, 185, 129, 0.15)',
    '--aura-warning': '#fbbf24',
    '--aura-warning-light': 'rgba(245, 158, 11, 0.15)',
    '--aura-error': '#f87171',
    '--aura-error-light': 'rgba(239, 68, 68, 0.15)',
    '--aura-info': '#60a5fa',
    '--aura-info-light': 'rgba(59, 130, 246, 0.15)',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
  },
  'light-ocean': {
    '--aura-bg': '#ffffff',
    '--aura-bg-secondary': '#f8fafc',
    '--aura-bg-tertiary': '#f1f5f9',
    '--aura-text': '#0f172a',
    '--aura-text-secondary': '#64748b',
    '--aura-text-tertiary': '#94a3b8',
    '--aura-text-inverse': '#ffffff',
    '--aura-border': '#e2e8f0',
    '--aura-border-hover': '#cbd5e1',
    '--aura-success': '#10b981',
    '--aura-success-light': '#d1fae5',
    '--aura-warning': '#f59e0b',
    '--aura-warning-light': '#fef3c7',
    '--aura-error': '#ef4444',
    '--aura-error-light': '#fee2e2',
    '--aura-info': '#3b82f6',
    '--aura-info-light': '#dbeafe',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  },
  'dark-ocean': {
    '--aura-bg': '#0b1120',
    '--aura-bg-secondary': '#131f38',
    '--aura-bg-tertiary': '#1c2d52',
    '--aura-text': '#f1f5f9',
    '--aura-text-secondary': '#94a3b8',
    '--aura-text-tertiary': '#64748b',
    '--aura-text-inverse': '#0f172a',
    '--aura-border': 'rgba(96, 165, 250, 0.24)',
    '--aura-border-hover': 'rgba(96, 165, 250, 0.42)',
    '--aura-success': '#34d399',
    '--aura-success-light': 'rgba(16, 185, 129, 0.15)',
    '--aura-warning': '#fbbf24',
    '--aura-warning-light': 'rgba(245, 158, 11, 0.15)',
    '--aura-error': '#f87171',
    '--aura-error-light': 'rgba(239, 68, 68, 0.15)',
    '--aura-info': '#60a5fa',
    '--aura-info-light': 'rgba(59, 130, 246, 0.15)',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
  },
  'light-sunset': {
    '--aura-bg': '#ffffff',
    '--aura-bg-secondary': '#fafaf9',
    '--aura-bg-tertiary': '#f5f5f4',
    '--aura-text': '#1c1917',
    '--aura-text-secondary': '#78716c',
    '--aura-text-tertiary': '#a8a29e',
    '--aura-text-inverse': '#ffffff',
    '--aura-border': '#e7e5e4',
    '--aura-border-hover': '#d6d3d1',
    '--aura-success': '#10b981',
    '--aura-success-light': '#d1fae5',
    '--aura-warning': '#ca8a04',
    '--aura-warning-light': '#fef3c7',
    '--aura-error': '#dc2626',
    '--aura-error-light': '#fee2e2',
    '--aura-info': '#3b82f6',
    '--aura-info-light': '#dbeafe',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  },
  'dark-sunset': {
    '--aura-bg': '#191210',
    '--aura-bg-secondary': '#241a14',
    '--aura-bg-tertiary': '#31241b',
    '--aura-text': '#f5f5f4',
    '--aura-text-secondary': '#a8a29e',
    '--aura-text-tertiary': '#78716c',
    '--aura-text-inverse': '#1c1917',
    '--aura-border': 'rgba(251, 146, 60, 0.24)',
    '--aura-border-hover': 'rgba(251, 146, 60, 0.42)',
    '--aura-success': '#34d399',
    '--aura-success-light': 'rgba(16, 185, 129, 0.15)',
    '--aura-warning': '#fbbf24',
    '--aura-warning-light': 'rgba(202, 138, 4, 0.15)',
    '--aura-error': '#f87171',
    '--aura-error-light': 'rgba(220, 38, 38, 0.15)',
    '--aura-info': '#60a5fa',
    '--aura-info-light': 'rgba(59, 130, 246, 0.15)',
    '--aura-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
    '--aura-shadow-md':
      '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
  },
};

/** 将 #rrggbb 解析为 RGB 三元组，异常值回退默认紫罗兰主锚 */
function hexToRgb(hex: string): RgbTuple {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [124, 58, 237];
  }
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/** 将 RGB 三元组格式化为小写 #rrggbb */
function rgbToHex(rgb: RgbTuple): string {
  const clamp = (channel: number) =>
    Math.max(0, Math.min(255, Math.round(channel)));
  return `#${rgb.map((c) => clamp(c).toString(16).padStart(2, '0')).join('')}`;
}

/** 将基色与目标色（黑/白）按比例线性混合 */
function mixHex(hex: string, target: RgbTuple, ratio: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex([
    r + (target[0] - r) * ratio,
    g + (target[1] - g) * ratio,
    b + (target[2] - b) * ratio,
  ]);
}

/** hex 转为 rgba() 字符串 */
function toRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface DerivedPrimaryScale {
  tokens: Record<string, string>;
  swatches: readonly { label: string; token: string; value: string }[];
}

/** 根据用户主锚色与明暗模式计算衍生主色阶及 AI / 光晕派生令牌 */
function derivePrimaryScale(
  anchorHex: string,
  mode: ThemeMode,
): DerivedPrimaryScale {
  const white: RgbTuple = [255, 255, 255];
  const black: RgbTuple = [12, 10, 24];

  const primary50 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.94)
      : mixHex(anchorHex, black, 0.65);
  const primary100 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.86)
      : mixHex(anchorHex, black, 0.5);
  const primary200 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.72)
      : mixHex(anchorHex, black, 0.35);
  const primary300 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.56)
      : mixHex(anchorHex, black, 0.18);
  const primary400 =
    mode === 'light' ? mixHex(anchorHex, white, 0.38) : anchorHex;

  // 亮色：700 为主视觉锚点；暗色：倒序提亮，确保暗底下的按钮文字对比度
  const primary500 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.24)
      : mixHex(anchorHex, white, 0.16);
  const primary600 =
    mode === 'light'
      ? mixHex(anchorHex, white, 0.12)
      : mixHex(anchorHex, white, 0.36);
  const primary700 =
    mode === 'light' ? anchorHex : mixHex(anchorHex, white, 0.58);
  const primary800 =
    mode === 'light'
      ? mixHex(anchorHex, black, 0.16)
      : mixHex(anchorHex, white, 0.74);

  const xAccent = mode === 'dark' ? primary600 : primary700;
  const glow = `0 0 20px ${toRgba(anchorHex, mode === 'dark' ? 0.4 : 0.3)}`;

  return {
    tokens: {
      '--aura-primary-50': primary50,
      '--aura-primary-100': primary100,
      '--aura-primary-200': primary200,
      '--aura-primary-300': primary300,
      '--aura-primary-400': primary400,
      '--aura-primary-500': primary500,
      '--aura-primary-600': primary600,
      '--aura-primary-700': primary700,
      '--aura-primary-800': primary800,
      '--aura-selection-bg': toRgba(primary700, 0.22),
      '--aura-shadow-glow': glow,
      '--aura-x-accent': xAccent,
      '--aura-x-accent-soft': toRgba(xAccent, mode === 'dark' ? 0.12 : 0.08),
      '--aura-x-bubble-border': toRgba(xAccent, mode === 'dark' ? 0.35 : 0.22),
      '--aura-x-focus-ring': `0 0 0 3px ${toRgba(xAccent, mode === 'dark' ? 0.28 : 0.16)}`,
    },
    swatches: [
      { label: '500', token: '--aura-primary-500', value: primary500 },
      { label: '600', token: '--aura-primary-600', value: primary600 },
      { label: '700 (锚)', token: '--aura-primary-700', value: primary700 },
      { label: '800', token: '--aura-primary-800', value: primary800 },
      { label: 'X Accent', token: '--aura-x-accent', value: xAccent },
    ],
  };
}

/** 计算密度对应的间距令牌覆写 */
function getDensityTokens(density: DensityMode): Record<string, string> {
  if (density === 'compact') {
    return {
      '--aura-spacing-2': '6px',
      '--aura-spacing-3': '8px',
      '--aura-spacing-4': '12px',
      '--aura-spacing-6': '16px',
    };
  }
  return {
    '--aura-spacing-2': '8px',
    '--aura-spacing-3': '12px',
    '--aura-spacing-4': '16px',
    '--aura-spacing-6': '24px',
  };
}

/** 构造可直接粘贴到业务项目的 CSS 覆写代码块 */
function buildExportCss(params: {
  mode: ThemeMode;
  palette: ThemePalette;
  primaryTokens: Record<string, string>;
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  density: DensityMode;
}): string {
  const {
    mode,
    palette,
    primaryTokens,
    radiusSm,
    radiusMd,
    radiusLg,
    density,
  } = params;
  const selector =
    mode === 'dark'
      ? `[data-mode="dark"][data-palette="${palette}"]`
      : palette === 'violet'
        ? ':root'
        : `:root, [data-palette="${palette}"]`;

  const lines = [
    `/* Aura Theme Studio 导出（${mode} × ${palette} / ${density === 'compact' ? '紧凑' : '舒适'}） */`,
    `${selector} {`,
    `  --aura-primary-500: ${primaryTokens['--aura-primary-500']};`,
    `  --aura-primary-600: ${primaryTokens['--aura-primary-600']};`,
    `  --aura-primary-700: ${primaryTokens['--aura-primary-700']};`,
    `  --aura-primary-800: ${primaryTokens['--aura-primary-800']};`,
    `  --aura-selection-bg: ${primaryTokens['--aura-selection-bg']};`,
    `  --aura-shadow-glow: ${primaryTokens['--aura-shadow-glow']};`,
    `  --aura-x-accent: ${primaryTokens['--aura-x-accent']};`,
    `  --aura-x-accent-soft: ${primaryTokens['--aura-x-accent-soft']};`,
    `  --aura-x-bubble-border: ${primaryTokens['--aura-x-bubble-border']};`,
    `  --aura-x-focus-ring: ${primaryTokens['--aura-x-focus-ring']};`,
    `  --aura-radius-sm: ${radiusSm}px;`,
    `  --aura-radius-md: ${radiusMd}px;`,
    `  --aura-radius-lg: ${radiusLg}px;`,
  ];

  if (density === 'compact') {
    lines.push(
      '  --aura-spacing-2: 6px;',
      '  --aura-spacing-3: 8px;',
      '  --aura-spacing-4: 12px;',
      '  --aura-spacing-6: 16px;',
    );
  }

  lines.push('}');
  return lines.join('\n');
}

/** 文档站在线交互式主题定制器（Theme Studio） */
export default function ThemeStudioDemo() {
  const [mode, setMode] = useState<ThemeMode>(DEFAULT_MODE);
  const [palette, setPalette] = useState<ThemePalette>(DEFAULT_PALETTE);
  const [primaryHex, setPrimaryHex] = useState<string>(
    PALETTE_META[DEFAULT_PALETTE].anchorHex,
  );
  const [radiusMd, setRadiusMd] = useState<number>(DEFAULT_RADIUS_MD);
  const [density, setDensity] = useState<DensityMode>(DEFAULT_DENSITY);
  const [previewInput, setPreviewInput] = useState<string>(
    'Aura Design Tokens 实时预览',
  );
  const [progress, setProgress] = useState<number>(72);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const radiusSm = Math.max(2, Math.round(radiusMd * 0.6));
  const radiusLg = Math.min(28, Math.round(radiusMd * 1.4));

  const derived = useMemo(
    () => derivePrimaryScale(primaryHex, mode),
    [primaryHex, mode],
  );

  const densityTokens = useMemo(() => getDensityTokens(density), [density]);

  const sandboxStyle = useMemo<React.CSSProperties>(() => {
    const surfaceKey: SurfaceKey = `${mode}-${palette}`;
    const mergedVars: Record<string, string> = {
      ...SURFACE_BASE_TOKENS[surfaceKey],
      ...derived.tokens,
      ...densityTokens,
      '--aura-radius-sm': `${radiusSm}px`,
      '--aura-radius-md': `${radiusMd}px`,
      '--aura-radius-lg': `${radiusLg}px`,
    };
    return {
      ...(mergedVars as React.CSSProperties),
      padding: density === 'compact' ? '14px' : '20px',
      borderRadius: 'var(--aura-radius-lg)',
      border: '1px solid var(--aura-border)',
      background: 'var(--aura-bg-secondary)',
      color: 'var(--aura-text)',
      boxShadow: 'var(--aura-shadow-glow)',
      transition:
        'background var(--aura-duration-normal) var(--aura-easing), border-color var(--aura-duration-normal) var(--aura-easing)',
    };
  }, [
    mode,
    palette,
    derived.tokens,
    densityTokens,
    radiusSm,
    radiusMd,
    radiusLg,
    density,
  ]);

  const generatedCss = useMemo(
    () =>
      buildExportCss({
        mode,
        palette,
        primaryTokens: derived.tokens,
        radiusSm,
        radiusMd,
        radiusLg,
        density,
      }),
    [mode, palette, derived.tokens, radiusSm, radiusMd, radiusLg, density],
  );

  const handlePaletteChange = useCallback((nextPalette: ThemePalette) => {
    setPalette(nextPalette);
    setPrimaryHex(PALETTE_META[nextPalette].anchorHex);
  }, []);

  const handleReset = useCallback(() => {
    setMode(DEFAULT_MODE);
    setPalette(DEFAULT_PALETTE);
    setPrimaryHex(PALETTE_META[DEFAULT_PALETTE].anchorHex);
    setRadiusMd(DEFAULT_RADIUS_MD);
    setDensity(DEFAULT_DENSITY);
    setProgress(72);
    setPreviewInput('Aura Design Tokens 实时预览');
  }, []);

  const handleCopyCss = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedCss);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = generatedCss;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }

    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopyStatus('idle');
    }, 2000);
  }, [generatedCss]);

  const controlSize = density === 'compact' ? 'sm' : 'md';
  const layoutGap = density === 'compact' ? 'sm' : 'md';

  const sectionCardStyle: React.CSSProperties = {
    padding: 'var(--aura-spacing-4)',
    borderRadius: 'var(--aura-radius-lg)',
    border: '1px solid var(--aura-border)',
    background: 'var(--aura-bg-secondary)',
    color: 'var(--aura-text)',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 'var(--aura-font-size-xs)',
    fontWeight: 600,
    color: 'var(--aura-text-secondary)',
    marginBottom: 'var(--aura-spacing-2)',
  };

  const segmentBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 12px',
    borderRadius: 'var(--aura-radius-sm)',
    border: `1px solid ${active ? 'var(--aura-primary-700)' : 'var(--aura-border)'}`,
    background: active ? 'var(--aura-primary-700)' : 'var(--aura-bg)',
    color: active ? 'var(--aura-text-inverse)' : 'var(--aura-text)',
    fontSize: 'var(--aura-font-size-xs)',
    fontWeight: active ? 600 : 400,
    cursor: 'pointer',
    transition: 'all var(--aura-duration-fast) var(--aura-easing)',
  });

  return (
    <Flex direction="column" gap="md">
      {/* 顶部控制面板：完全消费外层 var(--aura-*)，不硬编码布局背景 */}
      <div style={sectionCardStyle} role="region" aria-label="主题参数配置面板">
        <Flex direction="column" gap="md">
          <Flex justify="between" align="center" wrap="wrap" gap="sm">
            <div>
              <div
                style={{
                  fontSize: 'var(--aura-font-size-lg)',
                  fontWeight: 600,
                  color: 'var(--aura-text)',
                }}
              >
                Aura Theme Studio
              </div>
              <div
                style={{
                  fontSize: 'var(--aura-font-size-xs)',
                  color: 'var(--aura-text-secondary)',
                  marginTop: '2px',
                }}
              >
                所有调整仅作用于下方局部预览沙箱，不影响外层文档站页面
              </div>
            </div>
            <Flex gap="sm" align="center" wrap="wrap">
              <Button
                size="sm"
                variant="default"
                onClick={handleReset}
                aria-label="重置主题定制参数为默认值"
              >
                重置默认
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={handleCopyCss}
                aria-label="复制当前生成的 CSS Tokens 代码"
              >
                {copyStatus === 'copied' ? '已复制 CSS' : '一键复制 CSS'}
              </Button>
            </Flex>
          </Flex>

          {/* 轴一 / 轴二 / 密度 */}
          <Flex wrap="wrap" gap="lg" align="start">
            <div>
              <span id="studio-mode-label" style={labelStyle}>
                明暗模式（data-mode）
              </span>
              <div
                role="group"
                aria-labelledby="studio-mode-label"
                style={{ display: 'flex', gap: 'var(--aura-spacing-2)' }}
              >
                {(['light', 'dark'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={mode === item}
                    aria-label={
                      item === 'light' ? '切换为亮色模式' : '切换为暗色模式'
                    }
                    style={segmentBtnStyle(mode === item)}
                    onClick={() => setMode(item)}
                  >
                    {item === 'light' ? '亮色 Light' : '暗色 Dark'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span id="studio-palette-label" style={labelStyle}>
                预设色板（data-palette）
              </span>
              <div
                role="group"
                aria-labelledby="studio-palette-label"
                style={{
                  display: 'flex',
                  gap: 'var(--aura-spacing-2)',
                  flexWrap: 'wrap',
                }}
              >
                {(['violet', 'ocean', 'sunset'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={palette === item}
                    aria-label={`切换预设色板为 ${PALETTE_META[item].label}`}
                    style={segmentBtnStyle(palette === item)}
                    onClick={() => handlePaletteChange(item)}
                  >
                    {PALETTE_META[item].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span id="studio-density-label" style={labelStyle}>
                间距密度
              </span>
              <div
                role="group"
                aria-labelledby="studio-density-label"
                style={{ display: 'flex', gap: 'var(--aura-spacing-2)' }}
              >
                {(
                  [
                    { key: 'comfortable', label: '舒适默认' },
                    { key: 'compact', label: '紧凑模式' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={density === item.key}
                    aria-label={`切换为${item.label}`}
                    style={segmentBtnStyle(density === item.key)}
                    onClick={() => setDensity(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </Flex>

          {/* 自定义主色与圆角滑块 */}
          <Flex wrap="wrap" gap="lg" align="center">
            <div>
              <label htmlFor="studio-primary-picker" style={labelStyle}>
                主色锚点（自动推导 500~800、--aura-x-accent 与光晕）
              </label>
              <Flex align="center" gap="sm" wrap="wrap">
                <input
                  id="studio-primary-picker"
                  type="color"
                  value={primaryHex}
                  aria-label="选择自定义主色"
                  onChange={(e) => setPrimaryHex(e.target.value)}
                  style={{
                    width: '36px',
                    height: '28px',
                    padding: '2px',
                    borderRadius: 'var(--aura-radius-sm)',
                    border: '1px solid var(--aura-border)',
                    background: 'var(--aura-bg)',
                    cursor: 'pointer',
                  }}
                />
                <code
                  style={{
                    fontSize: 'var(--aura-font-size-xs)',
                    padding: '2px 8px',
                    borderRadius: 'var(--aura-radius-sm)',
                    border: '1px solid var(--aura-border)',
                    background: 'var(--aura-bg)',
                    color: 'var(--aura-text)',
                  }}
                >
                  {primaryHex.toLowerCase()}
                </code>
                <div
                  role="group"
                  aria-label="主色快捷预设"
                  style={{ display: 'flex', gap: '6px', alignItems: 'center' }}
                >
                  {COLOR_PRESETS.map((preset) => {
                    const active =
                      primaryHex.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        aria-label={`选择快捷主色 ${preset.label} ${preset.hex}`}
                        aria-pressed={active}
                        title={`${preset.label} (${preset.hex})`}
                        onClick={() => setPrimaryHex(preset.hex)}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: 'var(--aura-radius-full)',
                          border: active
                            ? '2px solid var(--aura-text)'
                            : '1px solid var(--aura-border)',
                          background: preset.hex,
                          cursor: 'pointer',
                          padding: 0,
                          transform: active ? 'scale(1.12)' : 'none',
                          transition:
                            'transform var(--aura-duration-fast) var(--aura-easing)',
                        }}
                      />
                    );
                  })}
                </div>
              </Flex>
            </div>

            <div style={{ minWidth: '220px', flex: '1 1 220px' }}>
              <label htmlFor="studio-radius-slider" style={labelStyle}>
                圆角基线（--aura-radius-md：{radiusMd}px · sm {radiusSm}px / lg{' '}
                {radiusLg}px）
              </label>
              <input
                id="studio-radius-slider"
                type="range"
                min={4}
                max={20}
                step={1}
                value={radiusMd}
                aria-label="调整圆角基线像素值"
                onChange={(e) => setRadiusMd(Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>
          </Flex>
        </Flex>
      </div>

      {/* 局部隔离预览沙箱：data-mode / data-palette / data-theme + 局部令牌仅影响该容器 */}
      <div
        data-mode={mode}
        data-palette={palette}
        data-theme={mode}
        style={sandboxStyle}
        role="region"
        aria-label="Aura 组件实时主题预览沙箱"
      >
        <Flex direction="column" gap={layoutGap}>
          <Flex justify="between" align="center" wrap="wrap" gap="sm">
            <Flex align="center" gap="sm" wrap="wrap">
              <Badge status="processing" text="实时预览沙箱" />
              <Tag variant="primary" size={controlSize}>
                {mode} × {palette}
              </Tag>
              <Tag variant="success" size={controlSize}>
                令牌同步生效
              </Tag>
            </Flex>
            <Badge count={5} variant="info">
              <Tag variant="info" size={controlSize}>
                待发布变更
              </Tag>
            </Badge>
          </Flex>

          <Alert
            variant="info"
            showIcon
            title="双轴主题与自定义主色、圆角、间距已实时注入当前预览容器"
          >
            下方均为真实 `@aura-react-comp/design`
            组件，调整上方控件即可对比亮暗模式下的对比度与视觉层级。
          </Alert>

          <Card variant="outlined" size={controlSize}>
            <Card.Header>
              <Flex
                justify="between"
                align="center"
                wrap="wrap"
                gap="sm"
                style={{ width: '100%' }}
              >
                <Card.Title>工作台发布卡片示例</Card.Title>
                <Tag variant="warning" size={controlSize}>
                  {density === 'compact' ? '紧凑间距' : '舒适间距'}
                </Tag>
              </Flex>
            </Card.Header>
            <Card.Body>
              <Flex direction="column" gap={layoutGap}>
                <div>
                  <label
                    htmlFor="studio-preview-input"
                    style={{
                      display: 'block',
                      fontSize: 'var(--aura-font-size-xs)',
                      color: 'var(--aura-text-secondary)',
                      marginBottom: '6px',
                    }}
                  >
                    输入框聚焦与圆角预览
                  </label>
                  <Input
                    id="studio-preview-input"
                    size={controlSize}
                    value={previewInput}
                    allowClear
                    aria-label="预览示例输入框"
                    placeholder="输入内容体验主色聚焦状态"
                    onChange={(e) => setPreviewInput(e.target.value)}
                  />
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 'var(--aura-font-size-xs)',
                      color: 'var(--aura-text-secondary)',
                      marginBottom: '6px',
                    }}
                  >
                    主题构建与令牌校验进度
                  </div>
                  <Progress
                    percent={progress}
                    status="active"
                    size={controlSize}
                    aria-label="主题令牌覆盖进度"
                  />
                </div>

                <Flex justify="between" align="center" wrap="wrap" gap="sm">
                  <Flex gap="sm" wrap="wrap" align="center">
                    <Button
                      variant="primary"
                      size={controlSize}
                      onClick={() =>
                        setProgress((prev) =>
                          prev >= 100 ? 28 : Math.min(100, prev + 14),
                        )
                      }
                    >
                      推进进度 (+14%)
                    </Button>
                    <Button variant="default" size={controlSize}>
                      次级操作
                    </Button>
                    <Button variant="dashed" size={controlSize}>
                      虚线操作
                    </Button>
                    <Button variant="link" size={controlSize}>
                      查看令牌规范
                    </Button>
                  </Flex>
                </Flex>

                {/* 衍生主色阶可视化条 */}
                <div>
                  <div
                    style={{
                      fontSize: 'var(--aura-font-size-xs)',
                      color: 'var(--aura-text-secondary)',
                      marginBottom: '6px',
                    }}
                  >
                    自动计算的衍生主色阶预览
                  </div>
                  <Flex gap="sm" wrap="wrap">
                    {derived.swatches.map((swatch) => (
                      <div
                        key={swatch.token}
                        style={{
                          flex: '1 1 92px',
                          padding: '8px',
                          borderRadius: 'var(--aura-radius-sm)',
                          border: '1px solid var(--aura-border)',
                          background: 'var(--aura-bg)',
                        }}
                      >
                        <div
                          style={{
                            height: '20px',
                            borderRadius: 'var(--aura-radius-sm)',
                            background: swatch.value,
                            marginBottom: '6px',
                          }}
                        />
                        <div
                          style={{
                            fontSize: 'var(--aura-font-size-xs)',
                            fontWeight: 600,
                            color: 'var(--aura-text)',
                          }}
                        >
                          {swatch.label}
                        </div>
                        <div
                          style={{
                            fontSize: 'var(--aura-font-size-xs)',
                            color: 'var(--aura-text-tertiary)',
                            fontFamily: 'monospace',
                          }}
                        >
                          {swatch.value}
                        </div>
                      </div>
                    ))}
                  </Flex>
                </div>
              </Flex>
            </Card.Body>
          </Card>
        </Flex>
      </div>

      {/* 导出 CSS Tokens 代码块 */}
      <div
        style={sectionCardStyle}
        role="region"
        aria-label="CSS Tokens 导出区"
      >
        <Flex direction="column" gap="sm">
          <Flex justify="between" align="center" wrap="wrap" gap="sm">
            <div
              style={{
                fontSize: 'var(--aura-font-size-sm)',
                fontWeight: 600,
                color: 'var(--aura-text)',
              }}
            >
              生成的 CSS Tokens 覆写代码（直接粘贴到业务全局样式文件）
            </div>
            <Flex align="center" gap="sm">
              <span
                aria-live="polite"
                style={{
                  fontSize: 'var(--aura-font-size-xs)',
                  color:
                    copyStatus === 'error'
                      ? 'var(--aura-error)'
                      : 'var(--aura-success)',
                }}
              >
                {copyStatus === 'copied'
                  ? '已复制到剪贴板'
                  : copyStatus === 'error'
                    ? '复制失败，请手动选中复制'
                    : ''}
              </span>
              <Button
                size="sm"
                variant="primary"
                onClick={handleCopyCss}
                aria-label="复制下方生成的 CSS Tokens 代码"
              >
                复制 CSS
              </Button>
            </Flex>
          </Flex>

          <pre
            style={{
              margin: 0,
              padding: 'var(--aura-spacing-3)',
              borderRadius: 'var(--aura-radius-md)',
              border: '1px solid var(--aura-border)',
              background: 'var(--aura-bg)',
              color: 'var(--aura-text)',
              fontSize: 'var(--aura-font-size-xs)',
              lineHeight: 1.65,
              overflowX: 'auto',
            }}
          >
            <code>{generatedCss}</code>
          </pre>
        </Flex>
      </div>
    </Flex>
  );
}
