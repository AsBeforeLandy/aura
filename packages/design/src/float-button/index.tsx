import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ArrowUp, Close, Plus } from '@aura-react-comp/icons';
import { Badge, type BadgeProps } from '../badge';
import { Tooltip } from '../tooltip';
import { useLocale } from '../locale';
import {
  easeInOutCubic,
  getScrollTop,
  getTooltipPlacementByGroup,
  prefersReducedMotion,
  setScrollTop,
  type FloatButtonGroupPlacement,
  type FloatButtonShape,
  type FloatButtonType,
} from './utils';
import './index.less';

export type { FloatButtonShape, FloatButtonType, FloatButtonGroupPlacement };

/** 悬浮按钮徽标配置（透传至 Badge） */
export type FloatButtonBadgeProps = Pick<
  BadgeProps,
  'count' | 'dot' | 'overflowCount' | 'showZero' | 'color' | 'variant' | 'size'
>;

/** FloatButton 单个悬浮按钮属性 */
export interface FloatButtonProps {
  /** 按钮图标 */
  icon?: React.ReactNode;
  /** 文字描述（建议简洁，2~4 字） */
  description?: React.ReactNode;
  /** 气泡提示文案（复用 Tooltip 展示） */
  tooltip?: React.ReactNode;
  /**
   * 按钮视觉类型
   * @default 'default'
   */
  type?: FloatButtonType;
  /**
   * 按钮形状（处于 FloatButton.Group 中时默认继承按钮组形状）
   * @default 'circle'
   */
  shape?: FloatButtonShape;
  /** 传入后渲染为 `<a>` 链接悬浮按钮 */
  href?: string;
  /** 链接打开方式，仅设置 `href` 时生效 */
  target?: React.AnchorHTMLAttributes<HTMLAnchorElement>['target'];
  /** 右上角徽标配置（支持数字计数或红点） */
  badge?: FloatButtonBadgeProps;
  /** 点击回调 */
  onClick?: React.MouseEventHandler<HTMLElement>;
  /** 无障碍名称 */
  'aria-label'?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** FloatButton.Group 悬浮按钮组属性 */
export interface FloatButtonGroupProps {
  /** 展开/收起触发方式；不传时常驻展开所有子按钮 */
  trigger?: 'click' | 'hover';
  /** 展开状态（受控） */
  open?: boolean;
  /**
   * 默认展开状态（非受控）
   * @default false
   */
  defaultOpen?: boolean;
  /** 展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 按钮组内默认按钮形状
   * @default 'circle'
   */
  shape?: FloatButtonShape;
  /**
   * 主触发按钮类型
   * @default 'default'
   */
  type?: FloatButtonType;
  /** 折叠态主触发按钮图标 */
  icon?: React.ReactNode;
  /** 展开态主触发按钮关闭图标 */
  closeIcon?: React.ReactNode;
  /**
   * 菜单展开方向
   * @default 'top'
   */
  placement?: FloatButtonGroupPlacement;
  /** 主触发按钮的提示文案 */
  tooltip?: React.ReactNode;
  /** 子悬浮按钮列表 */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** FloatButton.BackTop 回到顶部按钮属性 */
export interface BackTopProps extends Omit<
  FloatButtonProps,
  'href' | 'target'
> {
  /**
   * 滚动高度达到此阈值（px）后显示回到顶部按钮
   * @default 400
   */
  visibilityHeight?: number;
  /**
   * 指定监听滚动的目标容器
   * @default () => window
   */
  target?: () => HTMLElement | Window;
  /**
   * 回到顶部平滑滚动耗时（ms）；尊重系统 `prefers-reduced-motion`
   * @default 450
   */
  duration?: number;
}

interface FloatButtonGroupContextValue {
  inGroup: boolean;
  shape: FloatButtonShape;
  placement: FloatButtonGroupPlacement;
}

const FloatButtonGroupContext = createContext<FloatButtonGroupContextValue>({
  inGroup: false,
  shape: 'circle',
  placement: 'top',
});

const FloatButtonBase = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  FloatButtonProps
>(
  (
    {
      icon,
      description,
      tooltip,
      type = 'default',
      shape,
      href,
      target,
      badge,
      onClick,
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const groupCtx = useContext(FloatButtonGroupContext);
    const resolvedShape =
      shape ?? (groupCtx.inGroup ? groupCtx.shape : 'circle');

    const resolvedAriaLabel =
      ariaLabel ??
      (typeof tooltip === 'string' && !description ? tooltip : undefined);

    const buttonCls = classNames(
      prefixCls('float-btn'),
      prefixCls(`float-btn-${type}`),
      prefixCls(`float-btn-${resolvedShape}`),
      groupCtx.inGroup && prefixCls('float-btn-in-group'),
      Boolean(description) && prefixCls('float-btn-has-desc'),
      className,
    );

    const contentNode = (
      <span className={prefixCls('float-btn-body')}>
        {icon && (
          <span className={prefixCls('float-btn-icon')} aria-hidden="true">
            {icon}
          </span>
        )}
        {description && (
          <span className={prefixCls('float-btn-description')}>
            {description}
          </span>
        )}
      </span>
    );

    let buttonElement: React.ReactElement =
      href !== undefined ? (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          target={target}
          rel={target === '_blank' ? 'noopener noreferrer' : undefined}
          className={buttonCls}
          style={style}
          aria-label={resolvedAriaLabel}
          onClick={onClick as React.MouseEventHandler<HTMLAnchorElement>}
        >
          {contentNode}
        </a>
      ) : (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          className={buttonCls}
          style={style}
          aria-label={resolvedAriaLabel}
          onClick={onClick as React.MouseEventHandler<HTMLButtonElement>}
        >
          {contentNode}
        </button>
      );

    if (badge) {
      buttonElement = (
        <Badge
          count={badge.count}
          dot={badge.dot}
          overflowCount={badge.overflowCount}
          showZero={badge.showZero}
          color={badge.color}
          variant={badge.variant}
          size={badge.size}
          className={classNames(
            prefixCls('float-btn-badge'),
            groupCtx.inGroup && prefixCls('float-btn-badge-in-group'),
          )}
        >
          {buttonElement}
        </Badge>
      );
    }

    if (tooltip !== undefined && tooltip !== null && tooltip !== '') {
      return (
        <Tooltip
          content={tooltip}
          placement={getTooltipPlacementByGroup(groupCtx.placement)}
        >
          {buttonElement}
        </Tooltip>
      );
    }

    return buttonElement;
  },
);

FloatButtonBase.displayName = 'FloatButton';

/** 悬浮按钮组：支持常驻组合与 click / hover 展开折叠菜单 */
export const FloatButtonGroup = forwardRef<
  HTMLDivElement,
  FloatButtonGroupProps
>(
  (
    {
      trigger,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      shape = 'circle',
      type = 'default',
      icon,
      closeIcon,
      placement = 'top',
      tooltip,
      children,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const isOpen = trigger
      ? isControlled
        ? controlledOpen
        : internalOpen
      : true;

    const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearHoverTimer = useCallback(() => {
      if (hoverTimerRef.current !== null) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    }, []);

    useEffect(() => clearHoverTimer, [clearHoverTimer]);

    const updateOpen = useCallback(
      (nextOpen: boolean) => {
        if (!isControlled) {
          setInternalOpen(nextOpen);
        }
        if (nextOpen !== isOpen) {
          onOpenChange?.(nextOpen);
        }
      },
      [isControlled, isOpen, onOpenChange],
    );

    const handleTriggerClick = useCallback(() => {
      if (trigger === 'click') {
        updateOpen(!isOpen);
      }
    }, [trigger, isOpen, updateOpen]);

    const handleHoverEnter = useCallback(() => {
      if (trigger !== 'hover') return;
      clearHoverTimer();
      updateOpen(true);
    }, [trigger, clearHoverTimer, updateOpen]);

    const handleHoverLeave = useCallback(() => {
      if (trigger !== 'hover') return;
      clearHoverTimer();
      hoverTimerRef.current = setTimeout(() => {
        hoverTimerRef.current = null;
        updateOpen(false);
      }, 120);
    }, [trigger, clearHoverTimer, updateOpen]);

    const groupContextValue = useMemo<FloatButtonGroupContextValue>(
      () => ({ inGroup: true, shape, placement }),
      [shape, placement],
    );

    const groupCls = classNames(
      prefixCls('float-btn-group'),
      prefixCls(`float-btn-group-${shape}`),
      prefixCls(`float-btn-group-${placement}`),
      trigger && prefixCls('float-btn-group-menu'),
      isOpen && prefixCls('float-btn-group-open'),
      className,
    );

    const triggerAriaLabel = isOpen
      ? locale.floatButton.groupCollapseAriaLabel
      : locale.floatButton.groupExpandAriaLabel;

    const triggerButton = trigger ? (
      <FloatButtonBase
        type={type}
        shape={shape}
        tooltip={tooltip}
        aria-label={triggerAriaLabel}
        icon={
          isOpen
            ? (closeIcon ?? <Close size={18} />)
            : (icon ?? <Plus size={18} />)
        }
        className={prefixCls('float-btn-group-trigger')}
        onClick={handleTriggerClick}
      />
    ) : null;

    return (
      <FloatButtonGroupContext.Provider value={groupContextValue}>
        <div
          ref={ref}
          className={groupCls}
          style={style}
          role="group"
          aria-label={triggerAriaLabel}
          onMouseEnter={trigger === 'hover' ? handleHoverEnter : undefined}
          onMouseLeave={trigger === 'hover' ? handleHoverLeave : undefined}
          onFocus={trigger === 'hover' ? handleHoverEnter : undefined}
          onBlur={trigger === 'hover' ? handleHoverLeave : undefined}
        >
          {isOpen && (
            <div className={prefixCls('float-btn-group-wrap')}>{children}</div>
          )}
          {trigger && (
            <div
              className={prefixCls('float-btn-group-trigger-wrap')}
              aria-expanded={isOpen}
            >
              {triggerButton}
            </div>
          )}
        </div>
      </FloatButtonGroupContext.Provider>
    );
  },
);

FloatButtonGroup.displayName = 'FloatButtonGroup';

/** 回到顶部悬浮按钮：rAF 合帧监听滚动 + 平滑回顶（尊重 prefers-reduced-motion） */
export const BackTop = forwardRef<HTMLButtonElement, BackTopProps>(
  (
    {
      visibilityHeight = 400,
      target,
      duration = 450,
      icon,
      description,
      tooltip,
      type = 'default',
      shape,
      badge,
      onClick,
      'aria-label': ariaLabel,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const [visible, setVisible] = useState(false);
    const scrollRafRef = useRef<number | null>(null);
    const animRafRef = useRef<number | null>(null);

    const resolveTarget = useCallback((): HTMLElement | Window | null => {
      if (typeof window === 'undefined') return null;
      return target ? target() : window;
    }, [target]);

    useEffect(() => {
      const container = resolveTarget();
      if (!container) return undefined;

      const syncVisibility = () => {
        const scrollTop = getScrollTop(container);
        setVisible(scrollTop >= visibilityHeight);
      };

      syncVisibility();

      const handleScroll = () => {
        if (scrollRafRef.current !== null) return;
        scrollRafRef.current = window.requestAnimationFrame(() => {
          scrollRafRef.current = null;
          syncVisibility();
        });
      };

      container.addEventListener('scroll', handleScroll, { passive: true });
      return () => {
        container.removeEventListener('scroll', handleScroll);
        if (scrollRafRef.current !== null) {
          window.cancelAnimationFrame(scrollRafRef.current);
          scrollRafRef.current = null;
        }
        if (animRafRef.current !== null) {
          window.cancelAnimationFrame(animRafRef.current);
          animRafRef.current = null;
        }
      };
    }, [resolveTarget, visibilityHeight]);

    const handleBackTopClick = useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        const container = resolveTarget();
        if (container) {
          if (animRafRef.current !== null) {
            window.cancelAnimationFrame(animRafRef.current);
            animRafRef.current = null;
          }

          const startTop = getScrollTop(container);
          if (startTop > 0) {
            if (duration <= 0 || prefersReducedMotion()) {
              setScrollTop(container, 0);
            } else {
              const startTime =
                typeof performance !== 'undefined'
                  ? performance.now()
                  : Date.now();
              const step = (now: number) => {
                const elapsed = now - startTime;
                const nextTop = easeInOutCubic(
                  elapsed,
                  startTop,
                  -startTop,
                  duration,
                );
                setScrollTop(container, nextTop);
                if (elapsed < duration && nextTop > 0) {
                  animRafRef.current = window.requestAnimationFrame(step);
                } else {
                  setScrollTop(container, 0);
                  animRafRef.current = null;
                }
              };
              animRafRef.current = window.requestAnimationFrame(step);
            }
          }
        }
        onClick?.(e);
      },
      [resolveTarget, duration, onClick],
    );

    if (!visible) return null;

    return (
      <FloatButtonBase
        ref={ref}
        icon={icon ?? <ArrowUp size={18} />}
        description={description}
        tooltip={tooltip}
        type={type}
        shape={shape}
        badge={badge}
        aria-label={ariaLabel ?? locale.floatButton.backTopAriaLabel}
        className={classNames(prefixCls('float-btn-back-top'), className)}
        style={style}
        onClick={handleBackTopClick}
      />
    );
  },
);

BackTop.displayName = 'BackTop';

export interface FloatButtonComponent extends React.ForwardRefExoticComponent<
  FloatButtonProps & React.RefAttributes<HTMLButtonElement | HTMLAnchorElement>
> {
  Group: typeof FloatButtonGroup;
  BackTop: typeof BackTop;
}

export const FloatButton = FloatButtonBase as FloatButtonComponent;
FloatButton.Group = FloatButtonGroup;
FloatButton.BackTop = BackTop;
