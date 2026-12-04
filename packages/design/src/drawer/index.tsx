import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import {
  renderOverlayPortal,
  useFocusTrap,
  useOverlayEffects,
  type OverlayContainer,
} from '../_utils/overlay';
import './index.less';

/** 抽屉弹出方向 */
export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

/** 嵌套抽屉推开配置 */
export type DrawerPushConfig = boolean | { distance: number | string };

/* ===== 嵌套抽屉推开上下文 ===== */
interface DrawerPushContextValue {
  push: () => void;
  pull: () => void;
}

const DrawerPushContext = createContext<DrawerPushContextValue | null>(null);

export interface DrawerProps {
  /** 是否显示抽屉
   *  @default false
   */
  open?: boolean;
  /** 抽屉标题 */
  title?: React.ReactNode;
  /** 抽屉弹出方向
   *  @default 'right'
   */
  placement?: DrawerPlacement;
  /** 抽屉尺寸（左右方向表示宽度，上下方向表示高度）
   *  @default 378
   */
  size?: number | string;
  /** 抽屉层级 z-index */
  zIndex?: number;
  /** 是否展示遮罩层
   *  @default true
   */
  mask?: boolean;
  /** 嵌套抽屉时的推开距离配置，传入 false 关闭推开行为
   *  @default { distance: 180 }
   */
  push?: DrawerPushConfig;
  /** 头部右侧额外操作区 */
  extra?: React.ReactNode;
  /** 底部区域内容 */
  footer?: React.ReactNode;
  /** 是否显示关闭按钮
   *  @default true
   */
  closable?: boolean;
  /** 点击遮罩层是否允许关闭
   *  @default true
   */
  maskClosable?: boolean;
  /** 是否支持按 ESC 键关闭
   *  @default true
   */
  keyboard?: boolean;
  /** 关闭时是否销毁内部子元素
   *  @default false
   */
  destroyOnClose?: boolean;
  /** 关闭回调 */
  onClose?: (e?: React.MouseEvent | KeyboardEvent) => void;
  /** 指定挂载容器节点，传入 false 时在当前 DOM 树原地渲染 */
  getContainer?: OverlayContainer;
  /** 自定义抽屉面板类名 */
  className?: string;
  /** 自定义抽屉面板样式 */
  style?: React.CSSProperties;
  /** 抽屉主体内容 */
  children?: React.ReactNode;
}

function getPushTransform(
  placement: DrawerPlacement,
  distance: number | string,
  level: number,
): string | undefined {
  if (level <= 0) return undefined;
  const numericDistance =
    typeof distance === 'number'
      ? `${distance * level}px`
      : `calc(${distance} * ${level})`;
  switch (placement) {
    case 'right':
      return `translateX(-${numericDistance})`;
    case 'left':
      return `translateX(${numericDistance})`;
    case 'top':
      return `translateY(${numericDistance})`;
    case 'bottom':
      return `translateY(-${numericDistance})`;
  }
}

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(
  (
    {
      open = false,
      title,
      placement = 'right',
      size = 378,
      zIndex,
      mask = true,
      push = { distance: 180 },
      extra,
      footer,
      closable = true,
      maskClosable = true,
      keyboard = true,
      destroyOnClose = false,
      onClose,
      getContainer,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement | null>(null);
    const parentPushContext = useContext(DrawerPushContext);
    const [pushLevel, setPushLevel] = useState(0);

    const openedRef = useRef(open);
    if (open) {
      openedRef.current = true;
    }

    // 自身打开时向上层父抽屉发出推开信号，关闭或卸载时还原
    useEffect(() => {
      if (!open || !parentPushContext) return undefined;
      parentPushContext.push();
      return () => {
        parentPushContext.pull();
      };
    }, [open, parentPushContext]);

    const handleChildPush = useCallback(() => {
      setPushLevel((prev) => prev + 1);
      parentPushContext?.push();
    }, [parentPushContext]);

    const handleChildPull = useCallback(() => {
      setPushLevel((prev) => Math.max(0, prev - 1));
      parentPushContext?.pull();
    }, [parentPushContext]);

    const pushContextValue = useMemo<DrawerPushContextValue>(
      () => ({
        push: handleChildPush,
        pull: handleChildPull,
      }),
      [handleChildPush, handleChildPull],
    );

    useOverlayEffects(open, keyboard, mask && getContainer !== false, onClose);
    useFocusTrap(open, panelRef);

    if (!open && (!openedRef.current || destroyOnClose)) {
      return null;
    }

    const isHorizontal = placement === 'left' || placement === 'right';
    const panelSizeStyle: React.CSSProperties = isHorizontal
      ? { width: size }
      : { height: size };

    const pushEnabled = push !== false;
    const pushDistance =
      typeof push === 'object' && push !== null ? push.distance : 180;
    const pushTransform = pushEnabled
      ? getPushTransform(placement, pushDistance, pushLevel)
      : undefined;

    const hasTitle = title !== undefined && title !== null;
    const hasHeader = hasTitle || extra !== undefined || closable;

    const rootCls = classNames(
      prefixCls('drawer-root'),
      getContainer === false && prefixCls('drawer-root-inline'),
      !mask && prefixCls('drawer-root-no-mask'),
      !open && prefixCls('drawer-root-hidden'),
    );

    const panelCls = classNames(
      prefixCls('drawer'),
      prefixCls(`drawer-${placement}`),
      pushTransform && prefixCls('drawer-pushed'),
      className,
    );

    const content = (
      <div
        className={rootCls}
        style={zIndex !== undefined ? { zIndex } : undefined}
        aria-hidden={!open || undefined}
      >
        {mask && (
          <div
            className={prefixCls('drawer-mask')}
            aria-hidden="true"
            onClick={(e) => {
              if (maskClosable) {
                onClose?.(e);
              }
            }}
          />
        )}
        <div
          ref={(node) => {
            panelRef.current = node;
            if (typeof ref === 'function') {
              ref(node);
            } else if (ref) {
              (ref as React.MutableRefObject<HTMLDivElement | null>).current =
                node;
            }
          }}
          tabIndex={-1}
          className={panelCls}
          style={{
            ...panelSizeStyle,
            ...(pushTransform ? { transform: pushTransform } : undefined),
            ...style,
          }}
          role="dialog"
          aria-modal={mask ? 'true' : undefined}
          aria-labelledby={hasTitle ? titleId : undefined}
          aria-label={hasTitle ? undefined : locale.drawer.defaultTitle}
        >
          {hasHeader && (
            <div className={prefixCls('drawer-header')}>
              <div className={prefixCls('drawer-header-main')}>
                {hasTitle && (
                  <div id={titleId} className={prefixCls('drawer-title')}>
                    {title}
                  </div>
                )}
              </div>
              <div className={prefixCls('drawer-header-actions')}>
                {extra && (
                  <div className={prefixCls('drawer-extra')}>{extra}</div>
                )}
                {closable && (
                  <button
                    type="button"
                    className={prefixCls('drawer-close')}
                    aria-label={locale.drawer.closeAriaLabel}
                    onClick={(e) => onClose?.(e)}
                  >
                    <Close size={16} />
                  </button>
                )}
              </div>
            </div>
          )}
          <DrawerPushContext.Provider value={pushContextValue}>
            <div className={prefixCls('drawer-body')}>{children}</div>
          </DrawerPushContext.Provider>
          {footer !== undefined && footer !== null && (
            <div className={prefixCls('drawer-footer')}>{footer}</div>
          )}
        </div>
      </div>
    );

    return renderOverlayPortal(content, getContainer);
  },
);

Drawer.displayName = 'Drawer';
