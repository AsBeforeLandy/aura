import React from 'react';
import { act, render } from '@testing-library/react';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type FrameCallback = (state: unknown, delta: number) => void;

const mockCamera = new THREE.PerspectiveCamera(45, 640 / 400, 1, 2000);
mockCamera.position.set(0, 0, 420);

const mockGl = {
  domElement: document.createElement('canvas'),
  getPixelRatio: () => 1,
  capabilities: { getMaxAnisotropy: () => 4 },
};

const testState = {
  size: { width: 640, height: 400 },
  throwCanvasError: false,
  frameCallbacks: [] as FrameCallback[],
  lastCanvasFrameloop: '' as string,
  showTooltip: vi.fn(),
  setOverlay: vi.fn(),
};

vi.mock('@aura-react-comp/charts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@aura-react-comp/charts')>();
  return {
    ...actual,
    useElementSize: () => ({
      ref: { current: null },
      size: testState.size,
    }),
  };
});

vi.mock('@react-three/fiber', () => ({
  Canvas: ({
    children,
    frameloop,
  }: {
    children?: React.ReactNode;
    frameloop?: string;
  }) => {
    if (testState.throwCanvasError) {
      throw new Error('Mock WebGL crash');
    }
    testState.lastCanvasFrameloop = String(frameloop ?? '');
    return (
      <div data-testid="mock-canvas" data-frameloop={String(frameloop ?? '')}>
        {children}
      </div>
    );
  },
  useThree: () => ({
    camera: mockCamera,
    gl: mockGl,
  }),
  useFrame: (cb: FrameCallback) => {
    const cbRef = React.useRef(cb);
    cbRef.current = cb;
    React.useEffect(() => {
      const wrapped: FrameCallback = (state, delta) =>
        cbRef.current(state, delta);
      testState.frameCallbacks.push(wrapped);
      return () => {
        const idx = testState.frameCallbacks.indexOf(wrapped);
        if (idx >= 0) testState.frameCallbacks.splice(idx, 1);
      };
    }, []);
  },
}));

vi.mock('../core/Scene3D', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../core/Scene3D')>();
  return {
    ...actual,
    useScene: () => ({
      showTooltip: testState.showTooltip,
      project: () => ({ x: 0, y: 0 }),
      readToken: (_token: string, fallback: string) => fallback,
      themeVersion: 0,
      seriesColors: ['#7c3aed', '#0ea5e9', '#10b981'],
      setOverlay: testState.setOverlay,
    }),
  };
});

import { ParticleField } from './ParticleField';
import { Bar3D, type Bar3DDataItem } from './Bar3D';
import { Voxel3D } from './Voxel3D';
import { buildScatterModel, Scatter3D } from './Scatter3D';
import { Surface3D } from './Surface3D';
import { AuroraWave3D } from './AuroraWave3D';
import { DandelionField } from './DandelionField';

function runFrames(count: number, delta = 0.2) {
  for (let i = 0; i < count; i += 1) {
    testState.frameCallbacks.forEach((fn) => fn({}, delta));
  }
}

/** 为 jsdom 中的 R3F 宿主占位元素补齐最小 Three.js 字段，避免 ref 读取报错 */
function installThreeElementStubs(hooks?: {
  onInstancedMesh?: (el: HTMLElement) => void;
}) {
  const origCreate = document.createElement.bind(document);
  return vi.spyOn(document, 'createElement').mockImplementation(((
    tag: string,
    options?: ElementCreationOptions,
  ) => {
    const el = origCreate(tag, options);
    const lower = tag.toLowerCase();
    if (lower === 'mesh' || lower === 'group') {
      Object.assign(el, {
        position: new THREE.Vector3(),
        rotation: new THREE.Euler(),
        scale: new THREE.Vector3(1, 1, 1),
      });
    } else if (lower === 'instancedmesh') {
      Object.assign(el, {
        setMatrixAt: vi.fn(),
        setColorAt: vi.fn(),
        instanceMatrix: { needsUpdate: false, setUsage: vi.fn() },
        instanceColor: { needsUpdate: false },
      });
      hooks?.onInstancedMesh?.(el);
    }
    return el;
  }) as typeof document.createElement);
}

