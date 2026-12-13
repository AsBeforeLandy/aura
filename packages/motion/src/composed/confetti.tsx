'use client';

/**
 * 庆祝粒子（canvas 2d，物理精修版）：`fire` 计数器变化时发射一轮。
 *
 * 精修点：
 * - 形态：纸条（1:2.6）+ 圆点，纸条以 scaleY 正弦翻转模拟 3D 翻面；
 * - 物理：初速呈上抛扇形分布（±60°），空气阻力 0.985/帧，
 *   翻转速度与下落速度耦合，末段低速时水平摇摆（纸片飘落感）；
 * - reduced-motion 下不渲染任何内容；粒子全部离场后自动停止 rAF。
 */

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { motionConfettiColors } from '../tokens';

export interface ConfettiProps {
  /** 发射触发器：计数器 +1 发射一轮 */
  fire: number;
  count?: number;
  /** 发射原点（相对视口比例 0~1） */
  origin?: { x: number; y: number };
  colors?: string[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  /** 翻面相位（scaleY = sin(tilt) 模拟 3D 翻转） */
  tilt: number;
  tiltSpeed: number;
  w: number;
  h: number;
  color: string;
  life: number;
  decay: number;
  ribbon: boolean;
}

const DEFAULT_COLORS = [...motionConfettiColors];

/**
 * 从全局令牌实时读取 Confetti 默认色板：
 * --aura-motion-accent / cyan / blue / fuchsia 随双轴主题
 * （data-mode × data-palette）切换，fire 时读取即与当前主题一致。
 * 令牌缺失（SSR / 未引入 tokens.css）时回退 motionConfettiColors。
 */
function readThemeConfettiColors(): string[] {
  if (
    typeof getComputedStyle !== 'function' ||
    typeof document === 'undefined'
  ) {
    return DEFAULT_COLORS;
  }
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  return [
    token('--aura-motion-accent', DEFAULT_COLORS[0]),
    token('--aura-motion-cyan', DEFAULT_COLORS[1]),
    token('--aura-motion-blue', DEFAULT_COLORS[2]),
    token('--aura-motion-fuchsia', DEFAULT_COLORS[3]),
    token('--aura-motion-accent-strong', DEFAULT_COLORS[4]),
    token('--aura-motion-cyan', DEFAULT_COLORS[5]),
  ];
}

export function Confetti({
  fire,
  count = 120,
  origin = { x: 0.5, y: 0.6 },
  colors,
}: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!fire || reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform?.(dpr, 0, 0, dpr, 0, 0);
    const ox = origin.x * viewW;
    const oy = origin.y * viewH;

    // 发射瞬间取色：未显式传 colors 或传入空数组时回退主题默认色板
    const palette =
      colors && colors.length > 0 ? colors : readThemeConfettiColors();

    const parts: Particle[] = Array.from({ length: count }, (_, i) => {
      // 上抛扇形：-90° ± 60°
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * ((Math.PI * 2) / 3);
      const speed = 8 + Math.random() * 9;
      const ribbon = Math.random() > 0.55;
      return {
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.2,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 0.12 + Math.random() * 0.22,
        w: ribbon ? 5 + Math.random() * 4 : 7 + Math.random() * 5,
        h: ribbon ? 16 + Math.random() * 8 : 7 + Math.random() * 5,
        color: palette[i % palette.length],
        life: 1,
        decay: 0.007 + Math.random() * 0.007,
        ribbon,
      };
    });

    let raf = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      // 相对 60fps 归一化帧间隔，保证 120Hz/144Hz 屏幕物理速度一致并防止切标签跳变
      const rawDt = (now - lastTime) / (1000 / 60);
      const dt = rawDt > 0 ? Math.min(rawDt, 2.5) : 1;
      lastTime = now;

      ctx.clearRect(0, 0, viewW, viewH);
      let alive = false;
      const drag = Math.pow(0.985, dt);
      for (const p of parts) {
        p.life -= p.decay * dt;
        if (p.life <= 0) continue;
        alive = true;

        // 空气阻力 + 重力
        p.vx *= drag;
        p.vy = p.vy * drag + 0.32 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;

        // 翻面速度与下落速度耦合；低速末段水平摇摆（纸片飘落）
        p.tilt += p.tiltSpeed * (Math.abs(p.vy) / 14 + 0.35) * dt;
        if (p.vy > -1 && p.life < 0.7) {
          p.x += Math.sin(p.tilt * 0.5) * 0.35 * dt;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.ribbon) {
          // 纸条：scaleY 正弦翻转模拟 3D 翻面
          ctx.scale(1, Math.sin(p.tilt));
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, viewW, viewH);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, viewW, viewH);
    };
    // origin/colors 变化不重发；fire 是唯一触发器
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fire, reduced, count]);

  if (reduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 9998,
      }}
    />
  );
}
