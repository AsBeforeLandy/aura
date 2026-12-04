import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  CheckCircleFilled,
  Close,
  CloseCircleFilled,
  InfoCircleFilled,
  WarningTriangleFilled,
} from '@aura-react-comp/icons';
import { Button } from '../button';
import { useLocale } from '../locale';
import {
  renderOverlayPortal,
  useFocusTrap,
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
  /** 对话框完全关闭后的回调 */
  afterClose?: () => void;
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
  /** 弹窗层级 z-index */
  zIndex?: number;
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

/** 命令式弹窗变体类型 */
export type ModalConfirmType =
  'confirm' | 'info' | 'success' | 'warning' | 'error';

/** 命令式弹窗配置 */
export interface ModalFuncProps {
  /** 标题 */
  title?: React.ReactNode;
  /** 正文内容 */
  content?: React.ReactNode;
  /** 自定义图标 */
  icon?: React.ReactNode;
  /** 确认按钮文案 */
  okText?: React.ReactNode;
  /** 取消按钮文案 */
  cancelText?: React.ReactNode;
  /** 是否显示取消按钮（confirm 默认 true，其余类型默认 false） */
  okCancel?: boolean;
  /** 宽度
   *  @default 420
   */
  width?: number | string;
  /** 弹窗层级 z-index */
  zIndex?: number;
  /** 是否垂直居中 */
  centered?: boolean;
  /** 是否显示右上角关闭按钮
   *  @default false
   */
  closable?: boolean;
  /** 点击遮罩是否关闭
   *  @default false
   */
  maskClosable?: boolean;
  /** 是否允许 ESC 关闭
   *  @default true
   */
  keyboard?: boolean;
  /** 确认回调（支持返回 Promise 自动展示 loading 并在 resolve 后关闭） */
  onOk?: () => void | Promise<unknown>;
  /** 取消回调 */
  onCancel?: () => void;
  /** 完全关闭后的回调 */
  afterClose?: () => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 命令式弹窗返回的控制句柄 */
export interface ModalFuncReturn {
  /** 销毁当前弹窗 */
  destroy: () => void;
  /** 动态更新弹窗配置 */
  update: (
    configUpdate:
      | Partial<ModalFuncProps>
      | ((prevConfig: ModalFuncProps) => ModalFuncProps),
  ) => void;
}

/** 命令式弹窗 API 集合 */
export interface ModalStaticFunctions {
  confirm: (props: ModalFuncProps) => ModalFuncReturn;
  info: (props: ModalFuncProps) => ModalFuncReturn;
  success: (props: ModalFuncProps) => ModalFuncReturn;
  warning: (props: ModalFuncProps) => ModalFuncReturn;
  error: (props: ModalFuncProps) => ModalFuncReturn;
}

function isPromiseLike(value: unknown): value is Promise<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

const confirmTypeIcons: Record<ModalConfirmType, React.ReactNode> = {
  confirm: <WarningTriangleFilled size={22} />,
  info: <InfoCircleFilled size={22} />,
  success: <CheckCircleFilled size={22} />,
  warning: <WarningTriangleFilled size={22} />,
  error: <CloseCircleFilled size={22} />,
};

/* ===== Modal 主组件 ===== */
const ModalBase = forwardRef<HTMLDivElement, ModalProps>(
  (
    {
      open = false,
      title,
      children,
      footer,
      onOk,
      onCancel,
      afterClose,
      okText,
      cancelText,
      confirmLoading = false,
      width = 520,
      zIndex,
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
    const dialogRef = useRef<HTMLDivElement | null>(null);
    const openedRef = useRef(open);
    const prevOpenRef = useRef(open);
    const afterCloseRef = useRef(afterClose);
    afterCloseRef.current = afterClose;

    if (open) {
      openedRef.current = true;
    }

    // 监听 open 从 true 转为 false 触发 afterClose
    useEffect(() => {
      if (prevOpenRef.current && !open) {
        afterCloseRef.current?.();
      }
      prevOpenRef.current = open;
    }, [open]);

    useOverlayEffects(open, keyboard, getContainer !== false, onCancel);
    useFocusTrap(open, dialogRef);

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
      <div
        className={rootCls}
        style={zIndex !== undefined ? { zIndex } : undefined}
        aria-hidden={!open || undefined}
      >
        <div className={prefixCls('modal-mask')} aria-hidden="true" />
        <div className={wrapCls} onClick={handleWrapClick}>
          <div
            ref={(node) => {
              dialogRef.current = node;
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                (ref as React.MutableRefObject<HTMLDivElement | null>).current =
                  node;
              }
            }}
            tabIndex={-1}
            className={dialogCls}
            style={{ width, ...style }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={hasHeader ? titleId : undefined}
            aria-label={hasHeader ? undefined : locale.modal.defaultTitle}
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

ModalBase.displayName = 'Modal';

/* ===== 命令式确认弹窗内部渲染器 ===== */
interface ConfirmDialogProps {
  config: ModalFuncProps & { type: ModalConfirmType };
  open: boolean;
  onClose: () => void;
  onAfterClose: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  config,
  open,
  onClose,
  onAfterClose,
}) => {
  const locale = useLocale();
  const [confirmLoading, setConfirmLoading] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showCancel = config.okCancel ?? config.type === 'confirm';
  const resolvedOkText = config.okText ?? locale.modal.okText;
  const resolvedCancelText = config.cancelText ?? locale.modal.cancelText;

  const handleCancel = () => {
    if (confirmLoading) return;
    config.onCancel?.();
    onClose();
  };

  const handleOk = () => {
    if (confirmLoading) return;
    const result = config.onOk?.();
    if (isPromiseLike(result)) {
      setConfirmLoading(true);
      result
        .then(() => {
          if (!isMountedRef.current) return;
          setConfirmLoading(false);
          onClose();
        })
        .catch(() => {
          if (!isMountedRef.current) return;
          setConfirmLoading(false);
        });
    } else {
      onClose();
    }
  };

  const iconNode =
    config.icon !== undefined ? config.icon : confirmTypeIcons[config.type];

  return (
    <ModalBase
      open={open}
      width={config.width ?? 420}
      zIndex={config.zIndex}
      centered={config.centered}
      closable={config.closable ?? false}
      maskClosable={config.maskClosable ?? false}
      keyboard={config.keyboard ?? true}
      destroyOnClose
      className={classNames(
        prefixCls('modal-confirm'),
        prefixCls(`modal-confirm-${config.type}`),
        config.className,
      )}
      style={config.style}
      onCancel={handleCancel}
      afterClose={() => {
        config.afterClose?.();
        onAfterClose();
      }}
      footer={
        <>
          {showCancel && (
            <Button disabled={confirmLoading} onClick={handleCancel}>
              {resolvedCancelText}
            </Button>
          )}
          <Button variant="primary" loading={confirmLoading} onClick={handleOk}>
            {resolvedOkText}
          </Button>
        </>
      }
    >
      <div className={prefixCls('modal-confirm-body')}>
        {iconNode !== null && (
          <span
            className={classNames(
              prefixCls('modal-confirm-icon'),
              prefixCls(`modal-confirm-icon-${config.type}`),
            )}
            aria-hidden="true"
          >
            {iconNode}
          </span>
        )}
        <div className={prefixCls('modal-confirm-content-wrap')}>
          {config.title && (
            <div className={prefixCls('modal-confirm-title')}>
              {config.title}
            </div>
          )}
          {config.content && (
            <div className={prefixCls('modal-confirm-content')}>
              {config.content}
            </div>
          )}
        </div>
      </div>
    </ModalBase>
  );
};

/* ===== 静态命令式方法（独立挂载，支持 destroyAll） ===== */
const destroyFns: Array<() => void> = [];

function createStaticConfirm(
  type: ModalConfirmType,
  initialConfig: ModalFuncProps,
): ModalFuncReturn {
  if (typeof document === 'undefined') {
    return { destroy: () => {}, update: () => {} };
  }

  const container = document.createElement('div');
  document.body.appendChild(container);
  const root: Root = createRoot(container);

  let currentConfig: ModalFuncProps & { type: ModalConfirmType } = {
    ...initialConfig,
    type,
  };
  let isOpen = true;
  let isDestroyed = false;

  const cleanup = () => {
    if (isDestroyed) return;
    isDestroyed = true;
    const idx = destroyFns.indexOf(destroy);
    if (idx !== -1) destroyFns.splice(idx, 1);
    setTimeout(() => {
      root.unmount();
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
    }, 0);
  };

  const renderDialog = () => {
    if (isDestroyed) return;
    root.render(
      <ConfirmDialog
        config={currentConfig}
        open={isOpen}
        onClose={close}
        onAfterClose={cleanup}
      />,
    );
  };

  function close() {
    if (!isOpen) return;
    isOpen = false;
    renderDialog();
  }

  function destroy() {
    if (isOpen) {
      isOpen = false;
      renderDialog();
    } else {
      cleanup();
    }
  }

  function update(
    configUpdate:
      | Partial<ModalFuncProps>
      | ((prevConfig: ModalFuncProps) => ModalFuncProps),
  ) {
    const nextPartial =
      typeof configUpdate === 'function'
        ? configUpdate(currentConfig)
        : configUpdate;
    currentConfig = { ...currentConfig, ...nextPartial, type };
    renderDialog();
  }

  destroyFns.push(destroy);
  renderDialog();

  return { destroy, update };
}

/* ===== useModal Hook（消费 React 上下文） ===== */
interface HookModalInstance {
  id: number;
  type: ModalConfirmType;
  config: ModalFuncProps;
  open: boolean;
}

let hookModalIdCounter = 0;

export function useModal(): [ModalStaticFunctions, React.ReactElement] {
  const [instances, setInstances] = useState<HookModalInstance[]>([]);

  const removeInstance = useCallback((id: number) => {
    setInstances((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const closeInstance = useCallback((id: number) => {
    setInstances((prev) =>
      prev.map((item) => (item.id === id ? { ...item, open: false } : item)),
    );
  }, []);

  const openModal = useCallback(
    (type: ModalConfirmType, config: ModalFuncProps): ModalFuncReturn => {
      const id = ++hookModalIdCounter;
      setInstances((prev) => [...prev, { id, type, config, open: true }]);
      return {
        destroy: () => closeInstance(id),
        update: (configUpdate) => {
          setInstances((prev) =>
            prev.map((item) => {
              if (item.id !== id) return item;
              const nextConfig =
                typeof configUpdate === 'function'
                  ? configUpdate(item.config)
                  : { ...item.config, ...configUpdate };
              return { ...item, config: nextConfig };
            }),
          );
        },
      };
    },
    [closeInstance],
  );

  const api = useMemo<ModalStaticFunctions>(
    () => ({
      confirm: (props) => openModal('confirm', props),
      info: (props) => openModal('info', props),
      success: (props) => openModal('success', props),
      warning: (props) => openModal('warning', props),
      error: (props) => openModal('error', props),
    }),
    [openModal],
  );

  const contextHolder = (
    <>
      {instances.map((inst) => (
        <ConfirmDialog
          key={inst.id}
          config={{ ...inst.config, type: inst.type }}
          open={inst.open}
          onClose={() => closeInstance(inst.id)}
          onAfterClose={() => removeInstance(inst.id)}
        />
      ))}
    </>
  );

  return [api, contextHolder];
}

/* ===== 复合导出 ===== */
interface ModalComponent
  extends
    React.ForwardRefExoticComponent<
      ModalProps & React.RefAttributes<HTMLDivElement>
    >,
    ModalStaticFunctions {
  useModal: typeof useModal;
  destroyAll: () => void;
}

const Modal = ModalBase as unknown as ModalComponent;
Modal.confirm = (props) => createStaticConfirm('confirm', props);
Modal.info = (props) => createStaticConfirm('info', props);
Modal.success = (props) => createStaticConfirm('success', props);
Modal.warning = (props) => createStaticConfirm('warning', props);
Modal.error = (props) => createStaticConfirm('error', props);
Modal.useModal = useModal;
Modal.destroyAll = () => {
  const fns = [...destroyFns];
  fns.forEach((fn) => fn());
};

export { Modal };
