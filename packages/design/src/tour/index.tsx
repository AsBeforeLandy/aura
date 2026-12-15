import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close } from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useFocusTrap,
  useOverlayEffects,
  type OverlayContainer,
} from '../_utils/overlay';
import { formatLocaleMessage, useLocale } from '../locale';
import {
  clampStepIndex,
  computeTourCardPosition,
  getHighlightRect,
  resolveTargetElement,
  type TourPlacement,
  type TourTargetRect,
  type TourType,
} from './utils';
import './index.less';

export type { TourPlacement, TourType };

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** 步骤导航按钮扩展配置 */
export interface TourStepButtonProps {
  /** 自定义按钮文案 */
  children?: React.ReactNode;
  /** 点击扩展回调 */
  onClick?: () => void;
  /** 是否禁用该按钮 */
  disabled?: boolean;
}

/** 单个漫游步骤配置 */
export interface TourStepProps {
  /** 高亮目标元素（回调或 DOM 节点；缺省或返回 null 时居中展示） */
  target?: (() => HTMLElement | null) | HTMLElement | null;
  /** 步骤标题 */
  title?: React.ReactNode;
  /** 步骤详细说明 */
  description?: React.ReactNode;
  /** 步骤顶部封面插图或自定义预览节点 */
  cover?: React.ReactNode;
  /**
   * 卡片相对于目标元素的弹出方位
   * @default 'bottom'
   */
  placement?: TourPlacement;
  /** 下一步 / 完成按钮配置 */
  nextButtonProps?: TourStepButtonProps;
  /** 上一步按钮配置 */
  prevButtonProps?: TourStepButtonProps;
  /** 单步覆盖是否展示镂空遮罩 */
  mask?: boolean;
  /** 单步覆盖卡片视觉风格 */
  type?: TourType;
  /** 单步卡片自定义类名 */
  className?: string;
  /** 单步卡片自定义样式 */
  style?: React.CSSProperties;
}

/** 自定义步骤指示器渲染函数 */
export type TourIndicatorsRender = (
  current: number,
  total: number,
) => React.ReactNode;

