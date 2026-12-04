import React, { forwardRef } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { PicturePlaceholder } from '@aura-react-comp/icons';
import { useComponentSize } from '../config-provider';
import { useLocale } from '../locale';
import './index.less';

/** 骨架屏头像占位配置 */
export interface SkeletonAvatarProps {
  /** 是否开启流光动效
   *  @default true
   */
  active?: boolean;
  /** 头像尺寸（缺省继承 ConfigProvider.size）
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | number;
  /** 头像形状
   *  @default 'circle'
   */
  shape?: 'circle' | 'square';
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 骨架屏按钮占位属性 */
export interface SkeletonButtonProps {
  /** 是否开启流光动效
   *  @default true
   */
  active?: boolean;
  /** 按钮尺寸（缺省继承 ConfigProvider.size）
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 按钮形状
   *  @default 'default'
   */
  shape?: 'default' | 'circle' | 'round' | 'square';
  /** 是否撑满父容器宽度
   *  @default false
   */
  block?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 骨架屏输入框占位属性 */
export interface SkeletonInputProps {
  /** 是否开启流光动效
   *  @default true
   */
  active?: boolean;
  /** 输入框尺寸（缺省继承 ConfigProvider.size）
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 是否撑满父容器宽度
   *  @default false
   */
  block?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 骨架屏图片占位属性 */
export interface SkeletonImageProps {
  /** 是否开启流光动效
   *  @default true
   */
  active?: boolean;
  /** 自定义宽度 */
  width?: number | string;
  /** 自定义高度 */
  height?: number | string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 骨架屏通用自定义节点占位属性 */
export interface SkeletonNodeProps {
  /** 是否开启流光动效
   *  @default true
   */
  active?: boolean;
  /** 是否撑满父容器宽度
   *  @default false
   */
  fullSize?: boolean;
  /** 自定义宽度 */
  width?: number | string;
  /** 自定义高度 */
  height?: number | string;
  /** 自定义占位内容 */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 骨架屏标题配置 */
export interface SkeletonTitleProps {
  /** 标题占位宽度 */
  width?: number | string;
}

/** 骨架屏段落配置 */
export interface SkeletonParagraphProps {
  /** 段落行数
   *  @default 3
   */
  rows?: number;
  /** 每行宽度；传入单个值作用于末行，传入数组按索引作用于各行 */
  width?: number | string | (number | string)[];
}

export interface SkeletonProps {
  /** 是否处于加载态；为 false 时直接渲染 children
   *  @default true
   */
  loading?: boolean;
  /** 是否开启流光骨架动效（遵循 prefers-reduced-motion）
   *  @default true
   */
  active?: boolean;
  /** 是否显示头像占位，或传入头像配置
   *  @default false
   */
  avatar?: boolean | SkeletonAvatarProps;
  /** 是否显示标题占位，或传入标题配置
   *  @default true
   */
  title?: boolean | SkeletonTitleProps;
  /** 是否显示段落占位，或传入段落配置
   *  @default true
   */
  paragraph?: boolean | SkeletonParagraphProps;
  /** 标题和段落是否显示圆角胶囊样式
   *  @default false
   */
  round?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 加载完成后展示的实际内容 */
  children?: React.ReactNode;
}

const AVATAR_SIZE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 28,
  md: 40,
  lg: 52,
};

const SkeletonAvatar = forwardRef<HTMLSpanElement, SkeletonAvatarProps>(
  ({ active = true, size, shape = 'circle', className, style }, ref) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const pixelSize =
      typeof resolvedSize === 'number' &&
      Number.isFinite(resolvedSize) &&
      resolvedSize > 0
        ? resolvedSize
        : AVATAR_SIZE_MAP[
            typeof resolvedSize === 'string' ? resolvedSize : 'md'
          ];

    const cls = classNames(
      prefixCls('skeleton-element'),
      prefixCls('skeleton-avatar'),
      prefixCls(`skeleton-avatar-${shape}`),
      active && prefixCls('skeleton-active'),
      className,
    );

    return (
      <span
        ref={ref}
        className={cls}
        style={{ width: pixelSize, height: pixelSize, ...style }}
        aria-hidden="true"
      />
    );
  },
);
SkeletonAvatar.displayName = 'Skeleton.Avatar';

const SkeletonButton = forwardRef<HTMLSpanElement, SkeletonButtonProps>(
  (
    { active = true, size, shape = 'default', block = false, className, style },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';

    const cls = classNames(
      prefixCls('skeleton-element'),
      prefixCls('skeleton-button'),
      prefixCls(`skeleton-button-${resolvedSize}`),
      shape !== 'default' && prefixCls(`skeleton-button-${shape}`),
      block && prefixCls('skeleton-block'),
      active && prefixCls('skeleton-active'),
      className,
    );

    return <span ref={ref} className={cls} style={style} aria-hidden="true" />;
  },
);
SkeletonButton.displayName = 'Skeleton.Button';

const SkeletonInput = forwardRef<HTMLSpanElement, SkeletonInputProps>(
  ({ active = true, size, block = false, className, style }, ref) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';

    const cls = classNames(
      prefixCls('skeleton-element'),
      prefixCls('skeleton-input'),
      prefixCls(`skeleton-input-${resolvedSize}`),
      block && prefixCls('skeleton-block'),
      active && prefixCls('skeleton-active'),
      className,
    );

    return <span ref={ref} className={cls} style={style} aria-hidden="true" />;
  },
);
SkeletonInput.displayName = 'Skeleton.Input';

const SkeletonImage = forwardRef<HTMLDivElement, SkeletonImageProps>(
  ({ active = true, width, height, className, style }, ref) => {
    const cls = classNames(
      prefixCls('skeleton-element'),
      prefixCls('skeleton-image'),
      active && prefixCls('skeleton-active'),
      className,
    );

    return (
      <div
        ref={ref}
        className={cls}
        style={{ width, height, ...style }}
        aria-hidden="true"
      >
        <PicturePlaceholder size={32} />
      </div>
    );
  },
);
SkeletonImage.displayName = 'Skeleton.Image';

const SkeletonNode = forwardRef<HTMLDivElement, SkeletonNodeProps>(
  (
    {
      active = true,
      fullSize = false,
      width,
      height,
      children,
      className,
      style,
    },
    ref,
  ) => {
    const cls = classNames(
      prefixCls('skeleton-element'),
      prefixCls('skeleton-node'),
      fullSize && prefixCls('skeleton-block'),
      active && prefixCls('skeleton-active'),
      className,
    );

    return (
      <div
        ref={ref}
        className={cls}
        style={{ width, height, ...style }}
        aria-hidden="true"
      >
        {children}
      </div>
    );
  },
);
SkeletonNode.displayName = 'Skeleton.Node';

/** 解析单行段落宽度 */
function resolveRowWidth(
  index: number,
  total: number,
  width?: SkeletonParagraphProps['width'],
): number | string | undefined {
  if (Array.isArray(width)) {
    return width[index];
  }
  if (index === total - 1) {
    return width ?? (total > 1 ? '61%' : undefined);
  }
  return undefined;
}

const SkeletonBase = forwardRef<HTMLDivElement, SkeletonProps>(
  (
    {
      loading = true,
      active = true,
      avatar = false,
      title = true,
      paragraph = true,
      round = false,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();

    if (!loading) {
      return <>{children}</>;
    }

    const avatarConfig =
      typeof avatar === 'object' && avatar !== null ? avatar : {};
    const titleConfig =
      typeof title === 'object' && title !== null ? title : {};
    const paragraphConfig =
      typeof paragraph === 'object' && paragraph !== null ? paragraph : {};

    const defaultRows = Boolean(avatar) && !title ? 2 : 3;
    const rawRows = paragraphConfig.rows ?? defaultRows;
    const rowCount =
      typeof rawRows === 'number' && Number.isFinite(rawRows)
        ? Math.max(0, Math.floor(rawRows))
        : defaultRows;

    const rootCls = classNames(
      prefixCls('skeleton'),
      active && prefixCls('skeleton-active'),
      round && prefixCls('skeleton-round'),
      className,
    );

    return (
      <div
        ref={ref}
        className={rootCls}
        style={style}
        role="status"
        aria-busy="true"
        aria-label={locale.common.loadingText}
      >
        {Boolean(avatar) && (
          <div className={prefixCls('skeleton-header')}>
            <SkeletonAvatar active={active} {...avatarConfig} />
          </div>
        )}
        {(Boolean(title) || Boolean(paragraph)) && (
          <div className={prefixCls('skeleton-content')}>
            {Boolean(title) && (
              <div
                className={prefixCls('skeleton-title')}
                style={{ width: titleConfig.width ?? '38%' }}
              />
            )}
            {Boolean(paragraph) && rowCount > 0 && (
              <ul className={prefixCls('skeleton-paragraph')}>
                {Array.from({ length: rowCount }).map((_, idx) => (
                  <li
                    key={idx}
                    style={{
                      width: resolveRowWidth(
                        idx,
                        rowCount,
                        paragraphConfig.width,
                      ),
                    }}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  },
);

SkeletonBase.displayName = 'Skeleton';

interface SkeletonComponent extends React.ForwardRefExoticComponent<
  SkeletonProps & React.RefAttributes<HTMLDivElement>
> {
  Button: typeof SkeletonButton;
  Avatar: typeof SkeletonAvatar;
  Input: typeof SkeletonInput;
  Image: typeof SkeletonImage;
  Node: typeof SkeletonNode;
}

const Skeleton = SkeletonBase as unknown as SkeletonComponent;
Skeleton.Button = SkeletonButton;
Skeleton.Avatar = SkeletonAvatar;
Skeleton.Input = SkeletonInput;
Skeleton.Image = SkeletonImage;
Skeleton.Node = SkeletonNode;

export { Skeleton };
