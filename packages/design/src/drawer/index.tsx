import React, { forwardRef, useId, useRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import {
  renderOverlayPortal,
  useOverlayEffects,
  type OverlayContainer,
} from '../_utils/overlay';
import './index.less';

/** 抽屉弹出方向 */
export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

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

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(
  (
    {
      open = false,
      title,
      placement = 'right',
      size = 378,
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
    const openedRef = useRef(open);
    if (open) {
      openedRef.current = true;
    }

    useOverlayEffects(open, keyboard, getContainer !== false, onClose);

    if (!open && (!openedRef.current || destroyOnClose)) {
      return null;
    }

    const isHorizontal = placement === 'left' || placement === 'right';
    const panelSizeStyle: React.CSSProperties = isHorizontal
      ? { width: size }
      : { height: size };

    const hasTitle = title !== undefined && title !== null;
    const hasHeader = hasTitle || extra !== undefined || closable;
    const fallbackAriaLabel = locale.locale === 'en-US' ? 'Drawer' : '抽屉';

    const rootCls = classNames(
      prefixCls('drawer-root'),
      getContainer === false && prefixCls('drawer-root-inline'),
      !open && prefixCls('drawer-root-hidden'),
    );

    const panelCls = classNames(
      prefixCls('drawer'),
      prefixCls(`drawer-${placement}`),
      className,
    );

    const content = (
      <div className={rootCls} aria-hidden={!open || undefined}>
        <div
          className={prefixCls('drawer-mask')}
          aria-hidden="true"
          onClick={(e) => {
            if (maskClosable) {
              onClose?.(e);
            }
          }}
        />
        <div
          ref={ref}
          className={panelCls}
          style={{ ...panelSizeStyle, ...style }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={hasTitle ? titleId : undefined}
          aria-label={hasTitle ? undefined : fallbackAriaLabel}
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
          <div className={prefixCls('drawer-body')}>{children}</div>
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
