import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Vector3, type Camera } from 'three';
import {
  useElementSize,
  readAuraTheme,
  type TooltipPayload,
} from '@aura-react-comp/charts';
import { projectToScreen, type ScreenPoint } from './projection';
import { Tooltip3D } from './Tooltip3D';
import { useRenderActive, useThemeVersion } from './useThemeVersion';
import {
  resolveScenePerformance,
  type ResolvedScenePerformance,
  type ScenePerformance,
  type ScenePerformanceOptions,
} from './performance';

export { resolveScenePerformance };
export type {
  ScenePerformance,
  ScenePerformanceOptions,
  ResolvedScenePerformance,
};

/**
 * Scene3D：3D 图表的画布容器。
 *
 * 职责（全部收敛在这一层，图表组件只关心几何与颜色）：
 *   · 容器自适应 + SSR 安全（未测量到尺寸前不创建 WebGL 上下文）
 *   · 相机 / 光照预设与交互式视角预设切换
 *   · OrbitControls 视角拖转与平滑相机过渡
 *   · tooltip 通道：3D 子组件通过 SceneContext 上报命中与世界坐标，
 *     这里投影成屏幕坐标并渲染统一的 2D 毛玻璃 Tooltip3D 提示框
 */

export type ScenePreset = 'default' | 'inspection' | 'top' | 'front';

/** 三维坐标元组 [x, y, z] */
export type Vector3Tuple = [number, number, number];

/** 相机视角预设配置项 */
export interface CameraPresetOption {
  /** 唯一标识（内置：'reset' | 'isometric' | 'front' | 'top'，支持自定义） */
  key: string;
  /** 控件按钮文案 */
  label: string;
  /** 目标相机位置 [x, y, z] */
  position: Vector3Tuple;
  /** 目标观察中心 [x, y, z]，默认原点 [0, 0, 0] */
  target?: Vector3Tuple;
  /** 可选无障碍标签，缺省按 label 生成 */
  ariaLabel?: string;
}

interface ScenePresetConfig {
  camera: Vector3Tuple;
  autoRotate: boolean;
  autoRotateSpeed: number;
  maxPolarAngle: number;
}

/**
 * 视角预设（场景模板）。
 *
 * · default    斜视角，静态，适合交互分析
 * · inspection 巡检：低角度自动环绕，转速 2.2°/帧级，适合大屏展示态
 * · top        正俯视：看平面分布，避免透视遮挡
 * · front      正视图：当「图表」用，接近 2D 阅读习惯
 *
 * maxPolarAngle 统一限制在 π/2.05 —— 不允许钻到地面以下，
 * 那会让柱体的底面朝上、文字镜像，用户不知道自己看到了什么。
 */
const SCENE_PRESETS: Record<ScenePreset, ScenePresetConfig> = {
  default: {
    camera: [320, 260, 380],
    autoRotate: false,
    autoRotateSpeed: 1.2,
    maxPolarAngle: Math.PI / 2.05,
  },
  inspection: {
    camera: [300, 170, 320],
    autoRotate: true,
    autoRotateSpeed: 2.2,
    maxPolarAngle: Math.PI / 2.05,
  },
  top: {
    camera: [0.1, 540, 0.1],
    autoRotate: false,
    autoRotateSpeed: 1.2,
    maxPolarAngle: Math.PI / 2.05,
  },
  front: {
    camera: [0, 150, 520],
    autoRotate: false,
    autoRotateSpeed: 1.2,
    maxPolarAngle: Math.PI / 2.05,
  },
};

