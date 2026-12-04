import React, {
  forwardRef,
  useState,
  useCallback,
  useRef,
  useEffect,
  useId,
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
import './index.less';

/** 文字提示挂载容器配置 */
export type TooltipPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

export interface TooltipProps {
  /** 提示内容 */
  content: React.ReactNode;
  /** 弹出方位（12 方位，自动防裁切翻转）
   *  @default 'top'
   */
  placement?: AnchoredPlacement;
  /** 触发方式
   *  @default 'hover'
   */
  trigger?: 'hover' | 'click' | 'focus';
  /** 显示延迟（毫秒）；`mouseEnterDelay` 的简写形式
   *  @default 0
   */
  delay?: number;
  /** 鼠标移入后延迟显示（毫秒）
   *  @default 0
   */
  mouseEnterDelay?: number;
  /** 鼠标移出后延迟隐藏（毫秒）
   *  @default 0
   */
  mouseLeaveDelay?: number;
  /** 受控显示状态；传入后组件显隐完全由该值驱动 */
  open?: boolean;
  /** 显示状态变化回调（受控 / 非受控均会触发） */
  onOpenChange?: (open: boolean) => void;
  /** 是否显示指向箭头
   *  @default true
   */
  arrow?: boolean;
  /** 是否禁用
   *  @default false
   */
  disabled?: boolean;
  /** 弹层挂载容器，传 false 时原地渲染 */
  getPopupContainer?: TooltipPopupContainer;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 目标元素（仅接受单个 ReactElement） */
  children: React.ReactElement;
}

/** 退场动画时长（与 index.less 的过渡时间保持一致） */
const LEAVE_DURATION = 200;

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  (
    {
      content,
      placement = 'top',
      trigger = 'hover',
      delay = 0,
      mouseEnterDelay,
      mouseLeaveDelay = 0,
      open: controlledOpen,
      onOpenChange,
      arrow = true,
      disabled = false,
      getPopupContainer,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const contextPopupContainer = usePopupContainer();
    const tooltipId = useId();
    const isControlled = controlledOpen !== undefined;
    const enterDelay = mouseEnterDelay ?? delay;

    const [internalOpen, setInternalOpen] = useState(false);
    const [mounted, setMounted] = useState(Boolean(controlledOpen));
    const [animating, setAnimating] = useState(Boolean(controlledOpen));

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    // 清理全部定时器（含退场卸载 timer，避免泄漏或竞态卸载）
    const clearTimers = useCallback(() => {
      if (enterTimerRef.current !== null) {
        clearTimeout(enterTimerRef.current);
        enterTimerRef.current = null;
      }
      if (leaveTimerRef.current !== null) {
        clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
      if (unmountTimerRef.current !== null) {
        clearTimeout(unmountTimerRef.current);
        unmountTimerRef.current = null;
      }
    }, []);

    const currentOpen = isControlled ? controlledOpen : internalOpen;

    // 受控模式：跟随 open prop 驱动动画与挂载
    useEffect(() => {
      if (!isControlled) return undefined;
      if (controlledOpen) {
        if (unmountTimerRef.current !== null) {
          clearTimeout(unmountTimerRef.current);
          unmountTimerRef.current = null;
        }
        setMounted(true);
        setAnimating(true);
        return undefined;
      }
      setAnimating(false);
      unmountTimerRef.current = setTimeout(() => {
        unmountTimerRef.current = null;
        setMounted(false);
      }, LEAVE_DURATION);
      return () => {
        if (unmountTimerRef.current !== null) {
          clearTimeout(unmountTimerRef.current);
          unmountTimerRef.current = null;
        }
      };
    }, [isControlled, controlledOpen]);

    // 显示（enterDelay 为 0 时同步执行）
    const show = useCallback(() => {
      if (disabled) return;
      clearTimers();
      const triggerShow = () => {
        if (!isControlled) {
          setMounted(true);
          setAnimating(true);
          setInternalOpen(true);
        }
        onOpenChangeRef.current?.(true);
      };
      if (enterDelay > 0) {
        enterTimerRef.current = setTimeout(() => {
          enterTimerRef.current = null;
          triggerShow();
        }, enterDelay);
      } else {
        triggerShow();
      }
    }, [disabled, clearTimers, isControlled, enterDelay]);

    // 隐藏（退场动画结束后卸载 DOM；leaveDelay 为 0 时同步执行）
    const hide = useCallback(() => {
      if (disabled) return;
      clearTimers();
      const triggerHide = () => {
        onOpenChangeRef.current?.(false);
        if (isControlled) return;
        setAnimating(false);
        setInternalOpen(false);
        unmountTimerRef.current = setTimeout(() => {
          unmountTimerRef.current = null;
          setMounted(false);
        }, LEAVE_DURATION);
      };
      if (mouseLeaveDelay > 0) {
        leaveTimerRef.current = setTimeout(() => {
          leaveTimerRef.current = null;
          triggerHide();
        }, mouseLeaveDelay);
      } else {
        triggerHide();
      }
    }, [disabled, clearTimers, isControlled, mouseLeaveDelay]);

    // 切换（click 触发）
    const toggle = useCallback(() => {
      if (disabled) return;
      if (currentOpen) {
        hide();
      } else {
        show();
      }
    }, [disabled, currentOpen, show, hide]);

    // ESC 栈关闭（任意模式下按 Escape 均可关闭提示）
    useOverlayEffects(currentOpen, true, false, () => {
      hide();
    });

    // click 模式下点击外部关闭
    useEffect(() => {
      if (trigger !== 'click' || !currentOpen) return undefined;
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          hide();
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [trigger, currentOpen, hide]);

    // 组件卸载时清理所有定时器
    useEffect(() => clearTimers, [clearTimers]);

    const hasContent =
      content !== null && content !== undefined && content !== '';
    const shouldRenderPopup = mounted && hasContent;

    const { style: anchoredStyle, actualPlacement } = useAnchoredOverlay({
      open: shouldRenderPopup,
      triggerRef,
      popupRef,
      placement,
      gap: arrow ? 8 : 6,
    });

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

    // 构建子元素的 props
    const childOwnProps = children.props as Record<string, unknown>;
    const existingDescribedBy = childOwnProps['aria-describedby'] as
      string | undefined;
    const childProps: Record<string, unknown> = {
      'aria-describedby': shouldRenderPopup
        ? existingDescribedBy
          ? `${existingDescribedBy} ${tooltipId}`
          : tooltipId
        : existingDescribedBy,
    };

    if (trigger === 'hover') {
      childProps.onMouseEnter = (e: React.MouseEvent) => {
        show();
        (
          childOwnProps.onMouseEnter as
            ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
      childProps.onMouseLeave = (e: React.MouseEvent) => {
        hide();
        (
          childOwnProps.onMouseLeave as
            ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    } else if (trigger === 'click') {
      childProps.onClick = (e: React.MouseEvent) => {
        toggle();
        (
          childOwnProps.onClick as ((ev: React.MouseEvent) => void) | undefined
        )?.(e);
      };
    } else if (trigger === 'focus') {
      childProps.onFocus = (e: React.FocusEvent) => {
        show();
        (
          childOwnProps.onFocus as ((ev: React.FocusEvent) => void) | undefined
        )?.(e);
      };
      childProps.onBlur = (e: React.FocusEvent) => {
        hide();
        (
          childOwnProps.onBlur as ((ev: React.FocusEvent) => void) | undefined
        )?.(e);
      };
    }

    const wrapperCls = classNames(prefixCls('tooltip-wrapper'), className);

    const tooltipCls = classNames(
      prefixCls('tooltip'),
      prefixCls(`tooltip-${actualPlacement}`),
      animating && prefixCls('tooltip-visible'),
    );

    const popupNode = shouldRenderPopup ? (
      <div
        ref={popupRef}
        id={tooltipId}
        className={tooltipCls}
        style={anchoredStyle}
        role="tooltip"
        data-placement={actualPlacement}
      >
        <div className={prefixCls('tooltip-content')}>{content}</div>
        {arrow && (
          <div className={prefixCls('tooltip-arrow')} aria-hidden="true" />
        )}
      </div>
    ) : null;

    return (
      <div
        ref={(node) => {
          triggerRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref)
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
        }}
        className={wrapperCls}
        style={style}
      >
        {React.cloneElement(children, childProps)}
        {popupNode && renderOverlayPortal(popupNode, resolvePopupContainer())}
      </div>
    );
  },
);

Tooltip.displayName = 'Tooltip';
