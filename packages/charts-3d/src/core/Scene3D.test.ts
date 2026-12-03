import { describe, it, expect } from 'vitest';
import {
  DEFAULT_CAMERA_PRESETS,
  getScenePresetConfig,
  resolveCameraPreset,
  resolveScenePerformance,
  type CameraPresetOption,
} from './Scene3D';

describe('getScenePresetConfig', () => {
  it('巡检模式开启自动旋转且转速更快', () => {
    const config = getScenePresetConfig('inspection');
    expect(config.autoRotate).toBe(true);
    expect(config.autoRotateSpeed).toBeGreaterThan(
      getScenePresetConfig('default').autoRotateSpeed,
    );
  });

  it('静态预设不自动旋转', () => {
    ['default', 'top', 'front'].forEach((preset) => {
      expect(getScenePresetConfig(preset as 'default').autoRotate).toBe(false);
    });
  });

  it('各预设的相机都不在地面以下', () => {
    (['default', 'inspection', 'top', 'front'] as const).forEach((preset) => {
      expect(getScenePresetConfig(preset).camera[1]).toBeGreaterThan(0);
    });
  });

  it('俯视预设几乎垂直向下（x/z 极小，y 极大）', () => {
    const [x, y, z] = getScenePresetConfig('top').camera;
    expect(y).toBeGreaterThan(400);
    expect(Math.abs(x)).toBeLessThan(1);
    expect(Math.abs(z)).toBeLessThan(1);
  });

  it('未知预设回退到 default 配置', () => {
    expect(getScenePresetConfig('unknown' as 'default')).toEqual(
      getScenePresetConfig('default'),
    );
  });
});

describe('DEFAULT_CAMERA_PRESETS & resolveCameraPreset', () => {
  it('默认包含复位、等轴测、正视、俯视 4 组经典预设', () => {
    expect(DEFAULT_CAMERA_PRESETS.map((item) => item.key)).toEqual([
      'reset',
      'isometric',
      'front',
      'top',
    ]);
    DEFAULT_CAMERA_PRESETS.forEach((item) => {
      expect(item.position).toHaveLength(3);
      expect(item.position[1]).toBeGreaterThan(0);
      expect(item.target).toEqual([0, 0, 0]);
    });
  });

  it('按 key 精准解析预设并补齐默认 target', () => {
    const custom: CameraPresetOption[] = [
      { key: 'overview', label: '全局', position: [100, 120, 140] },
      {
        key: 'detail',
        label: '细节',
        position: [40, 50, 60],
        target: [10, 5, 0],
      },
    ];

    expect(resolveCameraPreset('overview', custom)).toEqual({
      key: 'overview',
      label: '全局',
      position: [100, 120, 140],
      target: [0, 0, 0],
    });
    expect(resolveCameraPreset('detail', custom)).toEqual({
      key: 'detail',
      label: '细节',
      position: [40, 50, 60],
      target: [10, 5, 0],
    });
  });

  it('未知 key、空列表或非法坐标时安全回退且不返回 NaN', () => {
    expect(resolveCameraPreset('missing').key).toBe('reset');
    expect(resolveCameraPreset(null, []).key).toBe('reset');

    const malformed: CameraPresetOption[] = [
      {
        key: 'broken',
        label: '异常',
        position: [Number.NaN, 100, 200],
        target: [Number.POSITIVE_INFINITY, 0, 0],
      },
    ];
    const resolved = resolveCameraPreset('broken', malformed, [10, 20, 30]);
    expect(resolved.position).toEqual([10, 20, 30]);
    expect(resolved.target).toEqual([0, 0, 0]);
  });
});

describe('resolveScenePerformance', () => {
  it('low 档位锁定 1x DPR 并关闭抗锯齿，high 档位保持 2x DPR 与抗锯齿', () => {
    expect(resolveScenePerformance('low')).toEqual({
      dpr: [1, 1],
      antialias: false,
      maxPixelRatio: 1,
    });
    expect(resolveScenePerformance('high')).toEqual({
      dpr: [1, 2],
      antialias: true,
      maxPixelRatio: 2,
    });
  });

  it('auto 档位在低核数或低内存时温和降级至 [1, 1.5]，高配设备保持 [1, 2]', () => {
    expect(
      resolveScenePerformance('auto', {
        hardwareConcurrency: 4,
        deviceMemory: 8,
      }),
    ).toEqual({
      dpr: [1, 1.5],
      antialias: true,
      maxPixelRatio: 1.5,
    });
    expect(
      resolveScenePerformance('auto', {
        hardwareConcurrency: 8,
        deviceMemory: 4,
      }),
    ).toEqual({
      dpr: [1, 1.5],
      antialias: true,
      maxPixelRatio: 1.5,
    });
    expect(
      resolveScenePerformance('auto', {
        hardwareConcurrency: 12,
        deviceMemory: 16,
      }),
    ).toEqual({
      dpr: [1, 2],
      antialias: true,
      maxPixelRatio: 2,
    });
  });
});
