'use client';

/**
 * 多层视差：每层以不同速度因子跟随滚动位移（负值反向）。
 * 仅位移 transform，合成器友好。
 */

import { useRef, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';

export interface ParallaxLayerSpec {
  /** 速度因子：0.3 = 滚动 100px 该层移动 30px；负值反向 */
  speed: number;
  node: ReactNode;
}

export interface ParallaxProps {
  layers: ParallaxLayerSpec[];
  /** 位移弹簧平滑（0 关闭，视差一般不需要） */
  smooth?: number;
  style?: React.CSSProperties;
  className?: string;
}

export function Parallax({
  layers,
  smooth = 0,
  style,
  className,
}: ParallaxProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <div className={className} style={{ position: 'relative', ...style }}>
        {layers.map((layer, i) => (
          <div key={i}>{layer.node}</div>
        ))}
      </div>
    );
  }

  return (
    <ParallaxMotion
      layers={layers}
      smooth={smooth}
      style={style}
      className={className}
    />
  );
}

/** 仅创建单一 useScroll 实例并共享给所有层，避免 N 层重复订阅滚动事件 */
function ParallaxMotion({
  layers,
  smooth,
  style,
  className,
}: {
  layers: ParallaxLayerSpec[];
  smooth: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: 'relative', ...style }}
    >
      {layers.map((layer, i) => (
        <ParallaxLayer
          key={i}
          scrollYProgress={scrollYProgress}
          speed={layer.speed}
          smooth={smooth}
        >
          {layer.node}
        </ParallaxLayer>
      ))}
    </div>
  );
}

function ParallaxLayer({
  scrollYProgress,
  speed,
  smooth,
  children,
}: {
  scrollYProgress: MotionValue<number>;
  speed: number;
  smooth: number;
  children: ReactNode;
}) {
  const raw = useTransform(
    scrollYProgress,
    [0, 1],
    [speed * 100, speed * -100],
  );
  const springed = useSpring(raw, { stiffness: 150, damping: 30 });
  const y = smooth > 0 ? springed : raw;
  return <motion.div style={{ y }}>{children}</motion.div>;
}
