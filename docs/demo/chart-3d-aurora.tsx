import React, { useState } from 'react';
import {
  AuroraWave3D,
  type AuroraPerformance,
} from '@aura-react-comp/charts-3d';

type PresetKey = 'token' | 'nordic' | 'sunset';

const PRESETS: Record<
  PresetKey,
  {
    label: string;
    colors?: [string, string, string];
    background?: string;
    darkText?: boolean;
  }
> = {
  token: {
    label: '跟随主题令牌',
  },
  nordic: {
    label: '北欧极夜',
    colors: ['#22d3ee', '#818cf8', '#34d399'],
    background:
      'radial-gradient(ellipse at 50% 20%, #101d3a 0%, #070b18 65%, #040711 100%)',
  },
  sunset: {
    label: '霓虹暮光',
    colors: ['#f472b6', '#a855f7', '#38bdf8'],
    background:
      'radial-gradient(ellipse at 50% 20%, #24123b 0%, #0e091b 68%, #06040d 100%)',
  },
};

/** 丝绸极光波浪场：令牌驱动 + 自定义三色 + 硬件性能分级 + Hero 前景叠加。 */
export default () => {
  const [presetKey, setPresetKey] = useState<PresetKey>('nordic');
  const [performance, setPerformance] = useState<AuroraPerformance>('auto');
  const [speed, setSpeed] = useState(0.6);

  const preset = PRESETS[presetKey];
  const isToken = presetKey === 'token';

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: 'var(--aura-spacing-1) var(--aura-spacing-3)',
    borderRadius: 'var(--aura-radius-sm)',
    border: '1px solid var(--aura-border)',
    background: active ? 'var(--aura-primary-600)' : 'var(--aura-bg-secondary)',
    color: active ? 'var(--aura-text-inverse)' : 'var(--aura-text)',
    fontSize: 'var(--aura-font-size-xs)',
    cursor: 'pointer',
  });

  return (
    <div>
      <div
        style={{
          display: 'flex',
          gap: 'var(--aura-spacing-2)',
          marginBottom: 'var(--aura-spacing-3)',
          flexWrap: 'wrap',
        }}
      >
        {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={presetKey === key}
            style={btnStyle(presetKey === key)}
            onClick={() => setPresetKey(key)}
          >
            {PRESETS[key].label}
          </button>
        ))}
        {(['auto', 'high', 'low'] as const).map((level) => (
          <button
            key={level}
            type="button"
            aria-pressed={performance === level}
            style={btnStyle(performance === level)}
            onClick={() => setPerformance(level)}
          >
            性能：{level}
          </button>
        ))}
        {[
          { label: '舒缓', value: 0.4 },
          { label: '标准', value: 0.6 },
          { label: '疾流', value: 1.2 },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={speed === item.value}
            style={btnStyle(speed === item.value)}
            onClick={() => setSpeed(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <AuroraWave3D
        height={380}
        colors={preset.colors}
        speed={speed}
        performance={performance}
        style={{
          borderRadius: 'var(--aura-radius-lg)',
          border: '1px solid var(--aura-border)',
          ...(preset.background ? { background: preset.background } : {}),
        }}
      >
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 32px',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: isToken ? 'var(--aura-text)' : '#f8fafc',
              marginBottom: 10,
            }}
          >
            令牌驱动的 3D 丝绸极光场
          </div>
          <div
            style={{
              maxWidth: 420,
              fontSize: 13,
              lineHeight: 1.7,
              color: isToken
                ? 'var(--aura-text-secondary)'
                : 'rgba(226, 232, 240, 0.84)',
            }}
          >
            GLSL
            顶点多层正弦波叠加与菲涅尔边缘辉光，自动响应亮/暗主题、硬件性能分级与离屏暂停，可直接作为
            Hero 首屏与大屏氛围容器。
          </div>
        </div>
      </AuroraWave3D>
    </div>
  );
};
