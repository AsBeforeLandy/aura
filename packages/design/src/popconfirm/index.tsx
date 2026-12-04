import React, {
  forwardRef,
  useState,
  useRef,
  useEffect,
  useCallback,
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

/** 气泡确认框挂载容器配置 */
export type PopconfirmPopupContainer =
  OverlayContainer | ((triggerNode?: HTMLElement) => HTMLElement);

export interface PopconfirmProps {
  /** 确认标题 */
  title: React.ReactNode;
  /** 确认描述 */
  description?: React.ReactNode;
  /** 确认回调（支持返回 Promise 自动展示 loading 并在 resolve 后关闭） */
  onConfirm?: () => void | Promise<unknown>;
  /** 取消回调 */
  onCancel?: () => void;
  /** 确认按钮文字
   *  @default '确定'
   */
  okText?: string;
  /** 取消按钮文字
   *  @default '取消'
   */
  cancelText?: string;
  /** 变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'warning' | 'error';
  /** 弹出方位（12 方位，自动防裁切翻转）
   *  @default 'top'
   */
  placement?: AnchoredPlacement;
  /** 受控展开状态 */
  open?: boolean;
  /** 非受控初始展开状态
   *  @default false
   */
  defaultOpen?: boolean;
  /** 展开状态变化回调 */
  onOpenChange?: (open: boolean) => void;
  /** 是否禁用
   *  @default false
   */
  disabled?: boolean;
  /** 浮层挂载容器，传 false 时原地渲染 */
  getPopupContainer?: PopconfirmPopupContainer;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 目标元素（仅接受单个 ReactElement） */
  children: React.ReactElement;
}

const LEAVE_DURATION = 200;

function isPromiseLike(value: unknown): value is Promise<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

export const PopconfirmBase = forwardRef<HTMLDivElement, PopconfirmProps>(
  (
    {
      title,
      description,
      onConfirm,
      onCancel,
      okText,
      cancelText,
      variant = 'default',
      placement = 'top',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      disabled = false,
      getPopupContainer,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const contextPopupContainer = usePopupContainer();
    const resolvedOkText = okText ?? locale.popconfirm.okText;
    const resolvedCancelText = cancelText ?? locale.popconfirm.cancelText;

    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const currentOpen = isControlled ? controlledOpen : internalOpen;

    const [mounted, setMounted] = useState(currentOpen);
    const [animating, setAnimating] = useState(currentOpen);
    const [confirmLoading, setConfirmLoading] = useState(false);

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const popupRef = useRef<HTMLDivElement | null>(null);
    const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isMountedRef = useRef(true);
    const onCancelRef = useRef(onCancel);
    onCancelRef.current = onCancel;
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    const clearUnmountTimer = useCallback(() => {
      if (unmountTimerRef.current !== null) {
        clearTimeout(unmountTimerRef.current);
        unmountTimerRef.current = null;
      }
    }, []);

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        clearUnmountTimer();
      };
    }, [clearUnmountTimer]);

    useEffect(() => {
      if (currentOpen) {
        clearUnmountTimer();
        setMounted(true);
        setAnimating(true);
      } else {
        setAnimating(false);
        clearUnmountTimer();
        unmountTimerRef.current = setTimeout(() => {
          unmountTimerRef.current = null;
          setMounted(false);
        }, LEAVE_DURATION);
      }
    }, [currentOpen, clearUnmountTimer]);

    const setOpenState = useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && disabled) return;
        if (!isControlled) {
          setInternalOpen(nextOpen);
        }
        onOpenChangeRef.current?.(nextOpen);
      },
      [disabled, isControlled],
    );

    const close = useCallback(() => {
      setOpenState(false);
    }, [setOpenState]);

    const show = useCallback(() => {
      if (disabled) return;
      clearUnmountTimer();
      setOpenState(true);
    }, [disabled, clearUnmountTimer, setOpenState]);

    // ESC 栈关闭（确认加载期间避免误关闭）
    useOverlayEffects(currentOpen && !confirmLoading, true, false, () => {
      onCancelRef.current?.();
      close();
    });

    // 点击外部关闭
    useEffect(() => {
      if (!currentOpen) return undefined;

      const handleClickOutside = (e: MouseEvent) => {
        if (confirmLoading) return;
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          onCancelRef.current?.();
          close();
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [currentOpen, confirmLoading, close]);

    const { style: anchoredStyle, actualPlacement } = useAnchoredOverlay({
      open: mounted,
      triggerRef,
      popupRef,
      placement,
      gap: 8,
    });

    // 确认操作（支持异步 Promise 自动 loading）
    const handleConfirm = () => {
      if (confirmLoading) return;
      const result = onConfirm?.();
      if (isPromiseLike(result)) {
        setConfirmLoading(true);
        result
          .then(() => {
            if (!isMountedRef.current) return;
            setConfirmLoading(false);
            close();
          })
          .catch(() => {
            if (!isMountedRef.current) return;
            setConfirmLoading(false);
          });
      } else {
        close();
      }
    };

    // 取消操作
    const handleCancel = () => {
      if (confirmLoading) return;
      onCancel?.();
      close();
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

    // 构建子元素的 props
    const childProps: Record<string, unknown> = {};
    const childOwnProps = children.props as Record<string, unknown>;

    childProps.onClick = (e: React.MouseEvent) => {
      if (!disabled) {
        show();
      }
      (childOwnProps.onClick as ((ev: React.MouseEvent) => void) | undefined)?.(
        e,
      );
    };

    const wrapperCls = classNames(prefixCls('popconfirm-wrapper'), className);

    const popCls = classNames(
      prefixCls('popconfirm'),
      prefixCls(`popconfirm-${actualPlacement}`),
      variant !== 'default' && prefixCls(`popconfirm-${variant}`),
      animating && prefixCls('popconfirm-visible'),
    );

    const popupNode = mounted ? (
      <div
        ref={popupRef}
        className={popCls}
        style={anchoredStyle}
        role="dialog"
        data-placement={actualPlacement}
        aria-label={typeof title === 'string' ? title : undefined}
      >
        <div className={prefixCls('popconfirm-content')}>
          <div className={prefixCls('popconfirm-title')}>{title}</div>
          {description && (
            <div className={prefixCls('popconfirm-description')}>
              {description}
            </div>
          )}
          <div className={prefixCls('popconfirm-buttons')}>
            <button
              type="button"
              disabled={confirmLoading}
              className={classNames(
                prefixCls('popconfirm-btn'),
                prefixCls('popconfirm-btn-cancel'),
              )}
              onClick={handleCancel}
            >
              {resolvedCancelText}
            </button>
            <button
              type="button"
              disabled={confirmLoading}
              aria-busy={confirmLoading || undefined}
              className={classNames(
                prefixCls('popconfirm-btn'),
                prefixCls(
                  `popconfirm-btn-${variant === 'default' ? 'primary' : variant}`,
                ),
                confirmLoading && prefixCls('popconfirm-btn-loading'),
              )}
              onClick={handleConfirm}
            >
              {confirmLoading && (
                <span
                  className={prefixCls('popconfirm-btn-spinner')}
                  aria-hidden="true"
                />
              )}
              {resolvedOkText}
            </button>
          </div>
        </div>
        <div className={prefixCls('popconfirm-arrow')} aria-hidden="true" />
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

PopconfirmBase.displayName = 'Popconfirm';

export const Popconfirm = PopconfirmBase;
