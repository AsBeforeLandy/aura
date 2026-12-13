'use client';

/**
 * 时间线编排：进入视口后按 `at`（秒，相对序列起点）依次触发各 Step。
 * loop / 倒放的完整编排器属 M3；本版覆盖"依次揭示"这一最高频场景。
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from 'motion/react';
import { motionDurations, motionEases, type DurationToken } from '../tokens';

const TimelineContext = createContext<{ playing: boolean }>({ playing: false });

export interface TimelineProps {
  children: ReactNode;
  /** 进入视口自动播放；默认 true。传 playing 受控时此项不生效 */
  autoplay?: boolean;
  /** 受控播放态：传入时完全由外部控制，跳过 IntersectionObserver 监听 */
  playing?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function Timeline({
  children,
  autoplay = true,
  playing: playingProp,
  className,
  style,
}: TimelineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const isControlled = playingProp !== undefined;
  const [innerPlaying, setInnerPlaying] = useState(false);

  useEffect(() => {
    if (isControlled || !autoplay) return;
    if (reduced) {
      setInnerPlaying(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    // 无 IntersectionObserver 的环境（jsdom、老旧浏览器、SSR 水合前）直接播放，
    // 避免 ReferenceError 与「内容永远停在 opacity 0」
    if (typeof IntersectionObserver === 'undefined') {
      setInnerPlaying(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInnerPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoplay, isControlled, reduced]);

  const playing = isControlled ? playingProp : reduced ? true : innerPlaying;

  return (
    <TimelineContext.Provider value={{ playing }}>
      <div
        ref={ref}
        className={className}
        style={style}
        data-motion-state={playing ? 'playing' : 'paused'}
      >
        {children}
      </div>
    </TimelineContext.Provider>
  );
}

export interface TimelineStepProps extends Omit<
  HTMLMotionProps<'div'>,
  'initial' | 'animate' | 'transition'
> {
  /** 相对序列起点的触发时刻（秒） */
  at: number;
  duration?: DurationToken;
}

export function TimelineStepBase({
  at,
  duration = 'normal',
  ...rest
}: TimelineStepProps) {
  const { playing } = useContext(TimelineContext);
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <motion.div
        initial={false}
        animate={{ opacity: playing ? 1 : 0, y: 0 }}
        transition={{ duration: 0, delay: 0 }}
        {...rest}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={playing ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
      transition={{
        duration: motionDurations[duration],
        ease: motionEases.decelerate,
        delay: playing ? at : 0,
      }}
      {...rest}
    />
  );
}

export const TimelineWithStep = Timeline as typeof Timeline & {
  Step: typeof TimelineStepBase;
};
TimelineWithStep.Step = TimelineStepBase;

/**
 * 命令式编排：按绝对时刻（秒）调度多个元素的动画，支持并行与精确时序。
 * 卸载或重新触发播放时会自动清理未触发的定时器并停止在播动画。
 */
export interface SequenceStep {
  /** 绝对触发时刻（秒） */
  at: number;
  target: React.RefObject<HTMLElement | null>;
  to: Record<string, number | string>;
  options?: { duration?: number; ease?: [number, number, number, number] };
}

interface StoppableAnimation extends PromiseLike<unknown> {
  stop?: () => void;
}

export function useSequence() {
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const resolversRef = useRef<Set<() => void>>(new Set());
  const controlsRef = useRef<Set<StoppableAnimation>>(new Set());
  const runIdRef = useRef(0);

  const cleanup = useCallback(() => {
    runIdRef.current += 1;
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
    resolversRef.current.forEach((resolve) => resolve());
    resolversRef.current.clear();
    controlsRef.current.forEach((ctrl) => ctrl.stop?.());
    controlsRef.current.clear();
  }, []);

  useEffect(() => cleanup, [cleanup]);

  return useCallback(
    async (steps: SequenceStep[]) => {
      cleanup();
      const runId = runIdRef.current;
      const start = performance.now();

      await Promise.all(
        steps.map(async (step) => {
          const wait = step.at * 1000 - (performance.now() - start);
          if (wait > 0) {
            await new Promise<void>((resolve) => {
              const finish = () => {
                resolversRef.current.delete(finish);
                resolve();
              };
              resolversRef.current.add(finish);
              const timerId = setTimeout(() => {
                timersRef.current.delete(timerId);
                finish();
              }, wait);
              timersRef.current.add(timerId);
            });
          }
          if (runId !== runIdRef.current || !step.target.current) return;
          const ctrl = animate(step.target.current, step.to, {
            duration: 0.4,
            ...step.options,
          }) as unknown as StoppableAnimation;
          controlsRef.current.add(ctrl);
          try {
            await ctrl;
          } finally {
            controlsRef.current.delete(ctrl);
          }
        }),
      );
    },
    [cleanup],
  );
}
