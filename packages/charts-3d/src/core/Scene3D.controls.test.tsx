import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CameraPresetOption } from './Scene3D';

type FrameCallback = (state: unknown, delta: number) => void;

const mockGl = {
  domElement: document.createElement('canvas'),
};

const mockCamera = new PerspectiveCamera(40, 640 / 400, 1, 3000);
mockCamera.position.set(320, 260, 380);
mockCamera.lookAt(0, 0, 0);
mockCamera.updateMatrixWorld();

const mockState = {
  size: { width: 640, height: 400 },
  throwCanvasError: false,
  frameCallbacks: [] as FrameCallback[],
  camera: mockCamera,
  lastCanvasProps: null as null | {
    dpr?: unknown;
    gl?: unknown;
    frameloop?: unknown;
  },
  controlsInstances: [] as Array<{
    target: Vector3;
    enableDamping: boolean;
    dampingFactor: number;
    maxPolarAngle: number;
    enabled: boolean;
    autoRotate: boolean;
    autoRotateSpeed: number;
    listeners: Map<string, Set<() => void>>;
    addEventListener: (event: string, listener: () => void) => void;
    removeEventListener: (event: string, listener: () => void) => void;
    emit: (event: string) => void;
    update: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
  }>,
};

vi.mock('@aura-react-comp/charts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@aura-react-comp/charts')>();
  return {
    ...actual,
    useElementSize: () => ({
      ref: { current: null },
      size: mockState.size,
    }),
  };
});

vi.mock('@react-three/fiber', () => ({
  Canvas: ({
    children,
    onCreated,
    dpr,
    gl,
    frameloop,
  }: {
    children?: React.ReactNode;
    onCreated?: (state: { camera: unknown }) => void;
    dpr?: unknown;
    gl?: unknown;
    frameloop?: unknown;
  }) => {
    if (mockState.throwCanvasError) {
      throw new Error('Mock WebGL context unavailable');
    }
    mockState.lastCanvasProps = { dpr, gl, frameloop };
    const onCreatedRef = React.useRef(onCreated);
    onCreatedRef.current = onCreated;
    React.useEffect(() => {
      onCreatedRef.current?.({ camera: mockState.camera });
    }, []);
    return (
      <div
        data-testid="mock-r3f-canvas"
        data-frameloop={String(frameloop ?? '')}
      >
        {React.Children.map(children, (child) =>
          React.isValidElement(child) && typeof child.type === 'string'
            ? null
            : child,
        )}
      </div>
    );
  },
  useThree: () => ({
    camera: mockState.camera,
    gl: mockGl,
  }),
  useFrame: (cb: FrameCallback) => {
    const cbRef = React.useRef(cb);
    cbRef.current = cb;
    React.useEffect(() => {
      const wrapped: FrameCallback = (state, delta) =>
        cbRef.current(state, delta);
      mockState.frameCallbacks.push(wrapped);
      return () => {
        const idx = mockState.frameCallbacks.indexOf(wrapped);
        if (idx >= 0) mockState.frameCallbacks.splice(idx, 1);
      };
    }, []);
  },
}));

vi.mock('three-stdlib', () => ({
  OrbitControls: class MockOrbitControls {
    target = new Vector3(0, 0, 0);
    enableDamping = false;
    dampingFactor = 0.05;
    maxPolarAngle = Math.PI;
    enabled = true;
    autoRotate = false;
    autoRotateSpeed = 1;
    listeners = new Map<string, Set<() => void>>();
    update = vi.fn();
    dispose = vi.fn();

    constructor() {
      mockState.controlsInstances.push(this);
    }

    addEventListener(event: string, listener: () => void) {
      const set = this.listeners.get(event) ?? new Set<() => void>();
      set.add(listener);
      this.listeners.set(event, set);
    }

    removeEventListener(event: string, listener: () => void) {
      this.listeners.get(event)?.delete(listener);
    }

    emit(event: string) {
      this.listeners.get(event)?.forEach((fn) => fn());
    }
  },
}));

import { Scene3D, useScene } from './Scene3D';

function stepFrames(frames: number, delta = 0.05) {
  for (let i = 0; i < frames; i += 1) {
    mockState.frameCallbacks.forEach((fn) => fn({}, delta));
  }
}