/** Tour 漫游式引导组件属性 */
export interface TourProps {
  /**
   * 是否开启漫游引导
   * @default false
   */
  open?: boolean;
  /** 漫游步骤列表 */
  steps?: TourStepProps[];
  /** 当前步骤索引（受控，从 0 开始） */
  current?: number;
  /**
   * 默认起始步骤索引（非受控，从 0 开始）
   * @default 0
   */
  defaultCurrent?: number;
  /** 步骤切换回调 */
  onChange?: (current: number) => void;
  /** 关闭引导回调（点击关闭按钮、按 ESC 或完成最后一步时触发） */
  onClose?: (current: number) => void;
  /** 点击最后一步完成按钮时触发 */
  onFinish?: () => void;
  /**
   * 是否显示全屏镂空遮罩层
   * @default true
   */
  mask?: boolean;
  /**
   * 引导卡片视觉风格
   * @default 'default'
   */
  type?: TourType;
  /** 自定义步骤指示器渲染函数 */
  indicatorsRender?: TourIndicatorsRender;
  /**
   * 浮层 z-index 层级
   * @default 1001
   */
  zIndex?: number;
  /** 自定义关闭图标；传 `false` 隐藏关闭按钮 */
  closeIcon?: React.ReactNode | boolean;
  /** 自定义浮层挂载容器（传 `false` 时原地渲染） */
  getPopupContainer?: OverlayContainer;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

export const Tour = forwardRef<HTMLDivElement, TourProps>(
  (
    {
      open = false,
      steps = [],
      current: controlledCurrent,
      defaultCurrent = 0,
      onChange,
      onClose,
      onFinish,
      mask = true,
      type = 'default',
      indicatorsRender,
      zIndex = 1001,
      closeIcon,
      getPopupContainer,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const maskId = useId();
    const titleId = useId();

    const isControlled = controlledCurrent !== undefined;
    const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
    const total = steps.length;
    const activeIndex = clampStepIndex(
      isControlled ? controlledCurrent : internalCurrent,
      total,
    );
    const activeStep = total > 0 ? steps[activeIndex] : undefined;
    const isVisible = Boolean(open && activeStep);

    const cardRef = useRef<HTMLDivElement | null>(null);
    const rafRef = useRef<number | null>(null);

    const [targetRect, setTargetRect] = useState<TourTargetRect | null>(null);
    const [viewport, setViewport] = useState<{ width: number; height: number }>(
      () => ({
        width: typeof window !== 'undefined' ? window.innerWidth : 1024,
        height: typeof window !== 'undefined' ? window.innerHeight : 768,
      }),
    );
    const [cardPos, setCardPos] = useState<{
      top: number;
      left: number;
      actualPlacement: TourPlacement | 'center';
    }>({
      top: 0,
      left: 0,
      actualPlacement: 'center',
    });

    // 关闭时重置非受控内部索引为 defaultCurrent，便于下次重新开启从头开始
    useEffect(() => {
      if (!open && !isControlled) {
        setInternalCurrent(defaultCurrent);
      }
    }, [open, isControlled, defaultCurrent]);

    const goToStep = useCallback(
      (nextIndex: number) => {
        const clamped = clampStepIndex(nextIndex, total);
        if (!isControlled) {
          setInternalCurrent(clamped);
        }
        onChange?.(clamped);
      },
      [total, isControlled, onChange],
    );

    const handleClose = useCallback(() => {
      onClose?.(activeIndex);
    }, [onClose, activeIndex]);

    const handlePrev = useCallback(() => {
      activeStep?.prevButtonProps?.onClick?.();
      if (activeIndex > 0) {
        goToStep(activeIndex - 1);
      }
    }, [activeStep, activeIndex, goToStep]);

    const handleNext = useCallback(() => {
      activeStep?.nextButtonProps?.onClick?.();
      const isLast = activeIndex >= total - 1;
      if (isLast) {
        onFinish?.();
        onClose?.(activeIndex);
      } else {
        goToStep(activeIndex + 1);
      }
    }, [activeStep, activeIndex, total, onFinish, onClose, goToStep]);

    // 复用全局 ESC 栈关闭与焦点陷阱
    useOverlayEffects(isVisible, true, false, handleClose);
    useFocusTrap(isVisible, cardRef);

    const syncGeometry = useCallback(() => {
      if (typeof window === 'undefined' || !activeStep) return;

      const viewW = window.innerWidth || 1024;
      const viewH = window.innerHeight || 768;
      setViewport({ width: viewW, height: viewH });

      const targetEl = resolveTargetElement(activeStep.target);
      let nextTargetRect: TourTargetRect | null = null;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        nextTargetRect = {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          right: rect.right,
          bottom: rect.bottom,
        };
      }
      setTargetRect(nextTargetRect);

      const cardEl = cardRef.current;
      const cardRect = cardEl?.getBoundingClientRect();
      const cardWidth = cardRect?.width || 320;
      const cardHeight = cardRect?.height || 180;

      const pos = computeTourCardPosition(
        nextTargetRect,
        { width: cardWidth, height: cardHeight },
        { width: viewW, height: viewH },
        activeStep.placement ?? 'bottom',
      );
      setCardPos(pos);
    }, [activeStep]);

    // 切换步骤时将目标元素温和滚动进可视区，并监听 resize/scroll（rAF 节流）
    useIsomorphicLayoutEffect(() => {
      if (!isVisible || typeof window === 'undefined') return undefined;

      const targetEl = resolveTargetElement(activeStep?.target);
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }

      syncGeometry();

      const scheduleSync = () => {
        if (rafRef.current !== null) return;
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          syncGeometry();
        });
      };

      window.addEventListener('resize', scheduleSync);
      window.addEventListener('scroll', scheduleSync, true);
      return () => {
        window.removeEventListener('resize', scheduleSync);
        window.removeEventListener('scroll', scheduleSync, true);
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [isVisible, activeStep, activeIndex, syncGeometry]);

    if (!isVisible || !activeStep) {
      return null;
    }

    const effectiveMask = activeStep.mask ?? mask;
    const effectiveType = activeStep.type ?? type;
    const isFirst = activeIndex === 0;
    const isLast = activeIndex === total - 1;
    const highlight = targetRect ? getHighlightRect(targetRect) : null;

    const indicatorText = formatLocaleMessage(locale.tour.stepIndicator, {
      current: activeIndex + 1,
      total,
    });

    const indicatorsNode = indicatorsRender ? (
      indicatorsRender(activeIndex, total)
    ) : (
      <div className={prefixCls('tour-indicators')} aria-label={indicatorText}>
        {total <= 6 ? (
          steps.map((_, idx) => (
            <span
              key={idx}
              className={classNames(
                prefixCls('tour-indicator'),
                idx === activeIndex && prefixCls('tour-indicator-active'),
              )}
              aria-hidden="true"
            />
          ))
        ) : (
          <span className={prefixCls('tour-indicator-text')}>
            {indicatorText}
          </span>
        )}
      </div>
    );

    const cardCls = classNames(
      prefixCls('tour-card'),
      effectiveType === 'primary' && prefixCls('tour-card-primary'),
      className,
      activeStep.className,
    );

    const overlayContent = (
      <div className={prefixCls('tour-root')} style={{ zIndex }}>
        {/* SVG 镂空遮罩层 */}
        {effectiveMask && (
          <svg
            className={prefixCls('tour-mask')}
            width={viewport.width}
            height={viewport.height}
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            aria-hidden="true"
          >
            <defs>
              <mask id={maskId}>
                <rect x={0} y={0} width="100%" height="100%" fill="white" />
                {highlight && (
                  <rect
                    x={highlight.x}
                    y={highlight.y}
                    width={highlight.width}
                    height={highlight.height}
                    rx={highlight.rx}
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              x={0}
              y={0}
              width="100%"
              height="100%"
              className={prefixCls('tour-mask-rect')}
              mask={`url(#${maskId})`}
            />
            {highlight && (
              <rect
                x={highlight.x}
                y={highlight.y}
                width={highlight.width}
                height={highlight.height}
                rx={highlight.rx}
                className={prefixCls('tour-mask-spotlight')}
              />
            )}
          </svg>
        )}

        {/* 引导卡片 */}
        <div
          ref={(node) => {
            cardRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref)
              (ref as React.MutableRefObject<HTMLDivElement | null>).current =
                node;
          }}
          role="dialog"
          aria-modal={effectiveMask || undefined}
          aria-labelledby={activeStep.title ? titleId : undefined}
          aria-label={!activeStep.title ? indicatorText : undefined}
          tabIndex={-1}
          data-placement={cardPos.actualPlacement}
          className={cardCls}
          style={{
            position: 'fixed',
            top: cardPos.top,
            left: cardPos.left,
            ...style,
            ...activeStep.style,
          }}
        >
          {closeIcon !== false && (
            <button
              type="button"
              className={prefixCls('tour-close')}
              aria-label={locale.tour.closeAriaLabel}
              onClick={handleClose}
            >
              {closeIcon && closeIcon !== true ? (
                closeIcon
              ) : (
                <Close size={14} />
              )}
            </button>
          )}

          {activeStep.cover && (
            <div className={prefixCls('tour-cover')}>{activeStep.cover}</div>
          )}

          {activeStep.title && (
            <div id={titleId} className={prefixCls('tour-title')}>
              {activeStep.title}
            </div>
          )}

          {activeStep.description && (
            <div className={prefixCls('tour-description')}>
              {activeStep.description}
            </div>
          )}

          <div className={prefixCls('tour-footer')}>
            {indicatorsNode}
            <div className={prefixCls('tour-actions')}>
              {!isFirst && (
                <button
                  type="button"
                  disabled={activeStep.prevButtonProps?.disabled}
                  className={prefixCls('tour-prev-btn')}
                  onClick={handlePrev}
                >
                  {activeStep.prevButtonProps?.children ?? locale.tour.prev}
                </button>
              )}
              <button
                type="button"
                disabled={activeStep.nextButtonProps?.disabled}
                className={prefixCls('tour-next-btn')}
                onClick={handleNext}
              >
                {activeStep.nextButtonProps?.children ??
                  (isLast ? locale.tour.finish : locale.tour.next)}
              </button>
            </div>
          </div>
        </div>
      </div>
    );

    return <>{renderOverlayPortal(overlayContent, getPopupContainer)}</>;
  },
);

Tour.displayName = 'Tour';
