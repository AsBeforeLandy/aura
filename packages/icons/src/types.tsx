import React from 'react';

export interface IconProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'color'
> {
  /** 图标大小，默认 24 */
  size?: number;
  /** 图标颜色，默认 currentColor 继承父级 */
  color?: string;
  /** 语义标题：传入时自动暴露为无障碍图标（role="img"）并在 SVG 内渲染 <title> */
  title?: string;
  /** 附加 CSS 类名 */
  className?: string;
  /** 行内样式 */
  style?: React.CSSProperties;
}

/** 双色图标额外 Props */
export interface TwoToneIconProps extends IconProps {
  /** 辅助颜色（背景/底色），默认取 color 并降低透明度 */
  twoToneColor?: string;
}

const WRAPPER_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

/** 内部 SVG 基础属性 */
export interface IconSvgProps {
  viewBox: string;
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: string | number;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
}

export interface IconBaseProps extends Omit<IconProps, 'size' | 'color'> {
  svgProps: IconSvgProps;
  children: React.ReactNode;
}

/** 图标通用外壳：统一支持 forwardRef、无障碍语义、focusable="false" 与原生 span 属性透传 */
export const IconBase = React.forwardRef<HTMLSpanElement, IconBaseProps>(
  (
    {
      title,
      className,
      style,
      svgProps,
      children,
      role,
      'aria-label': ariaLabel,
      'aria-hidden': ariaHidden,
      ...rest
    },
    ref,
  ) => {
    const hasAccessibleLabel = Boolean(title || ariaLabel);
    const computedRole = hasAccessibleLabel ? (role ?? 'img') : role;
    const computedAriaHidden = hasAccessibleLabel
      ? ariaHidden
      : (ariaHidden ?? true);

    return (
      <span
        ref={ref}
        className={className}
        style={style ? { ...WRAPPER_STYLE, ...style } : WRAPPER_STYLE}
        role={computedRole}
        aria-label={ariaLabel}
        aria-hidden={computedAriaHidden}
        {...rest}
      >
        <svg focusable="false" {...svgProps}>
          {title ? <title>{title}</title> : null}
          {children}
        </svg>
      </span>
    );
  },
);
IconBase.displayName = 'IconBase';

export interface CreateIconOptions {
  /** 默认尺寸（宽），默认 24 */
  defaultSize?: number;
  /** 高宽比，默认 1 */
  heightRatio?: number;
  /** SVG viewBox，默认 '0 0 24 24' */
  viewBox?: string;
  /** 渲染模式：描边、填充或自定义原始 SVG */
  mode?: 'stroke' | 'fill' | 'raw';
  /** 描边宽度（mode='stroke' 时生效），默认 '2' */
  strokeWidth?: string | number;
  /** SVG 内部元素或按 color 动态渲染的函数 */
  content: React.ReactNode | ((color: string) => React.ReactNode);
}

/** 创建标准图标组件（支持 forwardRef、无障碍语义与原生 span 属性透传） */
export function createIcon(
  displayName: string,
  options: CreateIconOptions,
): React.ForwardRefExoticComponent<
  IconProps & React.RefAttributes<HTMLSpanElement>
> {
  const {
    defaultSize = 24,
    heightRatio = 1,
    viewBox = '0 0 24 24',
    mode = 'stroke',
    strokeWidth = '2',
    content,
  } = options;

  const IconComponent = React.forwardRef<HTMLSpanElement, IconProps>(
    ({ size = defaultSize, color = 'currentColor', ...rest }, ref) => {
      const height = size * heightRatio;
      const svgProps: IconSvgProps =
        mode === 'stroke'
          ? {
              viewBox,
              width: size,
              height,
              fill: 'none',
              stroke: color,
              strokeWidth,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }
          : mode === 'fill'
            ? {
                viewBox,
                width: size,
                height,
                fill: color,
              }
            : {
                viewBox,
                width: size,
                height,
              };

      return (
        <IconBase ref={ref} svgProps={svgProps} {...rest}>
          {typeof content === 'function' ? content(color) : content}
        </IconBase>
      );
    },
  );
  IconComponent.displayName = displayName;
  return IconComponent;
}
