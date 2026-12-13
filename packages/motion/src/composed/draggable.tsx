'use client';

/**
 * 自由拖拽：约束在包装容器内、可选网格吸附与惯性。
 * reduced-motion 下退化为静态内容（不可拖）。
 */

import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion } from 'motion/react';

export interface DraggableProps {
  children: ReactNode;
  /** 约束在包装容器内；false = 自由（仍受视口物理限制） */
  bounds?: 'parent' | false;
  /** 松手后吸附的网格尺寸 [x, y]（px） */
  grid?: [number, number];
  /** 拖拽释放后的惯性；默认开 */
  inertia?: boolean;
  axis?: 'x' | 'y' | 'both';
  className?: string;
  style?: React.CSSProperties;
}

export function Draggable({
  children,
  bounds = 'parent',
  grid,
  inertia = true,
  axis = 'both',
  className,
  style,
}: DraggableProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const validGrid = grid && grid[0] > 0 && grid[1] > 0 ? grid : undefined;
  const snapStep = validGrid ? (axis === 'y' ? validGrid[1] : validGrid[0]) : 0;
  const dragTransition =
    inertia && snapStep > 0
      ? {
          power: 0.3,
          timeConstant: 700,
          modifyTarget: (target: number) =>
            Math.round(target / snapStep) * snapStep,
        }
      : { power: 0.3, timeConstant: 700 };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: 'relative', minHeight: 48, minWidth: 48, ...style }}
    >
      <motion.div
        drag={axis === 'both' ? true : axis}
        dragConstraints={bounds === 'parent' ? wrapRef : false}
        dragMomentum={inertia}
        /* 拖出边界时的橡皮筋系数；0.5 是 Motion 的默认值，手感最接近原生 */
        dragElastic={0.5}
        /* 松手惯性：inertia=true 且启用网格时交由 modifyTarget 丝滑吸附 */
        dragTransition={dragTransition}
        style={{
          x,
          y,
          touchAction: 'none',
          display: 'inline-block',
          cursor: 'grab',
        }}
        whileDrag={{ cursor: 'grabbing' }}
        onDragEnd={() => {
          if (!inertia && validGrid) {
            x.set(Math.round(x.get() / validGrid[0]) * validGrid[0]);
            y.set(Math.round(y.get() / validGrid[1]) * validGrid[1]);
          }
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
