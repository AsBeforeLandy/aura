import React, { forwardRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  CheckCircleFilled,
  WarningTriangleFilled,
  CloseCircleFilled,
  InfoCircleFilled,
  Close,
} from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import './index.less';

export interface AlertProps {
  /** 提示类型
   *  @default 'default'
   */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  /** 标题 */
  title?: React.ReactNode;
  /** 是否用作页面顶部通栏（去圆角、居中展示，且默认开启 showIcon） */
  banner?: boolean;
  /** 是否可关闭 */
  closable?: boolean;
  /** 自定义关闭按钮图标 */
  closeIcon?: React.ReactNode;
  /** 是否显示图标（banner 模式下默认为 true，普通模式默认为 false） */
  showIcon?: boolean;
  /** 自定义图标（需配合 showIcon 使用），覆盖变体默认图标 */
  icon?: React.ReactNode;
  /** 右侧操作区（如「去查看」链接、按钮） */
  action?: React.ReactNode;
  /** 点击关闭按钮时的回调 */
  onClose?: () => void;
  /** 关闭完成后触发的回调 */
  afterClose?: () => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 描述内容 */
  children?: React.ReactNode;
}

/** 不同 variant 对应的图标 */
const variantIcons: Record<string, React.ReactNode> = {
  success: <CheckCircleFilled size={16} />,
  warning: <WarningTriangleFilled size={16} />,
  error: <CloseCircleFilled size={16} />,
  info: <InfoCircleFilled size={16} />,
  default: <InfoCircleFilled size={16} />,
};

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      variant = 'default',
      title,
      banner = false,
      closable = false,
      closeIcon,
      showIcon,
      icon,
      action,
      onClose,
      afterClose,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const [visible, setVisible] = useState(true);

    if (!visible) return null;

    const resolvedShowIcon = showIcon ?? banner;

    const handleClose = () => {
      setVisible(false);
      onClose?.();
      afterClose?.();
    };

    const cls = classNames(
      prefixCls('alert'),
      variant !== 'default' && prefixCls(`alert-${variant}`),
      banner && prefixCls('alert-banner'),
      resolvedShowIcon && prefixCls('alert-with-icon'),
      className,
    );

    return (
      <div ref={ref} className={cls} style={style} role="alert">
        {resolvedShowIcon && (
          <span className={prefixCls('alert-icon')}>
            {icon ?? variantIcons[variant]}
          </span>
        )}
        <span className={prefixCls('alert-content')}>
          {title && <span className={prefixCls('alert-title')}>{title}</span>}
          {children && (
            <span className={prefixCls('alert-description')}>{children}</span>
          )}
        </span>
        {action && <span className={prefixCls('alert-action')}>{action}</span>}
        {closable && (
          <button
            type="button"
            className={prefixCls('alert-close')}
            onClick={handleClose}
            aria-label={locale.common.closeText}
          >
            {closeIcon ?? <Close size={14} />}
          </button>
        )}
      </div>
    );
  },
);

Alert.displayName = 'Alert';
