'use client';

/**
 * 打字机：AI 流式回复的补位方案（无流式接口时模拟逐字输出）。
 * reduced-motion 下直接呈现全文；文本变化时重放。
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface TypewriterProps {
  text: string;
  /** 每个字符的间隔（毫秒） */
  speed?: number;
  /** 起始延时（毫秒） */
  delay?: number;
  /** 是否显示闪烁光标 */
  caret?: boolean;
  /** 全部输出完成时回调 */
  onComplete?: () => void;
  className?: string;
}

export function Typewriter({
  text,
  speed = 32,
  delay = 0,
  caret = true,
  onComplete,
  className,
}: TypewriterProps) {
  const reduced = useReducedMotion();
  // 用 Array.from 按 Unicode 码点切分，避免拆断 emoji 代理对产生乱码字符
  const chars = useMemo(() => Array.from(text), [text]);
  const [count, setCount] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    if (reduced) {
      setCount(chars.length);
      return;
    }
    setCount(0);
    let timer: ReturnType<typeof setInterval> | undefined;
    const startTimer = setTimeout(() => {
      timer = setInterval(() => {
        setCount((c) => {
          if (c >= chars.length) {
            clearInterval(timer);
            return c;
          }
          return c + 1;
        });
      }, speed);
    }, delay);
    return () => {
      clearTimeout(startTimer);
      clearInterval(timer);
    };
  }, [chars, speed, delay, reduced]);

  useEffect(() => {
    if (count >= chars.length && chars.length > 0 && !doneRef.current) {
      doneRef.current = true;
      onComplete?.();
    }
  }, [count, chars, onComplete]);

  const done = count >= chars.length;

  return (
    <span className={className}>
      {chars.slice(0, count).join('')}
      {caret && !done && (
        <motion.span
          aria-hidden
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
        >
          ▍
        </motion.span>
      )}
      <span aria-live="polite" style={{ position: 'absolute', left: -9999 }}>
        {done ? text : ''}
      </span>
    </span>
  );
}
