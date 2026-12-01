import React, { forwardRef, useId, useRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close } from '@aura-react-comp/icons';
import { Button } from '../button';
import { useLocale } from '../locale';
import {
  renderOverlayPortal,
  useOverlayEffects,
  type OverlayContainer,
} from '../_utils/overlay';
import './index.less';

export interface ModalProps {
  /** 是否显示对话框
   *  @default false
   */
  open?: boolean;
  /** 对话框标题 */
  title?: React.ReactNode;
  /** 对话框主体内容 */
  children?: React.ReactNode;
  /** 底部内容；传入 null 时隐藏底部按钮栏，未传入时渲染默认取消/确认按钮 */
  footer?: React.ReactNode;
  /** 点击确认按钮的回调 */
  onOk?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** 点击遮罩层、右上角关闭按钮、取消按钮或按下 ESC 键时的回调 */
  onCancel?: (e?: React.MouseEvent | KeyboardEvent) => void;
  /** 确认按钮文案（缺省取当前语言包配置） */
  okText?: React.ReactNode;
  /** 取消按钮文案（缺省取当前语言包配置） */
  cancelText?: React.ReactNode;
  /** 确认按钮是否处于加载态
   *  @default false
   */
  confirmLoading?: boolean;
  /** 对话框宽度
   *  @default 520
   */
  width?: number | string;
  /** 是否垂直居中展示
   *  @default false
   */
  centered?: boolean;
  /** 是否显示右上角关闭按钮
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
  /** 指定挂载容器节点，传入 false 时在当前 DOM 树原地渲染 */
  getContainer?: OverlayContainer;
  /** 自定义对话框容器类名 */
  className?: string;
  /** 自定义对话框容器样式 */
  style?: React.CSSProperties;
}

export const Modal = forwardRef<HTMLDivElement, ModalProps>(
  (
    {
      open = false,
      title,
      children,
      footer,
      onOk,
      onCancel,
      okText,
      cancelText,
      confirmLoading = false,
      width = 520,
      centered = false,
      closable = true,
      maskClosable = true,
      keyboard = true,
      destroyOnClose = false,
      getContainer,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const titleId = useId();
    const openedRef = useRef(open);
    if (open) {
      openedRef.current = true;
    }

    useOverlayEffects(open, keyboard, getContainer !== false, onCancel);

    if (!open && (!openedRef.current || destroyOnClose)) {
      return null;
    }

    const handleWrapClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget && maskClosable) {
        onCancel?.(e);
      }
    };

    const resolvedOkText = okText ?? locale.modal.okText;
    const resolvedCancelText = cancelText ?? locale.modal.cancelText;
    const fallbackAriaLabel = locale.locale === 'en-US' ? 'Dialog' : '对话框';

    const footerNode =
      footer === null ? null : footer !== undefined ? (
        <div className={prefixCls('modal-footer')}>{footer}</div>
      ) : (
        <div className={prefixCls('modal-footer')}>
          <Button onClick={(e) => onCancel?.(e)}>{resolvedCancelText}</Button>
          <Button variant="primary" loading={confirmLoading} onClick={onOk}>
            {resolvedOkText}
          </Button>
        </div>
      );

    const hasHeader = title !== undefined && title !== null;

    const rootCls = classNames(
      prefixCls('modal-root'),
      getContainer === false && prefixCls('modal-root-inline'),
      !open && prefixCls('modal-root-hidden'),
    );

    const wrapCls = classNames(
      prefixCls('modal-wrap'),
      centered && prefixCls('modal-wrap-centered'),
    );

    const dialogCls = classNames(prefixCls('modal'), className);

    const content = (
      <div className={rootCls} aria-hidden={!open || undefined}>
        <div className={prefixCls('modal-mask')} aria-hidden="true" />
        <div className={wrapCls} onClick={handleWrapClick}>
          <div
            ref={ref}
            className={dialogCls}
            style={{ width, ...style }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={hasHeader ? titleId : undefined}
            aria-label={hasHeader ? undefined : fallbackAriaLabel}
          >
            {(hasHeader || closable) && (
              <div className={prefixCls('modal-header')}>
                {hasHeader && (
                  <div id={titleId} className={prefixCls('modal-title')}>
                    {title}
                  </div>
                )}
                {closable && (
                  <button
                    type="button"
                    className={prefixCls('modal-close')}
                    aria-label={locale.modal.closeAriaLabel}
                    onClick={(e) => onCancel?.(e)}
                  >
                    <Close size={16} />
                  </button>
                )}
              </div>
            )}
            <div className={prefixCls('modal-body')}>{children}</div>
            {footerNode}
          </div>
        </div>
      </div>
    );

    return renderOverlayPortal(content, getContainer);
  },
);

Modal.displayName = 'Modal';