describe('Scene3D 视角预设控件与降级渲染', () => {
  beforeEach(() => {
    mockState.size = { width: 640, height: 400 };
    mockState.throwCanvasError = false;
    mockState.frameCallbacks = [];
    mockState.camera.position.set(320, 260, 380);
    mockState.camera.lookAt(0, 0, 0);
    mockState.camera.updateMatrixWorld();
    mockState.controlsInstances = [];
    mockState.lastCanvasProps = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('默认 showCameraControls=false 时不渲染视角预设按钮条（100% 向后兼容）', () => {
    render(<Scene3D height={360}>{null}</Scene3D>);

    expect(screen.queryByRole('group', { name: '3D 视角预设' })).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('showCameraControls=true 时渲染 4 组默认毛玻璃预设按钮，样式全走 Aura 令牌', () => {
    render(
      <Scene3D height={400} showCameraControls cameraPosition={[180, 140, 220]}>
        {null}
      </Scene3D>,
    );

    const group = screen.getByRole('group', { name: '3D 视角预设' });
    expect(group.style.right).toBe('14px');
    expect(group.style.bottom).toBe('12px');
    expect(group.style.background).toContain('var(--aura-');
    expect(group.style.border).toContain('var(--aura-border)');
    expect(group.style.borderRadius).toBe('var(--aura-radius-md)');
    expect(group.style.boxShadow).toBe('var(--aura-shadow-md)');

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual([
      '复位',
      '等轴测',
      '正视',
      '俯视',
    ]);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[0].getAttribute('type')).toBe('button');
    expect(buttons[0].getAttribute('aria-label')).toBe('复位至默认视角');
  });

  it('点击切换预设触发 onCameraPresetChange 回调，并平滑插值移动相机；手动拖拽时立即交权', () => {
    const onPresetChange = vi.fn();
    render(
      <Scene3D
        height={400}
        showCameraControls
        cameraPosition={[200, 180, 240]}
        onCameraPresetChange={onPresetChange}
      >
        {null}
      </Scene3D>,
    );

    const frontBtn = screen.getByRole('button', { name: '切换至正视视角' });
    fireEvent.click(frontBtn);

    expect(onPresetChange).toHaveBeenCalledTimes(1);
    expect(onPresetChange).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'front',
        label: '正视',
        position: [0, 150, 520],
        target: [0, 0, 0],
      }),
    );
    expect(frontBtn.getAttribute('aria-pressed')).toBe('true');

    // 推进一帧后相机应向 [0, 150, 520] 平滑靠近但尚未瞬移
    stepFrames(1, 0.05);
    expect(mockState.camera.position.x).toBeLessThan(320);
    expect(mockState.camera.position.z).toBeGreaterThan(380);

    // 模拟用户在 OrbitControls 上开始手动拖拽：应立刻中止过渡并不再拉回视角
    const controls = mockState.controlsInstances.at(-1)!;
    act(() => {
      controls.emit('start');
    });
    expect(frontBtn.getAttribute('aria-pressed')).toBe('false');

    mockState.camera.position.set(111, 222, 333);
    stepFrames(10, 0.05);
    expect(mockState.camera.position.x).toBe(111);
    expect(mockState.camera.position.y).toBe(222);
    expect(mockState.camera.position.z).toBe(333);

    // 再次点击「复位」应回到场景初始 cameraPosition [200, 180, 240] 并完整收敛
    const resetBtn = screen.getByRole('button', { name: '复位至默认视角' });
    fireEvent.click(resetBtn);
    expect(onPresetChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        key: 'reset',
        position: [200, 180, 240],
        target: [0, 0, 0],
      }),
    );

    stepFrames(60, 0.05);
    expect(mockState.camera.position.x).toBeCloseTo(200, 1);
    expect(mockState.camera.position.y).toBeCloseTo(180, 1);
    expect(mockState.camera.position.z).toBeCloseTo(240, 1);
  });

  it('支持自定义 cameraPresets 列表与非原点 target 过渡', () => {
    const customPresets: CameraPresetOption[] = [
      {
        key: 'asia',
        label: '亚太视角',
        position: [-160, 120, -240],
        target: [10, 20, 0],
      },
      {
        key: 'europe',
        label: '欧洲视角',
        position: [120, 180, 220],
        target: [-15, 5, 10],
        ariaLabel: '聚焦欧洲枢纽',
      },
    ];
    const onPresetChange = vi.fn();

    render(
      <Scene3D
        height={400}
        showCameraControls
        cameraPresets={customPresets}
        onCameraPresetChange={onPresetChange}
      >
        {null}
      </Scene3D>,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['亚太视角', '欧洲视角']);

    const europeBtn = screen.getByRole('button', { name: '聚焦欧洲枢纽' });
    fireEvent.click(europeBtn);

    expect(onPresetChange).toHaveBeenCalledWith(customPresets[1]);
    stepFrames(60, 0.05);
    const controls = mockState.controlsInstances.at(-1)!;
    expect(controls.target.x).toBeCloseTo(-15, 1);
    expect(controls.target.y).toBeCloseTo(5, 1);
    expect(controls.target.z).toBeCloseTo(10, 1);
  });

  it('WebGL 上下文创建抛错时进入降级模式安全渲染占位提示且不崩溃', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockState.throwCanvasError = true;

    render(
      <Scene3D height={360} showCameraControls>
        {null}
      </Scene3D>,
    );

    expect(
      screen.getByText('当前环境不支持 WebGL，3D 场景已降级'),
    ).toBeDefined();
    expect(screen.queryByRole('group', { name: '3D 视角预设' })).toBeNull();
    expect(warnSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it('开启 prefers-reduced-motion 时切换预设立即落位，不等待阻尼插值', () => {
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    render(
      <Scene3D height={400} showCameraControls>
        {null}
      </Scene3D>,
    );

    fireEvent.click(screen.getByRole('button', { name: '切换至俯视视角' }));
    stepFrames(1, 0.016);
    expect(mockState.camera.position.x).toBeCloseTo(0.1, 4);
    expect(mockState.camera.position.y).toBeCloseTo(540, 4);
    expect(mockState.camera.position.z).toBeCloseTo(0.1, 4);

    matchMediaSpy.mockRestore();
  });

  it('子组件通过 useScene().showTooltip 触发统一 Tooltip3D 并在 pointerLeave 时关闭', () => {
    function MockChartChild() {
      const scene = useScene();
      React.useEffect(() => {
        scene?.showTooltip(
          {
            label: '核心节点',
            row: null,
            series: [
              {
                key: 'v',
                name: '数值',
                color: '#38bdf8',
                value: 88,
                formatted: '88',
              },
            ],
          },
          new Vector3(0, 0, 0),
        );
      }, [scene]);
      return null;
    }

    const { container } = render(
      <Scene3D height={360}>
        <MockChartChild />
      </Scene3D>,
    );

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.classList.contains('aura-chart3d-tooltip')).toBe(true);
    expect(screen.getByText('核心节点')).toBeDefined();
    expect(screen.getByText('88')).toBeDefined();

    fireEvent.pointerLeave(container.firstElementChild as HTMLElement);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('根据 performance 档位向 Canvas 传递正确的 dpr 与 gl.antialias 配置', () => {
    const { rerender } = render(
      <Scene3D height={360} performance="low">
        {null}
      </Scene3D>,
    );
    expect(mockState.lastCanvasProps?.dpr).toEqual([1, 1]);
    expect(mockState.lastCanvasProps?.gl).toEqual({ antialias: false });

    rerender(
      <Scene3D height={360} performance="high">
        {null}
      </Scene3D>,
    );
    expect(mockState.lastCanvasProps?.dpr).toEqual([1, 2]);
    expect(mockState.lastCanvasProps?.gl).toEqual({ antialias: true });
  });

  it('pauseWhenHidden 默认开启：离开视口或切后台暂停为 frameloop="never"，回到视口立刻恢复', () => {
    const originalIO = window.IntersectionObserver;
    let observerCallback: IntersectionObserverCallback | null = null;
    const disconnectSpy = vi.fn();

    class ControllableIO {
      root = null;
      rootMargin = '';
      thresholds: number[] = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe() {
        /* 由测试手动触发 */
      }
      unobserve() {
        /* noop */
      }
      disconnect = disconnectSpy;
      takeRecords() {
        return [];
      }
    }

    window.IntersectionObserver =
      ControllableIO as unknown as typeof IntersectionObserver;
    globalThis.IntersectionObserver =
      ControllableIO as unknown as typeof IntersectionObserver;

    const visibilityGetter = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('visible');

    try {
      const { rerender, unmount } = render(
        <Scene3D height={360}>{null}</Scene3D>,
      );
      const canvas = screen.getByTestId('mock-r3f-canvas');
      expect(canvas.getAttribute('data-frameloop')).toBe('always');

      // 滚出视口 → 暂停渲染
      act(() => {
        observerCallback?.(
          [{ isIntersecting: false } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      });
      expect(canvas.getAttribute('data-frameloop')).toBe('never');

      // 回到视口 → 立即恢复
      act(() => {
        observerCallback?.(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      });
      expect(canvas.getAttribute('data-frameloop')).toBe('always');

      // 切换后台标签页 → 暂停渲染
      visibilityGetter.mockReturnValue('hidden');
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(canvas.getAttribute('data-frameloop')).toBe('never');

      // 关闭 pauseWhenHidden → 即使后台也保持 always
      rerender(
        <Scene3D height={360} pauseWhenHidden={false}>
          {null}
        </Scene3D>,
      );
      expect(canvas.getAttribute('data-frameloop')).toBe('always');

      unmount();
      expect(disconnectSpy).toHaveBeenCalled();
    } finally {
      visibilityGetter.mockRestore();
      window.IntersectionObserver = originalIO;
      globalThis.IntersectionObserver = originalIO;
    }
  });

  // P1 回归：切换 enableRotate / autoRotate 原地更新控件属性，不销毁重建导致 controls.target 丢失
  it('切换 enableRotate 与 autoRotate 不重建 OrbitControls 且保留 controls.target', () => {
    const { rerender } = render(
      <Scene3D height={360} enableRotate autoRotate={false}>
        {null}
      </Scene3D>,
    );
    expect(mockState.controlsInstances).toHaveLength(1);
    const controls = mockState.controlsInstances[0];
    controls.target.set(42, 18, -9);

    rerender(
      <Scene3D height={360} enableRotate={false} autoRotate autoRotateSpeed={3}>
        {null}
      </Scene3D>,
    );

    expect(mockState.controlsInstances).toHaveLength(1);
    expect(controls.dispose).not.toHaveBeenCalled();
    expect(controls.enabled).toBe(false);
    expect(controls.autoRotate).toBe(true);
    expect(controls.autoRotateSpeed).toBe(3);
    expect(controls.target.toArray()).toEqual([42, 18, -9]);
  });
});