/** 默认内置的 4 组经典相机视角预设（复位 / 等轴测 / 正视 / 俯视） */
export const DEFAULT_CAMERA_PRESETS: readonly CameraPresetOption[] = [
  {
    key: 'reset',
    label: '复位',
    position: [320, 260, 380],
    target: [0, 0, 0],
    ariaLabel: '复位至默认视角',
  },
  {
    key: 'isometric',
    label: '等轴测',
    position: [360, 320, 360],
    target: [0, 0, 0],
    ariaLabel: '切换至等轴测视角',
  },
  {
    key: 'front',
    label: '正视',
    position: [0, 150, 520],
    target: [0, 0, 0],
    ariaLabel: '切换至正视视角',
  },
  {
    key: 'top',
    label: '俯视',
    position: [0.1, 540, 0.1],
    target: [0, 0, 0],
    ariaLabel: '切换至俯视视角',
  },
];

function isValidVector3Tuple(
  tuple: Vector3Tuple | undefined,
): tuple is Vector3Tuple {
  return (
    Array.isArray(tuple) &&
    tuple.length === 3 &&
    tuple.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

/** 读取视角预设配置（未知值回退 default） */
export function getScenePresetConfig(preset: ScenePreset): ScenePresetConfig {
  return SCENE_PRESETS[preset] ?? SCENE_PRESETS.default;
}

/**
 * 解析目标相机视角预设（纯函数）。
 *
 * 按 key 在预设列表中匹配；未命中或 key 为空时回退至列表首项，
 * 并确保 position / target 均为合法有限三维向量元组。
 */
export function resolveCameraPreset(
  key: string | null | undefined,
  presets: readonly CameraPresetOption[] = DEFAULT_CAMERA_PRESETS,
  fallbackPosition: Vector3Tuple = SCENE_PRESETS.default.camera,
): CameraPresetOption {
  const list = presets.length > 0 ? presets : DEFAULT_CAMERA_PRESETS;
  const matched =
    key !== null && key !== undefined
      ? list.find((item) => item.key === key)
      : undefined;
  const selected = matched ?? list[0];
  const safeFallback: Vector3Tuple = isValidVector3Tuple(fallbackPosition)
    ? [fallbackPosition[0], fallbackPosition[1], fallbackPosition[2]]
    : [
        SCENE_PRESETS.default.camera[0],
        SCENE_PRESETS.default.camera[1],
        SCENE_PRESETS.default.camera[2],
      ];

  const position: Vector3Tuple = isValidVector3Tuple(selected.position)
    ? [selected.position[0], selected.position[1], selected.position[2]]
    : safeFallback;
  const target: Vector3Tuple = isValidVector3Tuple(selected.target)
    ? [selected.target[0], selected.target[1], selected.target[2]]
    : [0, 0, 0];

  return {
    ...selected,
    position,
    target,
  };
}

export interface Scene3DProps {
  /** 画布高度（像素）。@default 360 */
  height?: number;
  /** 视角预设（场景模板）；显式 cameraPosition / autoRotate 会覆盖预设。@default 'default' */
  preset?: ScenePreset;
  /** 相机位置，默认取视角预设的相机位 */
  cameraPosition?: Vector3Tuple;
  /** 是否允许拖转 / 缩放视角。@default true */
  enableRotate?: boolean;
  /** 自动旋转（展示模式）；默认取视角预设的配置 */
  autoRotate?: boolean;
  /** 自动旋转速度（覆盖预设） */
  autoRotateSpeed?: number;
  /** 是否在画布右下角显示轻量毛玻璃视角预设与复位控件。@default false */
  showCameraControls?: boolean;
  /** 自定义相机视角预设列表；缺省使用内置 4 组经典预设（复位/等轴测/正视/俯视） */
  cameraPresets?: CameraPresetOption[];
  /** 点击切换视角预设时的回调 */
  onCameraPresetChange?: (preset: CameraPresetOption) => void;
  /** 硬件性能自适应分级（auto 按硬件探测自动降级，low 关闭抗锯齿并锁定 1x DPR）。@default 'auto' */
  performance?: ScenePerformance;
  /** 容器离开视口或标签页不可见时自动暂停 WebGL 渲染循环，回到视口立刻恢复。@default true */
  pauseWhenHidden?: boolean;
  /** 3D 场景子元素 */
  children: React.ReactNode;
}

interface TooltipState {
  payload: TooltipPayload;
  screen: ScreenPoint;
}

interface CameraTransitionRequest {
  preset: CameraPresetOption;
  nonce: number;
}

export interface SceneContextValue {
  /** 子组件命中图元时调用；payload 传 null 关闭提示框 */
  showTooltip: (payload: TooltipPayload | null, worldPosition: Vector3) => void;
  /** 让子组件把世界坐标投影到屏幕（含相机与容器尺寸） */
  project: (worldPosition: Vector3) => ScreenPoint;
  /** 读取 --aura-* 设计令牌色值（:root 级），缺失时回退 */
  readToken: (token: string, fallback: string) => string;
  /**
   * 主题版本号：<html> 的 data-mode / data-palette / data-theme 任一变化时 +1。
   * 子组件把它放进 useMemo/回调的依赖里，即可在色板或明暗切换时
   * 重新调用 readToken 拿到新色值 —— 这是 3D 场景与全局主题联动的唯一通道。
   */
  themeVersion: number;
  /**
   * 系列色板：与 2D 图表同源（charts 包 readAuraTheme 的 12 色板，
   * 首色即品牌主锚、随双轴主题联动、经等亮度调校）。
   * 3D 组件的分类循环 / 色带端点应从这里取色，保持 2D/3D 同一套视觉语言。
   */
  seriesColors: string[];
  /**
   * DOM 覆盖层通道：图表组件往场景容器上渲染图例等 React 节点。
   * 传 null 清除。图例属于「图表的一部分」而非「页面的装饰」，
   * 所以由图表自己声明，Scene3D 只提供落点。
   */
  setOverlay: (node: React.ReactNode | null) => void;
}

const SceneContext = createContext<SceneContextValue | null>(null);

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  onError?: () => void;
  children: React.ReactNode;
}

/**
 * 场景错误边界。
 *
 * WebGL 上下文创建失败是运行时常态而非异常态：浏览器对同时存在的
 * WebGL 上下文有数量上限（超出后新的 create 会直接抛错）、驱动禁用、
 * headless 环境无软渲染兜底等都会命中。图表库在这样的页面里
 * 绝不能把整个大屏拖垮 —— 降级展示一块占位说明。
 */
class SceneErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  { failed: boolean }
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    // 上下文创建失败是预期分支，只在 console 留痕便于排查
    console.warn('[charts-3d] WebGL 场景创建失败，已降级：', error.message);
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

/** 默认的降级占位（全 Aura 设计令牌，零硬编码颜色） */
function SceneFallback({ height }: { height: number }) {
  return (
    <div
      role="status"
      style={{
        height,
        display: 'grid',
        placeItems: 'center',
        border: '1px dashed var(--aura-border)',
        borderRadius: 'var(--aura-radius-md)',
        color: 'var(--aura-text-secondary)',
        fontSize: 'var(--aura-font-size-xs)',
      }}
    >
      当前环境不支持 WebGL，3D 场景已降级
    </div>
  );
}

export function useScene(): SceneContextValue | null {
  return useContext(SceneContext);
}

/** OrbitControls：不引 drei，直接封装 three-stdlib 的同名控制器 */
function SceneControls({
  enableRotate,
  autoRotate,
  maxPolarAngle,
  autoRotateSpeed,
  onControlsChange,
}: {
  enableRotate: boolean;
  autoRotate: boolean;
  maxPolarAngle: number;
  autoRotateSpeed: number;
  onControlsChange?: (controls: OrbitControlsImpl | null) => void;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const controls = new OrbitControlsImpl(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controlsRef.current = controls;
    onControlsChange?.(controls);
    return () => {
      onControlsChange?.(null);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, onControlsChange]);

  // 独立同步交互属性，避免 enableRotate / autoRotate 等切换时重建控件导致 controls.target 丢失
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    // 不允许钻到地面以下，保持图表的可读朝向
    controls.maxPolarAngle = maxPolarAngle;
    controls.enabled = enableRotate;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = autoRotateSpeed;
  }, [camera, gl, enableRotate, autoRotate, maxPolarAngle, autoRotateSpeed]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

const CAMERA_CONVERGE_EPSILON = 0.5;
const CAMERA_DAMPING_SPEED = 7;

function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 相机视角预设平滑控制器：
 * - 监听激活预设变化，在 useFrame 中以帧率无关指数阻尼插值过渡 camera.position 与 controls.target；
 * - 一旦用户在 OrbitControls 上开始手动拖拽或缩放（触发 'start' 事件），立即中止过渡交出控制权，绝不抢视角。
 */
function CameraPresetController({
  controls,
  transitionRequest,
  onUserInteract,
}: {
  controls: OrbitControlsImpl | null;
  transitionRequest: CameraTransitionRequest | null;
  onUserInteract?: () => void;
}) {
  const { camera } = useThree();
  const transitioningRef = useRef(false);
  const goalPositionRef = useRef(new Vector3());
  const goalTargetRef = useRef(new Vector3());

  useEffect(() => {
    if (!transitionRequest) return;
    const { position, target = [0, 0, 0] } = transitionRequest.preset;
    goalPositionRef.current.set(position[0], position[1], position[2]);
    goalTargetRef.current.set(target[0], target[1], target[2]);
    transitioningRef.current = true;
  }, [transitionRequest]);

  useEffect(() => {
    if (!controls) return undefined;
    const handleStart = () => {
      if (transitioningRef.current) {
        transitioningRef.current = false;
      }
      onUserInteract?.();
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, [controls, onUserInteract]);

  useFrame((_, delta) => {
    if (!transitioningRef.current) return;

    const goalPos = goalPositionRef.current;
    const goalTarget = goalTargetRef.current;

    if (prefersReducedMotion()) {
      camera.position.copy(goalPos);
      if (controls) {
        controls.target.copy(goalTarget);
        controls.update();
      } else {
        camera.lookAt(goalTarget);
      }
      transitioningRef.current = false;
      return;
    }

    const clampedDelta = Math.min(Math.max(delta, 0), 0.1);
    const factor = 1 - Math.exp(-clampedDelta * CAMERA_DAMPING_SPEED);
    camera.position.lerp(goalPos, factor);

    if (controls) {
      controls.target.lerp(goalTarget, factor);
    } else {
      camera.lookAt(goalTarget);
    }

    const posDistance = camera.position.distanceTo(goalPos);
    const targetDistance = controls
      ? controls.target.distanceTo(goalTarget)
      : 0;

    if (
      posDistance < CAMERA_CONVERGE_EPSILON &&
      targetDistance < CAMERA_CONVERGE_EPSILON
    ) {
      camera.position.copy(goalPos);
      if (controls) {
        controls.target.copy(goalTarget);
      } else {
        camera.lookAt(goalTarget);
      }
      transitioningRef.current = false;
    }

    controls?.update();
  });

  return null;
}

const CAMERA_CONTROLS_BAR_STYLE: React.CSSProperties = {
  position: 'absolute',
  right: 14,
  bottom: 12,
  zIndex: 10,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--aura-spacing-1)',
  padding: 'var(--aura-spacing-1)',
  background: 'var(--aura-x-bubble-ai-bg, var(--aura-bg))',
  backdropFilter: 'var(--aura-x-glass-blur, blur(12px))',
  WebkitBackdropFilter: 'var(--aura-x-glass-blur, blur(12px))',
  border: '1px solid var(--aura-border)',
  borderRadius: 'var(--aura-radius-md)',
  boxShadow: 'var(--aura-shadow-md)',
};

function getPresetButtonStyle(active: boolean): React.CSSProperties {
  return {
    padding: 'var(--aura-spacing-1) var(--aura-spacing-2)',
    border: 'none',
    borderRadius: 'var(--aura-radius-sm)',
    background: active ? 'var(--aura-primary-600)' : 'transparent',
    color: active ? 'var(--aura-text-inverse)' : 'var(--aura-text)',
    fontSize: 'var(--aura-font-size-xs)',
    fontWeight: active ? 600 : 400,
    lineHeight: 1.4,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition:
      'background var(--aura-duration-fast) var(--aura-easing), color var(--aura-duration-fast) var(--aura-easing)',
  };
}

export function Scene3D({
  height = 360,
  cameraPosition: cameraPositionProp,
  autoRotate: autoRotateProp,
  autoRotateSpeed: autoRotateSpeedProp,
  preset = 'default',
  enableRotate = true,
  showCameraControls = false,
  cameraPresets,
  onCameraPresetChange,
  performance = 'auto',
  pauseWhenHidden = true,
  children,
}: Scene3DProps) {
  // preset 提供视角基线，显式 props 覆盖（调用方只想微调一项时不用抄整套）
  const presetConfig = useMemo(() => getScenePresetConfig(preset), [preset]);
  const cameraPosition = cameraPositionProp ?? presetConfig.camera;
  const [camX, camY, camZ] = cameraPosition;
  const autoRotate = autoRotateProp ?? presetConfig.autoRotate;
  const autoRotateSpeed =
    autoRotateSpeedProp !== undefined && Number.isFinite(autoRotateSpeedProp)
      ? autoRotateSpeedProp
      : presetConfig.autoRotateSpeed;
  const { ref: sizeRef, size } = useElementSize<HTMLDivElement>();
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      sizeRef.current = node;
      setContainerEl(node);
    },
    [sizeRef],
  );
  const perf = useMemo(
    () => resolveScenePerformance(performance),
    [performance],
  );
  const isRenderActive = useRenderActive(containerEl, pauseWhenHidden);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [controls, setControls] = useState<OrbitControlsImpl | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  // 未显式传入 cameraPresets 时，使用内置 4 组预设并将「复位」同步为当前场景初始机位
  const resolvedCameraPresets = useMemo<readonly CameraPresetOption[]>(() => {
    if (cameraPresets && cameraPresets.length > 0) {
      return cameraPresets;
    }
    const initialPosition: Vector3Tuple = [camX, camY, camZ];
    return DEFAULT_CAMERA_PRESETS.map((item) =>
      item.key === 'reset' ? { ...item, position: initialPosition } : item,
    );
  }, [cameraPresets, camX, camY, camZ]);

  const [activePresetKey, setActivePresetKey] = useState<string | null>(
    () => resolvedCameraPresets[0]?.key ?? null,
  );
  const [transitionRequest, setTransitionRequest] =
    useState<CameraTransitionRequest | null>(null);
  const transitionNonceRef = useRef(0);

  const handleSelectCameraPreset = useCallback(
    (option: CameraPresetOption) => {
      const resolved = resolveCameraPreset(option.key, resolvedCameraPresets, [
        camX,
        camY,
        camZ,
      ]);
      transitionNonceRef.current += 1;
      setActivePresetKey(resolved.key);
      setTransitionRequest({
        preset: resolved,
        nonce: transitionNonceRef.current,
      });
      onCameraPresetChange?.(resolved);
    },
    [camX, camY, camZ, onCameraPresetChange, resolvedCameraPresets],
  );

  const handleUserInteract = useCallback(() => {
    setActivePresetKey(null);
  }, []);

  const handleWebglError = useCallback(() => {
    setWebglFailed(true);
  }, []);

  const project = useCallback(
    (worldPosition: Vector3): ScreenPoint => {
      if (!camera || size.width <= 0) return { x: 0, y: 0 };
      return projectToScreen(worldPosition, camera, size.width, size.height);
    },
    [camera, size.width, size.height],
  );

  const showTooltip = useCallback(
    (payload: TooltipPayload | null, worldPosition: Vector3) => {
      if (!payload) {
        setTooltip(null);
        return;
      }
      setTooltip({ payload, screen: project(worldPosition) });
    },
    [project],
  );

  const readToken = useCallback((token: string, fallback: string): string => {
    if (typeof getComputedStyle !== 'function') return fallback;
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(token)
      .trim();
    return value || fallback;
  }, []);

  const [overlay, setOverlay] = useState<React.ReactNode>(null);

  // 主题联动：<html> 的双轴属性任一变化即 bump，消费 readToken 的子组件
  // 借此重渲染并读到新色值（与 charts 包 useChartTheme 的订阅策略一致）
  const themeVersion = useThemeVersion();
  // 系列色板与 2D 图表同源：主题切换（themeVersion）时重读，保证 2D/3D 一套色
  const seriesColors = useMemo<string[]>(
    () => readAuraTheme().palette,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- themeVersion 变化即重读令牌
    [themeVersion],
  );

  const context = useMemo<SceneContextValue>(
    () => ({
      showTooltip,
      project,
      readToken,
      themeVersion,
      seriesColors,
      setOverlay,
    }),
    [showTooltip, project, readToken, themeVersion, seriesColors],
  );

  const tooltipItems = useMemo(
    () =>
      tooltip?.payload.series.map((item) => ({
        label: item.name,
        value: item.formatted,
        color: item.color,
      })),
    [tooltip],
  );

  return (
    <div
      ref={setContainerRef}
      style={{ width: '100%', height, position: 'relative' }}
      onPointerLeave={() => setTooltip(null)}
    >
      {size.width > 0 && size.height > 0 ? (
        <SceneErrorBoundary
          fallback={<SceneFallback height={height} />}
          onError={handleWebglError}
        >
          <Canvas
            dpr={perf.dpr}
            gl={{ antialias: perf.antialias }}
            frameloop={isRenderActive ? 'always' : 'never'}
            camera={{ position: cameraPosition, fov: 40, near: 1, far: 3000 }}
            onCreated={({ camera: created }) => setCamera(created)}
            fallback={<SceneFallback height={height} />}
          >
            <ambientLight intensity={0.8} />
            <directionalLight position={[320, 420, 240]} intensity={0.9} />
            <directionalLight position={[-240, 160, -180]} intensity={0.35} />
            <SceneControls
              enableRotate={enableRotate}
              autoRotate={autoRotate}
              maxPolarAngle={presetConfig.maxPolarAngle}
              autoRotateSpeed={autoRotateSpeed}
              onControlsChange={setControls}
            />
            <CameraPresetController
              controls={controls}
              transitionRequest={transitionRequest}
              onUserInteract={handleUserInteract}
            />
            <SceneContext.Provider value={context}>
              {children}
            </SceneContext.Provider>
          </Canvas>
        </SceneErrorBoundary>
      ) : null}

      {overlay}

      {showCameraControls && !webglFailed ? (
        <div
          role="group"
          aria-label="3D 视角预设"
          className="aura-scene3d-camera-controls"
          style={CAMERA_CONTROLS_BAR_STYLE}
        >
          {resolvedCameraPresets.map((item) => {
            const active = activePresetKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-label={item.ariaLabel ?? `切换至${item.label}视角`}
                aria-pressed={active}
                style={getPresetButtonStyle(active)}
                onClick={() => handleSelectCameraPreset(item)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {tooltip ? (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <Tooltip3D
            visible
            x={tooltip.screen.x}
            y={tooltip.screen.y}
            title={tooltip.payload.label}
            items={tooltipItems}
            bounds={{ width: size.width, height: size.height }}
          />
        </div>
      ) : null}
    </div>
  );
}
