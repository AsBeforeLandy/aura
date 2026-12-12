import React, {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  calculateAffixState,
  getAffixTargetRect,
  isAffixWindow,
  isSameAffixResult,
  type AffixCalcResult,
} from './utils';
import './index.less';

export interface AffixProps {
  /** 距离窗口/容器顶部达到指定偏移量后触发固钉（px）；与 `offsetBottom` 均未设置时默认为 `0` */
  offsetTop?: number;
  /** 距离窗口/容器底部达到指定偏移量后触发固钉（px） */
  offsetBottom?: number;
  /** 设置需要监听其滚动事件的元素，默认监听 `window` */
  target?: () => Window | HTMLElement | null;
  /** 固定状态改变时触发的回调函数 */
  onChange?: (affixed: boolean) => void;
  /** 固钉包裹的子元素 */
  children?: React.ReactNode;
  /** 自定义外层容器类名 */
  className?: string;
  /** 自定义外层容器样式 */
  style?: React.CSSProperties;
}

/** 固钉组件，将页面元素钉在可视范围顶部或底部 */
export const Affix = forwardRef<HTMLDivElement, AffixProps>(
  (
    { offsetTop, offsetBottom, target, onChange, children, className, style },
    ref,
  ) => {
    const [affixState, setAffixState] = useState<AffixCalcResult>({
      affixed: false,
    });

    const placeholderRef = useRef<HTMLDivElement | null>(null);
    const fixedRef = useRef<HTMLDivElement | null>(null);
    const stateRef = useRef<AffixCalcResult>(affixState);
    const rafRef = useRef<number | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const setPlaceholderNode = useCallback(
      (node: HTMLDivElement | null) => {
        placeholderRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const resolveTarget = useCallback((): Window | HTMLElement | null => {
      if (typeof window === 'undefined') return null;
      if (typeof target === 'function') {
        return target();
      }
      return window;
    }, [target]);

    const measureAndUpdate = useCallback(() => {
      if (typeof window === 'undefined') return;
      const placeholderEl = placeholderRef.current;
      const targetNode = resolveTarget();
      if (!placeholderEl || !targetNode) return;

      const placeholderRect = placeholderEl.getBoundingClientRect();
      const targetRect = getAffixTargetRect(targetNode);
      const nextResult = calculateAffixState(
        placeholderRect,
        targetRect,
        window.innerHeight,
        offsetTop,
        offsetBottom,
      );

      if (!isSameAffixResult(stateRef.current, nextResult)) {
        const prevAffixed = stateRef.current.affixed;
        stateRef.current = nextResult;
        setAffixState(nextResult);
        if (prevAffixed !== nextResult.affixed) {
          onChangeRef.current?.(nextResult.affixed);
        }
      }
    }, [resolveTarget, offsetTop, offsetBottom]);

    useEffect(() => {
      if (typeof window === 'undefined') return undefined;
      const targetNode = resolveTarget();
      if (!targetNode) return undefined;

      measureAndUpdate();

      const scheduleMeasure = () => {
        if (rafRef.current !== null) return;
        let called = false;
        const id = window.requestAnimationFrame(() => {
          called = true;
          rafRef.current = null;
          measureAndUpdate();
        });
        if (!called) {
          rafRef.current = id;
        }
      };

      const isWin = isAffixWindow(targetNode);
      targetNode.addEventListener('scroll', scheduleMeasure, { passive: true });
      window.addEventListener('resize', scheduleMeasure, { passive: true });
      if (!isWin) {
        window.addEventListener('scroll', scheduleMeasure, { passive: true });
      }

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          scheduleMeasure();
        });
        if (placeholderRef.current) {
          resizeObserver.observe(placeholderRef.current);
        }
        if (fixedRef.current) {
          resizeObserver.observe(fixedRef.current);
        }
      }

      return () => {
        targetNode.removeEventListener('scroll', scheduleMeasure);
        window.removeEventListener('resize', scheduleMeasure);
        if (!isWin) {
          window.removeEventListener('scroll', scheduleMeasure);
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
        }
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [resolveTarget, measureAndUpdate]);

    const outerStyle: React.CSSProperties | undefined =
      affixState.affixed && affixState.placeholderStyle
        ? {
            ...style,
            width: affixState.placeholderStyle.width,
            height: affixState.placeholderStyle.height,
          }
        : style;

    const innerCls = classNames(
      prefixCls('affix-content'),
      affixState.affixed && prefixCls('affix-fixed'),
    );

    return (
      <div
        ref={setPlaceholderNode}
        className={classNames(prefixCls('affix'), className)}
        style={outerStyle}
      >
        <div
          ref={fixedRef}
          className={innerCls}
          style={affixState.affixed ? affixState.fixedStyle : undefined}
        >
          {children}
        </div>
      </div>
    );
  },
);

Affix.displayName = 'Affix';
