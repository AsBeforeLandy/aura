import React, {
  forwardRef,
  useState,
  useCallback,
  useRef,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import './index.less';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** 头像尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | number;
  /** 头像形状
   *  @default 'circle'
   */
  shape?: 'circle' | 'square';
  /** 图片地址 */
  src?: string;
  /** 图片响应式 srcSet */
  srcSet?: string;
  /** 图片 alt 文本 */
  alt?: string;
  /** 图标节点（无图片或加载失败时优先于文字显示） */
  icon?: React.ReactNode;
  /** 图片加载失败回调；返回 false 时阻止回退到默认内容 */
  onError?: () => boolean | void;
  /** 头像变体
   *  @default 'default'
   */
  variant?: 'default' | 'primary';
}

/** 从备用文本中提取首字符 */
function getInitial(text?: string): string {
  const trimmed = text?.trim();
  if (trimmed && trimmed.length > 0) {
    return trimmed.charAt(0).toUpperCase();
  }
  return '?';
}

/** 尺寸映射 */
const sizeMap: Record<string, number> = {
  sm: 24,
  md: 32,
  lg: 40,
};

const AvatarBase = forwardRef<HTMLSpanElement, AvatarProps>(
  (
    {
      size,
      shape = 'circle',
      src,
      srcSet,
      alt,
      icon,
      onError,
      variant = 'default',
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const [imgFailed, setImgFailed] = useState(false);
    const prevSrcRef = useRef(src);

    // src 变化时重置失败状态
    if (prevSrcRef.current !== src) {
      setImgFailed(false);
      prevSrcRef.current = src;
    }

    const handleError = useCallback(() => {
      const result = onError?.();
      if (result !== false) {
        setImgFailed(true);
      }
    }, [onError]);

    const pixelSize =
      typeof resolvedSize === 'number'
        ? resolvedSize
        : (sizeMap[resolvedSize] ?? 32);

    const customStyle: React.CSSProperties = {
      width: pixelSize,
      height: pixelSize,
      fontSize: Math.max(Math.round(pixelSize * 0.4), 12),
      lineHeight: `${pixelSize}px`,
      ...style,
    };

    const showImage = Boolean(src) && !imgFailed;

    const cls = classNames(
      prefixCls('avatar'),
      prefixCls(`avatar-${shape}`),
      variant !== 'default' && prefixCls(`avatar-${variant}`),
      imgFailed && prefixCls('avatar-img-failed'),
      !showImage && Boolean(icon) && prefixCls('avatar-icon'),
      className,
    );

    const renderFallback = () => {
      if (icon !== undefined && icon !== null) {
        return <span className={prefixCls('avatar-icon-inner')}>{icon}</span>;
      }
      if (children !== undefined && children !== null) {
        return <span className={prefixCls('avatar-text')}>{children}</span>;
      }
      return (
        <span className={prefixCls('avatar-text')}>{getInitial(alt)}</span>
      );
    };

    return (
      <span
        ref={ref}
        className={cls}
        style={customStyle}
        role={showImage ? 'img' : undefined}
        aria-label={
          alt || (typeof children === 'string' ? children : undefined)
        }
        {...rest}
      >
        {showImage ? (
          <img
            className={prefixCls('avatar-img')}
            src={src}
            srcSet={srcSet}
            alt={alt || ''}
            onError={handleError}
          />
        ) : (
          renderFallback()
        )}
      </span>
    );
  },
);

AvatarBase.displayName = 'Avatar';

/* ===== Avatar.Group（头像组） ===== */

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** 最大显示数量，超出以 +N 显示 */
  maxCount?: number;
  /** 头像组尺寸 */
  size?: 'sm' | 'md' | 'lg' | number;
  /** 头像组形状 */
  shape?: 'circle' | 'square';
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  maxCount,
  size,
  shape,
  className,
  style,
  children,
  ...rest
}) => {
  const configSize = useComponentSize();
  const resolvedSize = size ?? configSize ?? 'md';
  const resolvedShape = shape ?? 'circle';
  const cls = classNames(prefixCls('avatar-group'), className);

  const childArray = React.Children.toArray(children);
  const displayChildren = maxCount ? childArray.slice(0, maxCount) : childArray;
  const remainingCount = maxCount
    ? Math.max(childArray.length - maxCount, 0)
    : 0;

  /** 尺寸映射（用于溢出指示器的字体大小） */
  const pixelSize =
    typeof resolvedSize === 'number'
      ? resolvedSize
      : (sizeMap[resolvedSize] ?? 32);

  return (
    <div className={cls} style={style} {...rest}>
      {displayChildren.map((child, index) => {
        if (React.isValidElement<AvatarProps>(child)) {
          return React.cloneElement(child, {
            size: child.props.size ?? size,
            shape: child.props.shape ?? shape,
            style: {
              ...child.props.style,
              zIndex: displayChildren.length - index,
            },
          });
        }
        return child;
      })}
      {remainingCount > 0 && (
        <span
          className={classNames(
            prefixCls('avatar'),
            prefixCls(`avatar-${resolvedShape}`),
            prefixCls('avatar-group-overflow'),
          )}
          style={{
            width: pixelSize,
            height: pixelSize,
            fontSize: Math.max(Math.round(pixelSize * 0.35), 12),
            lineHeight: `${pixelSize}px`,
          }}
        >
          +{remainingCount}
        </span>
      )}
    </div>
  );
};

AvatarGroup.displayName = 'AvatarGroup';

export interface AvatarComponent extends React.ForwardRefExoticComponent<
  AvatarProps & React.RefAttributes<HTMLSpanElement>
> {
  Group: typeof AvatarGroup;
}

export const Avatar = AvatarBase as AvatarComponent;
Avatar.Group = AvatarGroup;
