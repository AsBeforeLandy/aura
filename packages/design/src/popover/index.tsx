import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useLocale } from '../locale';
import './index.less';

/** 气泡卡片弹出方位 */
export type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';

/** 气泡卡片触发方式 */
export type PopoverTrigger = 'click' | 'hover' | 'focus';

export interface PopoverProps {
  /** 卡片标题 */
  title?: React.ReactNode;
  /** 卡片内容 */
  content?: React.ReactNode;
  /** 触发方式
   *  @default 'click'
   */
  trigger?: PopoverTrigger;
  /** 弹出方位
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
  /** 是否禁用触发
   *  @default false
   */
  disabled?: boolean;
  /** 是否展示指向箭头
   *  @default true
   */
  arrow?: boolean;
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
      disabled = false,
      arrow = true,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const popoverId = useId();
    const titleId = useId();
    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const currentOpen = isControlled ? controlledOpen : internalOpen;

    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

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

    // 点击外部与 ESC 关闭
    useEffect(() => {
      if (!currentOpen) return;

      const handleClickOutside = (e: MouseEvent) => {
        if (
          wrapperRef.current &&
          !wrapperRef.current.contains(e.target as Node)
        ) {
          setOpen(false);
        }
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [currentOpen, setOpen]);

    const childOwnProps = children.props as Record<string, unknown>;
    const childProps: Record<string, unknown> = {
      'aria-expanded': currentOpen,
      'aria-controls': currentOpen ? popoverId : undefined,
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

    const handleWrapperMouseEnter = () => {
      if (trigger === 'hover') {
        setOpen(true);
      }
    };

    const handleWrapperMouseLeave = () => {
      if (trigger === 'hover') {
        setOpen(false);
      }
    };

    const handleWrapperBlur = (e: React.FocusEvent<HTMLDivElement>) => {
      if (
        trigger === 'focus' &&
        !wrapperRef.current?.contains(e.relatedTarget as Node | null)
      ) {
        setOpen(false);
      }
    };

    const hasTitle = title !== undefined && title !== null;
    const hasContent = content !== undefined && content !== null;
    const fallbackAriaLabel =
      locale.locale === 'en-US' ? 'Popover' : '气泡卡片';

    const wrapperCls = classNames(prefixCls('popover-wrapper'), className);
    const cardCls = classNames(
      prefixCls('popover'),
      prefixCls(`popover-${placement}`),
      prefixCls('popover-visible'),
    );

    return (
      <div
        ref={(node) => {
          wrapperRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            (ref as React.MutableRefObject<HTMLDivElement | null>).current =
              node;
          }
        }}
        className={wrapperCls}
        style={style}
        onMouseEnter={handleWrapperMouseEnter}
        onMouseLeave={handleWrapperMouseLeave}
        onBlur={handleWrapperBlur}
      >
        {React.cloneElement(children, childProps)}
        {currentOpen && (hasTitle || hasContent) && (
          <div
            id={popoverId}
            className={cardCls}
            role="dialog"
            aria-labelledby={hasTitle ? titleId : undefined}
            aria-label={hasTitle ? undefined : fallbackAriaLabel}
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
        )}
      </div>
    );
  },
);

Popover.displayName = 'Popover';