describe('charts-3d P0/P1 生命周期与稳定性回归', () => {
  beforeEach(() => {
    testState.size = { width: 640, height: 400 };
    testState.throwCanvasError = false;
    testState.frameCallbacks = [];
    testState.lastCanvasFrameloop = '';
    testState.showTooltip.mockReset();
    testState.setOverlay.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ParticleField 密集连线不越界崩溃，卸载释放 linkGeometry，且支持 ErrorBoundary 降级与离屏暂停', () => {
    const createdGeometries: THREE.BufferGeometry[] = [];
    const origSetAttr = THREE.BufferGeometry.prototype.setAttribute;
    vi.spyOn(THREE.BufferGeometry.prototype, 'setAttribute').mockImplementation(
      function (this: THREE.BufferGeometry, name, attr) {
        if (name === 'position' && !createdGeometries.includes(this)) {
          createdGeometries.push(this);
        }
        return origSetAttr.call(this, name, attr);
      },
    );
    const disposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    const visibilityGetter = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('visible');
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    // 给极大 linkDistance 触发满额 400 条连线；旧版按 count*6=120*6 分配会 RangeError
    const { container, unmount } = render(
      <ParticleField count={120} showLinks linkDistance={1000} speed={1} />,
    );

    expect(testState.lastCanvasFrameloop).toBe('always');
    expect(createdGeometries).toHaveLength(1);
    const linkGeometry = createdGeometries[0];
    const linkPosAttr = linkGeometry.getAttribute(
      'position',
    ) as THREE.BufferAttribute;
    // 验证缓冲区容量严格等于 MAX_LINKS * 6 = 2400，而非 count * 6 = 720
    expect(linkPosAttr.array.length).toBe(400 * 6);

    // 挂载真实 linkGeometry 到 <linesegments> 并推进帧，验证 400 条连线写入不越界
    const lineSegEl = container.querySelector('linesegments') as
      (HTMLElement & { geometry?: THREE.BufferGeometry }) | null;
    expect(lineSegEl).not.toBeNull();
    lineSegEl!.geometry = linkGeometry;
    expect(() => runFrames(3, 0.016)).not.toThrow();
    expect(linkGeometry.drawRange.count).toBe(400 * 2);

    // 切到后台标签页时暂停渲染循环
    visibilityGetter.mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(testState.lastCanvasFrameloop).toBe('never');

    unmount();
    expect(disposeSpy).toHaveBeenCalled();

    // WebGL 抛错时由 ErrorBoundary 静默降级为 StaticFallback，不炸页面
    testState.throwCanvasError = true;
    const fallbackView = render(<ParticleField count={60} color="#38bdf8" />);
    expect(fallbackView.container.querySelectorAll('span')).toHaveLength(40);
    fallbackView.unmount();
    consoleErrorSpy.mockRestore();
  });

  it('Bar3D 超过 300 柱进入 InstancedBars 分支，生长动画方向正确、二次更新不压扁且卸载清理 tooltip', () => {
    const makeBars = (scale: number): Bar3DDataItem[] => {
      const items: Bar3DDataItem[] = [];
      for (let x = 0; x < 18; x += 1) {
        for (let z = 0; z < 18; z += 1) {
          items.push({ x: `X${x}`, z: `Z${z}`, value: (x + z + 1) * scale });
        }
      }
      return items; // 324 > 300
    };

    const setMatrixAt = vi.fn();
    const setColorAt = vi.fn();
    installThreeElementStubs({
      onInstancedMesh: (el) => {
        Object.assign(el, { setMatrixAt, setColorAt });
      },
    });
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    const { rerender, unmount } = render(
      <Bar3D data={makeBars(1)} animation maxHeight={160} />,
    );

    // 首次挂载 animated=true，progress 初始为 0，首帧矩阵 y 缩放接近 0
    expect(setMatrixAt).toHaveBeenCalled();
    const firstMatrix = setMatrixAt.mock.calls[0][1] as THREE.Matrix4;
    const initialScaleY = new THREE.Vector3().setFromMatrixScale(firstMatrix).y;
    expect(initialScaleY).toBeLessThan(1);

    // 推进足够帧数让生长动画收敛到 progress=1
    setMatrixAt.mockClear();
    runFrames(6, 0.2);
    expect(setMatrixAt).toHaveBeenCalled();
    const grownMatrix = setMatrixAt.mock.calls.at(-1)?.[1] as THREE.Matrix4;
    const grownScaleY = new THREE.Vector3().setFromMatrixScale(grownMatrix).y;
    expect(grownScaleY).toBeGreaterThan(10);

    // 二次更新数据后，useLayoutEffect 保持 progress=1，不再把柱子压扁回 0
    setMatrixAt.mockClear();
    rerender(<Bar3D data={makeBars(2)} animation maxHeight={160} />);
    expect(setMatrixAt).toHaveBeenCalled();
    const updatedMatrix = setMatrixAt.mock.calls.at(-1)?.[1] as THREE.Matrix4;
    const updatedScaleY = new THREE.Vector3().setFromMatrixScale(
      updatedMatrix,
    ).y;
    expect(updatedScaleY).toBeGreaterThan(10);

    unmount();
    expect(testState.showTooltip).toHaveBeenCalledWith(
      null,
      expect.any(THREE.Vector3),
    );
    consoleErrorSpy.mockRestore();
  });

  it('Voxel3D 空数据不渲染 instancedMesh，二次更新体素不消失，卸载清理 tooltip', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const emptyView = render(<Voxel3D data={[]} animation={false} />);
    expect(emptyView.container.querySelector('instancedmesh')).toBeNull();
    emptyView.unmount();

    const setMatrixAt = vi.fn();
    const setColorAt = vi.fn();
    installThreeElementStubs({
      onInstancedMesh: (el) => {
        Object.assign(el, { setMatrixAt, setColorAt });
      },
    });

    const { container, rerender, unmount } = render(
      <Voxel3D
        data={[
          { x: 'A', y: 'L1', z: 'Z1', value: 10 },
          { x: 'B', y: 'L1', z: 'Z1', value: 20 },
        ]}
        animation
      />,
    );
    expect(container.querySelector('instancedmesh')).not.toBeNull();

    // 推完生长动画
    runFrames(6, 0.2);
    setMatrixAt.mockClear();

    // 二次更新数据后，矩阵缩放保持为终态而非重置为 0 消失
    rerender(
      <Voxel3D
        data={[
          { x: 'A', y: 'L1', z: 'Z1', value: 30 },
          { x: 'B', y: 'L1', z: 'Z1', value: 50 },
        ]}
        animation
      />,
    );
    expect(setMatrixAt).toHaveBeenCalled();
    const mat = setMatrixAt.mock.calls[0][1] as THREE.Matrix4;
    const s = new THREE.Vector3().setFromMatrixScale(mat);
    expect(s.x).toBeGreaterThan(0.5);

    unmount();
    expect(testState.showTooltip).toHaveBeenCalledWith(
      null,
      expect.any(THREE.Vector3),
    );
    consoleErrorSpy.mockRestore();
  });

  it('Scatter3D 过滤 NaN/Infinity 坐标且卸载清理 tooltip；Surface3D 卸载清理 tooltip', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const model = buildScatterModel(
      [
        { x: 1, y: 2, z: 3 },
        { x: Number.NaN, y: 5, z: 6 },
        { x: 4, y: Number.POSITIVE_INFINITY, z: 7 },
        { x: 10, y: 20, z: 30 },
      ],
      200,
    );
    expect(model.points).toHaveLength(2);
    model.points.forEach((pt) => {
      expect(Number.isFinite(pt.position.x)).toBe(true);
      expect(Number.isFinite(pt.position.y)).toBe(true);
      expect(Number.isFinite(pt.position.z)).toBe(true);
    });

    const scatterView = render(<Scatter3D data={[{ x: 1, y: 2, z: 3 }]} />);
    scatterView.unmount();
    expect(testState.showTooltip).toHaveBeenCalledWith(
      null,
      expect.any(THREE.Vector3),
    );

    testState.showTooltip.mockReset();
    const surfaceView = render(
      <Surface3D
        values={[
          [1, 2],
          [3, 4],
        ]}
      />,
    );
    surfaceView.unmount();
    expect(testState.showTooltip).toHaveBeenCalledWith(
      null,
      expect.any(THREE.Vector3),
    );
    consoleErrorSpy.mockRestore();
  });

  it('AuroraWave3D 不在 useFrame 中每帧调用 window.matchMedia', () => {
    installThreeElementStubs();
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      media: '',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    const { unmount } = render(<AuroraWave3D height={300} />);
    const callsAfterMount = matchMediaSpy.mock.calls.length;

    runFrames(20, 0.016);
    expect(matchMediaSpy.mock.calls.length).toBe(callsAfterMount);
    unmount();
    consoleErrorSpy.mockRestore();
  });

  it('DandelionField 接入 useRenderActive：隐藏标签页时暂停渲染循环', () => {
    installThreeElementStubs();
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const visibilityGetter = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('visible');

    const { unmount } = render(<DandelionField count={20} height={300} />);
    expect(testState.lastCanvasFrameloop).toBe('always');

    visibilityGetter.mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(testState.lastCanvasFrameloop).toBe('never');
    unmount();
    consoleErrorSpy.mockRestore();
  });
});
