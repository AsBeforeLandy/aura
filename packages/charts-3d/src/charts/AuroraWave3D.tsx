import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { useElementSize } from '@aura-react-comp/charts';
import {
  resolveAuroraPalette,
  resolveAuroraQuality,
  type AuroraPalette,
  type AuroraPerformance,
  type AuroraQuality,
  type AuroraThemeMode,
} from '../core/aurora-wave';
import { useRenderActive, useThemeVersion } from '../core/useThemeVersion';

/** AuroraWave3D 组件属性（独立画布的丝绸极光波浪场氛围背景组件） */
export interface AuroraWave3DProps {
  /** 画布高度（像素）。@default 360 */
  height?: number;
  /** 自定义三色极光色带；缺省读取当前 Aura 主题令牌 */
  colors?: [string, string, string];
  /** 流动速度系数（0 = 静止）。@default 0.6 */
  speed?: number;
  /** 波浪振幅。@default 1.2 */
  amplitude?: number;
  /** 波浪空间频率。@default 1.15 */
  frequency?: number;
  /** 是否开启鼠标微视差倾角。@default true */
  interactive?: boolean;
  /** 硬件性能自适应分级。@default 'auto' */
  performance?: AuroraPerformance;
  /** 离屏或标签页隐藏时自动暂停 GPU 渲染。@default true */
  pauseWhenHidden?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /** 叠加于极光背景之上的前景内容 */
  children?: React.ReactNode;
}

const AURORA_VERT = `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
varying vec2 vUv;
varying float vWave;
varying vec3 vN;
varying vec3 vV;
float wave(vec2 p,float t,float f,float a){
return (sin(p.x*0.45*f+t*0.9)*0.55+cos(p.y*0.55*f-t*0.72+p.x*0.22*f)*0.30+sin((p.x*0.32-p.y*0.48)*f+t*1.18)*0.15)*a;
}
void main(){
vUv=uv;
vec2 p=vec2(position.x,-position.y);
float h=wave(p,uTime,uFreq,uAmp);
float e=0.08;
vec3 n=normalize(vec3(wave(p-vec2(e,0.0),uTime,uFreq,uAmp)-wave(p+vec2(e,0.0),uTime,uFreq,uAmp),2.0*e,wave(p-vec2(0.0,e),uTime,uFreq,uAmp)-wave(p+vec2(0.0,e),uTime,uFreq,uAmp)));
vWave=uAmp>0.0001?clamp((h/uAmp)*0.5+0.5,0.0,1.0):0.5;
vec4 mv=modelViewMatrix*vec4(p.x,h,p.y,1.0);
vN=normalize(normalMatrix*n);
vV=normalize(-mv.xyz);
gl_Position=projectionMatrix*mv;
}`;

const AURORA_FRAG = `
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform float uGlow;
uniform float uTime;
uniform float uDark;
varying vec2 vUv;
varying float vWave;
varying vec3 vN;
varying vec3 vV;
void main(){
float ndv=clamp(abs(dot(normalize(vN),normalize(vV))),0.0,1.0);
float fr=pow(max(1.0-ndv,0.0001),2.4);
float fl=clamp(vUv.x*0.70+vWave*0.45+sin(vUv.y*3.14159+uTime*0.35)*0.12,0.0,1.0);
vec3 silk=mix(mix(uA,uB,smoothstep(0.0,0.62,fl)),uC,smoothstep(0.38,1.0,vWave*0.65+vUv.y*0.35));
float cr=smoothstep(0.45,0.98,vWave);
vec3 col=silk*(0.72+0.35*cr)+mix(uB,uC,0.5)*(fr*0.85+cr*0.45)*uGlow;
float edge=smoothstep(0.0,0.16,vUv.x)*smoothstep(1.0,0.84,vUv.x)*smoothstep(0.0,0.22,vUv.y)*smoothstep(1.0,0.78,vUv.y);
float a=clamp(mix(0.56,0.88,uDark)*(0.45+0.55*fr+0.35*cr)*edge,0.0,0.96);
gl_FragColor=vec4(col,a);
}`;

function getMode(): AuroraThemeMode {
  if (typeof document === 'undefined') return 'light';
  const attr =
    document.documentElement.getAttribute('data-mode') ??
    document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** SSR 与客户端水合首帧共用的静态安全色板，避免渲染期直读 document / matchMedia */
function createInitialPalette(
  colors?: [string, string, string],
): AuroraPalette {
  const pick = (value: string | undefined, fallback: string) =>
    typeof value === 'string' && value.trim() ? value.trim() : fallback;
  return {
    colors: [
      pick(colors?.[0], '#7c3aed'),
      pick(colors?.[1], '#0ea5e9'),
      pick(colors?.[2], '#d8b4fe'),
    ],
    background: '#f8fafc',
    glowIntensity: 0.72,
    mode: 'light',
  };
}

function AuroraFallback({ palette }: { palette: AuroraPalette }) {
  const [c0, c1, c2] = palette.colors;
  return (
    <div
      data-aura-aurora-fallback="true"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: palette.mode === 'dark' ? 0.42 : 0.28,
        background: `radial-gradient(68% 60% at 24% 48%,${c0} 0%,transparent 68%),radial-gradient(64% 58% at 74% 44%,${c1} 0%,transparent 70%),radial-gradient(56% 52% at 52% 76%,${c2} 0%,transparent 72%)`,
      }}
    />
  );
}

class AuroraBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function AuroraMesh({
  palette,
  quality,
  speed,
  amplitude,
  frequency,
  interactive,
  reducedMotion,
  pointerRef,
}: {
  palette: AuroraPalette;
  quality: AuroraQuality;
  speed: number;
  amplitude: number;
  frequency: number;
  interactive: boolean;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(1.6);

  const geometry = useMemo(
    () => new THREE.PlaneGeometry(16, 10, quality.segmentsX, quality.segmentsZ),
    [quality.segmentsX, quality.segmentsZ],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: timeRef.current },
          uAmp: { value: amplitude },
          uFreq: { value: frequency },
          uA: { value: new THREE.Color(palette.colors[0]) },
          uB: { value: new THREE.Color(palette.colors[1]) },
          uC: { value: new THREE.Color(palette.colors[2]) },
          uGlow: { value: palette.glowIntensity },
          uDark: { value: palette.mode === 'dark' ? 1 : 0 },
        },
        vertexShader: AURORA_VERT,
        fragmentShader: AURORA_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 着色器单次编译，uniform 原地更新
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const u = material.uniforms;
    u.uAmp.value = amplitude;
    u.uFreq.value = frequency;
    u.uA.value.set(palette.colors[0]);
    u.uB.value.set(palette.colors[1]);
    u.uC.value.set(palette.colors[2]);
    u.uGlow.value = palette.glowIntensity;
    u.uDark.value = palette.mode === 'dark' ? 1 : 0;
  }, [amplitude, frequency, material, palette]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    if (!reducedMotion && speed !== 0) {
      timeRef.current += dt * speed * quality.frameFactor;
      material.uniforms.uTime.value = timeRef.current;
    }
    const mesh = meshRef.current;
    if (mesh) {
      const k = Math.min(1, dt * 4.5);
      const tx =
        interactive && !reducedMotion ? -pointerRef.current.y * 0.09 : 0;
      const ty =
        interactive && !reducedMotion ? pointerRef.current.x * 0.14 : 0;
      mesh.rotation.x += (tx - mesh.rotation.x) * k;
      mesh.rotation.y += (ty - mesh.rotation.y) * k;
    }
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} />;
}

/** AuroraWave3D：令牌驱动的 GLSL 3D 丝绸极光波浪场氛围背景组件 */
export const AuroraWave3D = React.forwardRef<HTMLDivElement, AuroraWave3DProps>(
  (
    {
      height = 360,
      colors,
      speed = 0.6,
      amplitude = 1.2,
      frequency = 1.15,
      interactive = true,
      performance = 'auto',
      pauseWhenHidden = true,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const { ref: sizeRef, size } = useElementSize<HTMLDivElement>();
    const [el, setEl] = useState<HTMLDivElement | null>(null);
    const themeVersion = useThemeVersion();
    const pointerRef = useRef({ x: 0, y: 0 });

    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        sizeRef.current = node;
        setEl(node);
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref, sizeRef],
    );

    const active = useRenderActive(el, pauseWhenHidden);
    const [palette, setPalette] = useState<AuroraPalette>(() =>
      createInitialPalette(colors),
    );
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
      const syncPalette = () =>
        setPalette(resolveAuroraPalette(getMode(), colors));
      syncPalette();
      if (typeof window === 'undefined' || !window.matchMedia) return undefined;
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener?.('change', syncPalette);
      return () => mq.removeEventListener?.('change', syncPalette);
    }, [colors, themeVersion]);

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return undefined;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReducedMotion(mq.matches);
      update();
      mq.addEventListener?.('change', update);
      return () => mq.removeEventListener?.('change', update);
    }, []);

    const quality = useMemo(
      () => resolveAuroraQuality(performance),
      [performance],
    );

    const onPointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!interactive) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        pointerRef.current.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pointerRef.current.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      },
      [interactive],
    );
    const onPointerLeave = useCallback(() => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    }, []);

    const fallback = <AuroraFallback palette={palette} />;

    return (
      <div
        ref={setRootRef}
        className={`aura-aurora-wave3d${className ? ` ${className}` : ''}`}
        style={{
          width: '100%',
          height,
          position: 'relative',
          overflow: 'hidden',
          background: palette.background,
          ...style,
        }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <div
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          {size.width > 0 && size.height > 0 ? (
            <AuroraBoundary fallback={fallback}>
              <Canvas
                dpr={quality.dpr}
                frameloop={active ? 'always' : 'never'}
                camera={{
                  position: [0, 3.8, 7.6],
                  fov: 42,
                  near: 0.1,
                  far: 100,
                }}
                gl={{ alpha: true, antialias: quality.antialias }}
                fallback={fallback}
              >
                <AuroraMesh
                  palette={palette}
                  quality={quality}
                  speed={speed}
                  amplitude={amplitude}
                  frequency={frequency}
                  interactive={interactive}
                  reducedMotion={reducedMotion}
                  pointerRef={pointerRef}
                />
              </Canvas>
            </AuroraBoundary>
          ) : (
            fallback
          )}
        </div>
        {children ? (
          <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>
            {children}
          </div>
        ) : null}
      </div>
    );
  },
);

AuroraWave3D.displayName = 'AuroraWave3D';
