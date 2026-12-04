import React, { forwardRef, HTMLAttributes } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { EmptyDefault, Empty404 } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import './index.less';

export interface EmptyProps extends HTMLAttributes<HTMLDivElement> {
  /** 描述文字
   *  @default '暂无数据'
   */
  description?: React.ReactNode;
  /** 自定义图片，传 null 则不显示 */
  image?: React.ReactNode;
  /** 图片样式 */
  imageStyle?: React.CSSProperties;
}

/** 简洁空状态插画（适用于表格、列表、选择器等紧凑场景） */
const SimpleEmptyImage: React.FC = () => (
  <svg
    className={prefixCls('empty-image-simple')}
    width="64"
    height="41"
    viewBox="0 0 64 41"
    aria-hidden="true"
  >
    <g transform="translate(0 1)" fill="none" fillRule="evenodd">
      <ellipse
        className={prefixCls('empty-image-simple-ellipse')}
        cx="32"
        cy="33"
        rx="32"
        ry="7"
      />
      <g className={prefixCls('empty-image-simple-g')} fillRule="nonzero">
        <path d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46v-9.24z" />
        <path
          d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35h-40.1C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z"
          className={prefixCls('empty-image-simple-path')}
        />
      </g>
    </g>
  </svg>
);

/** 默认空状态图标 */
const DefaultEmptyImage: React.FC<{ style?: React.CSSProperties }> = ({
  style,
}) => (
  <EmptyDefault
    size={200}
    className={prefixCls('empty-image-default')}
    style={style}
  />
);

/* ===== 预置空状态 ===== */
export interface EmptyPresetProps {
  /** 预置类型 */
  type: 'noData' | 'noResult' | '404';
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 附加内容 */
  children?: React.ReactNode;
}

/** 预置空状态组件 */
const EmptyPreset: React.FC<EmptyPresetProps> = ({
  type,
  className,
  style,
  children,
}) => {
  const locale = useLocale();
  const presetMap: Record<
    EmptyPresetProps['type'],
    { description: string; image: React.ReactNode }
  > = {
    noData: {
      description: locale.empty.description,
      image: undefined,
    },
    noResult: {
      description: locale.empty.noResultDescription,
      image: undefined,
    },
    404: {
      description: locale.empty.notFoundDescription,
      image: <Empty404 size={200} />,
    },
  };
  const config = presetMap[type] ?? presetMap.noData;
  return (
    <EmptyBase
      description={config.description}
      image={config.image}
      className={className}
      style={style}
    >
      {children}
    </EmptyBase>
  );
};

EmptyPreset.displayName = 'EmptyPreset';

/* ===== Empty 主组件 ===== */
const EmptyBase = forwardRef<HTMLDivElement, EmptyProps>(
  (
    { description, image, imageStyle, className, style, children, ...rest },
    ref,
  ) => {
    const locale = useLocale();
    const resolvedDescription =
      description === undefined ? locale.empty.description : description;
    const cls = classNames(prefixCls('empty'), className);

    return (
      <div ref={ref} className={cls} style={style} {...rest}>
        {image !== null && (
          <div className={prefixCls('empty-image')} style={imageStyle}>
            {image !== undefined ? image : <DefaultEmptyImage />}
          </div>
        )}
        {resolvedDescription && (
          <div className={prefixCls('empty-description')}>
            {resolvedDescription}
          </div>
        )}
        {children && (
          <div className={prefixCls('empty-footer')}>{children}</div>
        )}
      </div>
    );
  },
);

EmptyBase.displayName = 'Empty';

// 子组件挂载
interface EmptyComponent extends React.ForwardRefExoticComponent<
  EmptyProps & React.RefAttributes<HTMLDivElement>
> {
  Preset: typeof EmptyPreset;
  PRESENTED_IMAGE_SIMPLE: React.ReactNode;
}

const Empty = EmptyBase as EmptyComponent;
Empty.Preset = EmptyPreset;
Empty.PRESENTED_IMAGE_SIMPLE = <SimpleEmptyImage />;

export { Empty };
export default Empty;
