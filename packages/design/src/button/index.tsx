import React, {
  forwardRef,
  useContext,
  ButtonHTMLAttributes,
  AnchorHTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { FormDisabledContext } from '../form/disabledContext';
import { useComponentSize } from '../config-provider';
import './index.less';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 按钮变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'primary' | 'dashed' | 'text' | 'link';
  /** 按钮尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 危险按钮样式
   *  @default false
   */
  danger?: boolean;
  /** 幽灵透明背景模式（适用于有色背景上）
   *  @default false
   */
  ghost?: boolean;
  /** 按钮形状
   *  @default 'default'
   */
  shape?: 'default' | 'circle' | 'round';
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否加载中，显示旋转图标 */
  loading?: boolean;
  /** 按钮图标；loading 时自动替换为旋转图标 */
  icon?: React.ReactNode;
  /** 图标位置
   *  @default 'start'
   */
  iconPosition?: 'start' | 'end';
  /** 是否撑满容器宽度
   *  @default false
   */
  block?: boolean;
  /** 传入后渲染为 `<a>` 链接按钮（配合 target 使用） */
  href?: string;
  /** 链接按钮的打开方式，仅在设置 href 时生效 */
  target?: AnchorHTMLAttributes<HTMLAnchorElement>['target'];
}

type ButtonElement = HTMLButtonElement | HTMLAnchorElement;

export const Button = forwardRef<ButtonElement, ButtonProps>(
  (
    {
      variant = 'default',
      size,
      danger = false,
      ghost = false,
      shape = 'default',
      disabled: buttonDisabled,
      loading = false,
      icon,
      iconPosition = 'start',
      block = false,
      href,
      target,
      className,
      children,
      onClick,
      type,
      ...rest
    },
    ref,
  ) => {
    // Form 的 disabled 通过上下文级联：<Form disabled> 内的按钮自动禁用
    const formDisabled = useContext(FormDisabledContext);
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const disabled = buttonDisabled ?? formDisabled ?? false;
    const blocked = disabled || loading;

    // 图标区：loading 时旋转图标替换自定义图标
    const iconNode = loading ? (
      <span className={prefixCls('btn-loading-icon')} aria-hidden="true" />
    ) : (
      icon
    );

    const hasChildren =
      children !== undefined && children !== null && children !== false;
    const isIconOnly = Boolean(iconNode) && !hasChildren;

    const cls = classNames(
      prefixCls('btn'),
      variant !== 'default' && prefixCls(`btn-${variant}`),
      prefixCls(`btn-${resolvedSize}`),
      danger && prefixCls('btn-danger'),
      ghost && prefixCls('btn-ghost'),
      shape !== 'default' && prefixCls(`btn-${shape}`),
      isIconOnly && prefixCls('btn-icon-only'),
      loading && prefixCls('btn-loading'),
      blocked && href !== undefined && prefixCls('btn-disabled'),
      block && prefixCls('btn-block'),
      className,
    );

    const handleClick = (
      e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>,
    ) => {
      if (blocked) {
        e.preventDefault();
        return;
      }
      onClick?.(e as React.MouseEvent<HTMLButtonElement>);
    };

    const content =
      iconPosition === 'end' ? (
        <>
          {children}
          {iconNode}
        </>
      ) : (
        <>
          {iconNode}
          {children}
        </>
      );

    // 链接按钮：渲染 <a>，禁用时不输出 href 且阻止点击
    if (href !== undefined) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          className={cls}
          href={blocked ? undefined : href}
          target={target}
          onClick={handleClick}
          aria-disabled={blocked || undefined}
          aria-busy={loading || undefined}
          {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        className={cls}
        type={type ?? 'button'}
        disabled={blocked}
        aria-busy={loading || undefined}
        onClick={handleClick}
        {...rest}
      >
        {content}
      </button>
    );
  },
);

Button.displayName = 'Button';
