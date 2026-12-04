import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  renderOverlayPortal,
  useAnchoredOverlay,
  useOverlayEffects,
  type AnchoredPlacement,
  type OverlayContainer,
} from '../_utils/overlay';
import { usePopupContainer } from '../config-provider';
import { useLocale } from '../locale';
import './index.less';

/** 气泡卡片弹出方位（12 方位） */
export type PopoverPlacement = AnchoredPlacement;

/** 气泡卡片触发方式 */
export type PopoverTrigger = 'click' | 'hover' | 'focus';

/** 气泡卡片挂载容器配置 */
export type PopoverPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

export interface PopoverProps {
  /** 卡片标题 */
  title?: React.ReactNode;
  /** 卡片内容 */
  content?: React.ReactNode;
  /** 触发方式
   *  @default 'click'
   */
  trigger?: PopoverTrigger;
  /** 弹出方位（12 方位，自动防裁切翻转）
   *  @default 'top'
   */
  placement?: PopoverPlacement;
  /** 受控展开状态 */
  open?: boolean;
  /** 非受控初始展开状态
   *  @default false
   */
  defaultOpen?: boolean;
  /** 展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 鼠标移入后延迟展开（毫秒）
   *  @default 0
   */
  mouseEnterDelay?: number;
  /** 鼠标移出后延迟关闭（毫秒，防止移入弹层间隙闪退）
   *  @default 100
   */
  mouseLeaveDelay?: number;
  /** 是否禁用触发
   *  @default false
   */
  disabled?: boolean;
  /** 是否展示指向箭头
   *  @default true
   */
  arrow?: boolean;
  /** 弹层挂载容器，传 false 时原地渲染 */
  getPopupContainer?: PopoverPopupContainer;
  /** 自定义容器类名 */
  className?: string;
  /** 自定义容器样式 */
  style?: React.CSSProperties;
  /** 触发目标元素（单个 ReactElement） */
  children: React.ReactElement;
}

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(
  (
    {
      title,
      content,
      trigger = 'click',
      placement = 'top',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      mouseEnterDelay = 0,
      mouseLeaveDelay = 100,
      disabled = false,
      arrow = true,
      getPopupContainer,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const contextPopupContainer = usePopupContainer();
    const popoverId = useId();
    const titleId = useId();
    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const currentOpen = isControlled ? controlledOpen : internalOpen;

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    const clearHoverTimers = useCallback(() => {
      if (enterTimerRef.current !== null) {
        clearTimeout(enterTimerRef.current);
        enterTimerRef.current = null;
      }
      if (leaveTimerRef.current !== null) {
        clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    }, []);

    useEffect(() => clearHoverTimers, [clearHoverTimers]);

    const setOpen = useCallback(
      (nextOpen: boolean) => {
        if (disabled) return;
        if (!isControlled) {
          setInternalOpen(nextOpen);
        }
        onOpenChangeRef.current?.(nextOpen);
      },
      [disabled, isControlled],
    );

    const scheduleHoverOpen = useCallback(() => {
      if (disabled) return;
      clearHoverTimers();
      if (mouseEnterDelay > 0) {
        enterTimerRef.current = setTimeout(() => {
          enterTimerRef.current = null;
          setOpen(true);
        }, mouseEnterDelay);
      } else {
        setOpen(true);
      }
    }, [disabled, clearHoverTimers, mouseEnterDelay, setOpen]);

    const scheduleHoverClose = useCallback(() => {
      if (disabled) return;
      clearHoverTimers();
      if (mouseLeaveDelay > 0) {
        leaveTimerRef.current = setTimeout(() => {
          leaveTimerRef.current = null;
          setOpen(false);
        }, mouseLeaveDelay);
      } else {
        setOpen(false);
      }
    }, [disabled, clearHoverTimers, mouseLeaveDelay, setOpen]);

    // ESC 栈关闭
    useOverlayEffects(currentOpen, true, false, () => {
      clearHoverTimers();
      setOpen(false);
    });

    // 点击外部关闭（同时判断 triggerRef 与 popupRef）
    useEffect(() => {
      if (!currentOpen) return undefined;

      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          clearHoverTimers();
          setOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [currentOpen, clearHoverTimers, setOpen]);

    const hasTitle = title !== undefined && title !== null;
    const hasContent = content !== undefined && content !== null;
    const shouldRenderPopup = currentOpen && (hasTitle || hasContent);

    const { style: anchoredStyle, actualPlacement } = useAnchoredOverlay({
      open: shouldRenderPopup,
      triggerRef,
      popupRef,
      placement,
      gap: arrow ? 8 : 6,
    });

    const childOwnProps = children.props as Record<string, unknown>;
    const childProps: Record<string, unknown> = {
      'aria-expanded': currentOpen,
      'aria-controls': shouldRenderPopup ? popoverId : undefined,
    };

    if (trigger === 'click') {
      childProps.onClick = (e: React.MouseEvent) => {
        setOpen(!currentOpen);
        (
          childOwnProps.onClick as ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    } else if (trigger === 'focus') {
      childProps.onFocus = (e: React.FocusEvent) => {
        setOpen(true);
        (
          childOwnProps.onFocus as ((ev: React.FocusEvent) => void) | undefined
        )?.(e);
      };
    }

    const handleMouseEnter = () => {
      if (trigger === 'hover') {
        scheduleHoverOpen();
      }
    };

    const handleMouseLeave = () => {
      if (trigger === 'hover') {
        scheduleHoverClose();
      }
    };

    const handleFocusBlur = (e: React.FocusEvent<HTMLDivElement>) => {
      if (trigger !== 'focus') return;
      const related = e.relatedTarget as Node | null;
      if (
        !triggerRef.current?.contains(related) &&
        !popupRef.current?.contains(related)
      ) {
        setOpen(false);
      }
    };

    const resolvePopupContainer = (): OverlayContainer | undefined => {
      if (getPopupContainer === false) return false;
      if (typeof getPopupContainer === 'function') {
        return () => getPopupContainer(triggerRef.current ?? undefined);
      }
      if (getPopupContainer !== undefined) {
        return getPopupContainer;
      }
      if (contextPopupContainer) {
        return () => contextPopupContainer(triggerRef.current ?? undefined);
      }
      return undefined;
    };

    const wrapperCls = classNames(prefixCls('popover-wrapper'), className);
    const cardCls = classNames(
      prefixCls('popover'),
      prefixCls(`popover-${actualPlacement}`),
      prefixCls('popover-visible'),
    );

    const popupNode = shouldRenderPopup ? (
      <div
        ref={popupRef}
        id={popoverId}
        className={cardCls}
        style={anchoredStyle}
        role="dialog"
        data-placement={actualPlacement}
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-label={hasTitle ? undefined : locale.popover.defaultTitle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onBlur={handleFocusBlur}
      >
        <div className={prefixCls('popover-inner')}>
          {hasTitle && (
            <div id={titleId} className={prefixCls('popover-title')}>
              {title}
            </div>
          )}
          {hasContent && (
            <div className={prefixCls('popover-content')}>{content}</div>
          )}
        </div>
        {arrow && (
          <div className={prefixCls('popover-arrow')} aria-hidden="true" />
        )}
      </div>
    ) : null;

    return (
      <div
        ref={(node) => {
          triggerRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
          }
        }}
        className={wrapperCls}
        style={style}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onBlur={handleFocusBlur}
      >
        {React.cloneElement(children, childProps)}
        {popupNode && renderOverlayPortal(popupNode, resolvePopupContainer())}
      </div>
    );
  },
);

Popover.displayName = 'Popover';
