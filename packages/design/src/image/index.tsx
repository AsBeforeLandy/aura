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
import { EyeOpen, PicturePlaceholder } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import { ImagePreviewModal } from './PreviewModal';
import './index.less';

/** 图片预览配置项 */
export interface ImagePreviewConfig {
  /** 受控控制预览浮层显隐 */
  visible?: boolean;
  /** 预览显隐变化回调 */
  onVisibleChange?: (visible: boolean) => void;
  /** 预览时展示的高清大图地址（缺省回落为 Image 的 src） */
  src?: string;
  /** 悬浮遮罩自定义内容 */
  mask?: React.ReactNode;
  /**
   * 每次缩放步长
   * @default 0.5
   */
  scaleStep?: number;
  /**
   * 最小缩放比例
   * @default 0.5
   */
  minScale?: number;
  /**
   * 最大缩放比例
   * @default 5
   */
  maxScale?: number;
  /** 指定预览浮层挂载的容器节点 */
  getContainer?: () => HTMLElement;
}

/** Image 图片组件属性 */
export interface ImageProps extends Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  'placeholder' | 'width' | 'height'
> {
  /** 图片地址 */
  src?: string;
  /** 图片替代文本 */
  alt?: string;
  /** 图片宽度（数字默认 px） */
  width?: number | string;
  /** 图片高度（数字默认 px） */
  height?: number | string;
  /** 加载失败时的兜底图片地址 */
  fallback?: string;
  /** 加载过程中的占位节点 */
  placeholder?: React.ReactNode;
  /**
   * 预览开关或配置对象
   * @default true
   */
  preview?: boolean | ImagePreviewConfig;
  /** 图片加载失败回调 */
  onError?: React.ReactEventHandler<HTMLImageElement>;
  /** 图片加载完成回调 */
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  /** 外层包裹容器类名 */
  rootClassName?: string;
  /** 外层包裹容器样式 */
  wrapperStyle?: React.CSSProperties;
  /** 图片元素类名 */
  className?: string;
  /** 图片元素样式 */
  style?: React.CSSProperties;
}

/** ImagePreviewGroup 多图预览组属性 */
export interface ImagePreviewGroupProps {
  /** 预览图片地址数组（传入后直接作为多图预览数据源） */
  items?: string[];
  /**
   * 组级预览开关或配置
   * @default true
   */
  preview?: boolean | Omit<ImagePreviewConfig, 'src' | 'mask'>;
  /** 当前展示的图片下标（受控） */
  current?: number;
  /**
   * 初始展示的图片下标（非受控）
   * @default 0
   */
  defaultCurrent?: number;
  /** 切换预览图片时的回调 */
  onChange?: (current: number, prevCurrent: number) => void;
  /** 子节点（内部 `<Image>` 会自动接入预览组） */
  children?: React.ReactNode;
}

interface RegisteredImageEntry {
  id: string;
  src: string;
  alt?: string;
}

interface PreviewGroupContextValue {
  isGroup: boolean;
  groupPreviewEnabled: boolean;
  registerImage: (id: string, src: string, alt?: string) => () => void;
  openById: (id: string) => void;
}

const PreviewGroupContext = createContext<PreviewGroupContextValue | null>(
  null,
);

/** 多图预览组合容器 */
export const ImagePreviewGroup: React.FC<ImagePreviewGroupProps> = ({
  items,
  preview = true,
  current: controlledCurrent,
  defaultCurrent = 0,
  onChange,
  children,
}) => {
  const [registered, setRegistered] = useState<RegisteredImageEntry[]>([]);
  const [internalVisible, setInternalVisible] = useState(false);
  const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);

  const previewConfig = typeof preview === 'object' ? preview : {};
  const onPreviewVisibleChange = previewConfig.onVisibleChange;
  const previewEnabled = preview !== false;
  const isVisibleControlled = previewConfig.visible !== undefined;
  const visible = isVisibleControlled
    ? Boolean(previewConfig.visible)
    : internalVisible;

  const isCurrentControlled = controlledCurrent !== undefined;

  const resolvedItems = useMemo(() => {
    if (Array.isArray(items)) {
      return items.map((src, idx) => ({
        src,
        alt: registered[idx]?.alt,
      }));
    }
    return registered.map((item) => ({ src: item.src, alt: item.alt }));
  }, [items, registered]);

  const total = resolvedItems.length;
  const rawCurrent = isCurrentControlled ? controlledCurrent : internalCurrent;
  const safeCurrent =
    total > 0 ? Math.max(0, Math.min(rawCurrent, total - 1)) : 0;

  const setVisible = useCallback(
    (next: boolean) => {
      if (!isVisibleControlled) {
        setInternalVisible(next);
      }
      onPreviewVisibleChange?.(next);
    },
    [isVisibleControlled, onPreviewVisibleChange],
  );

  const setCurrent = useCallback(
    (next: number) => {
      if (total <= 0) return;
      const clamped = Math.max(0, Math.min(next, total - 1));
      const prev = safeCurrent;
      if (!isCurrentControlled) {
        setInternalCurrent(clamped);
      }
      if (clamped !== prev) {
        onChange?.(clamped, prev);
      }
    },
    [total, safeCurrent, isCurrentControlled, onChange],
  );

  const registerImage = useCallback((id: string, src: string, alt?: string) => {
    setRegistered((prev) => {
      const exists = prev.findIndex((item) => item.id === id);
      if (exists !== -1) {
        const cur = prev[exists];
        if (cur.src === src && cur.alt === alt) {
          return prev;
        }
        const next = [...prev];
        next[exists] = { id, src, alt };
        return next;
      }
      return [...prev, { id, src, alt }];
    });
    return () => {
      setRegistered((prev) => prev.filter((item) => item.id !== id));
    };
  }, []);

  const stateRef = useRef({
    registered,
    safeCurrent,
    total,
    isCurrentControlled,
    onChange,
  });
  stateRef.current = {
    registered,
    safeCurrent,
    total,
    isCurrentControlled,
    onChange,
  };

  const openById = useCallback(
    (id: string) => {
      if (!previewEnabled) return;
      const {
        registered: curRegistered,
        safeCurrent: curSafeCurrent,
        total: curTotal,
        isCurrentControlled: controlled,
        onChange: onCurChange,
      } = stateRef.current;
      const idx = curRegistered.findIndex((item) => item.id === id);
      if (idx !== -1) {
        const clamped =
          curTotal > 0 ? Math.max(0, Math.min(idx, curTotal - 1)) : 0;
        if (!controlled) {
          setInternalCurrent(clamped);
        }
        if (clamped !== curSafeCurrent) {
          onCurChange?.(clamped, curSafeCurrent);
        }
      }
      setVisible(true);
    },
    [previewEnabled, setVisible],
  );

  const contextValue = useMemo<PreviewGroupContextValue>(
    () => ({
      isGroup: true,
      groupPreviewEnabled: previewEnabled,
      registerImage,
      openById,
    }),
    [previewEnabled, registerImage, openById],
  );

  const currentItem = resolvedItems[safeCurrent];

  return (
    <PreviewGroupContext.Provider value={contextValue}>
      {children}
      {previewEnabled && total > 0 && (
        <ImagePreviewModal
          visible={visible}
          src={currentItem?.src}
          alt={currentItem?.alt}
          scaleStep={previewConfig.scaleStep ?? 0.5}
          minScale={previewConfig.minScale ?? 0.5}
          maxScale={previewConfig.maxScale ?? 5}
          getContainer={previewConfig.getContainer}
          total={total}
          current={safeCurrent}
          onPrev={() => setCurrent(safeCurrent - 1)}
          onNext={() => setCurrent(safeCurrent + 1)}
          onClose={() => setVisible(false)}
        />
      )}
    </PreviewGroupContext.Provider>
  );
};

ImagePreviewGroup.displayName = 'ImagePreviewGroup';

const ImageBase = forwardRef<HTMLImageElement, ImageProps>(
  (
    {
      src,
      alt,
      width,
      height,
      fallback,
      placeholder,
      preview = true,
      onError,
      onLoad,
      rootClassName,
      wrapperStyle,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const groupCtx = useContext(PreviewGroupContext);
    const imageId = useId();

    const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
      src ? 'loading' : 'error',
    );
    const [useFallback, setUseFallback] = useState(false);
    const [internalPreviewVisible, setInternalPreviewVisible] = useState(false);

    // src 变更时重置加载与降级状态
    useEffect(() => {
      setUseFallback(false);
      setStatus(src ? 'loading' : 'error');
    }, [src]);

    const previewConfig = typeof preview === 'object' ? preview : {};
    const onPreviewVisibleChange = previewConfig.onVisibleChange;
    const previewConfigSrc = previewConfig.src;
    const previewDisabled =
      preview === false ||
      (groupCtx?.isGroup ? !groupCtx.groupPreviewEnabled : false);

    const displaySrc = useFallback && fallback ? fallback : src;
    const previewSrc = previewConfigSrc ?? displaySrc;
    const canPreview =
      !previewDisabled &&
      Boolean(previewSrc) &&
      (status !== 'error' || Boolean(previewConfigSrc));

    const isInGroup = Boolean(groupCtx?.isGroup);
    const registerInGroup = groupCtx?.registerImage;

    // 在 PreviewGroup 中注册自身，支持组内点击定位与顺序切换
    useEffect(() => {
      if (!isInGroup || !registerInGroup || preview === false) {
        return undefined;
      }
      const targetSrc = previewConfigSrc ?? displaySrc ?? '';
      return registerInGroup(imageId, targetSrc, alt);
    }, [
      isInGroup,
      registerInGroup,
      preview,
      imageId,
      previewConfigSrc,
      displaySrc,
      alt,
    ]);

    const isPreviewControlled = previewConfig.visible !== undefined;
    const previewVisible = isPreviewControlled
      ? Boolean(previewConfig.visible)
      : internalPreviewVisible;

    const setPreviewVisible = useCallback(
      (next: boolean) => {
        if (!isPreviewControlled) {
          setInternalPreviewVisible(next);
        }
        onPreviewVisibleChange?.(next);
      },
      [isPreviewControlled, onPreviewVisibleChange],
    );

    const handleLoad: React.ReactEventHandler<HTMLImageElement> = useCallback(
      (e) => {
        setStatus('loaded');
        onLoad?.(e);
      },
      [onLoad],
    );

    const handleError: React.ReactEventHandler<HTMLImageElement> = useCallback(
      (e) => {
        if (!useFallback && fallback) {
          setUseFallback(true);
          setStatus('loaded');
        } else {
          setStatus('error');
        }
        onError?.(e);
      },
      [useFallback, fallback, onError],
    );

    const handleOpenPreview = useCallback(() => {
      if (!canPreview) return;
      if (groupCtx?.isGroup) {
        groupCtx.openById(imageId);
      } else {
        setPreviewVisible(true);
      }
    }, [canPreview, groupCtx, imageId, setPreviewVisible]);

    const mergedWrapperStyle: React.CSSProperties = {
      width,
      height,
      ...wrapperStyle,
    };

    const rootCls = classNames(
      prefixCls('image'),
      canPreview && prefixCls('image-previewable'),
      status === 'error' && prefixCls('image-error'),
      rootClassName,
    );

    const maskContent =
      previewConfig.mask !== undefined ? (
        previewConfig.mask
      ) : (
        <span className={prefixCls('image-mask-info')}>
          <EyeOpen size={16} />
          <span>{locale.image.preview}</span>
        </span>
      );

    return (
      <>
        <div className={rootCls} style={mergedWrapperStyle}>
          {displaySrc && status !== 'error' ? (
            <img
              ref={ref}
              src={displaySrc}
              alt={alt}
              width={width}
              height={height}
              className={classNames(prefixCls('image-img'), className)}
              style={style}
              onLoad={handleLoad}
              onError={handleError}
              {...rest}
            />
          ) : (
            <div
              className={prefixCls('image-fallback')}
              role="img"
              aria-label={alt ?? locale.image.preview}
            >
              <PicturePlaceholder size={32} />
            </div>
          )}

          {status === 'loading' &&
            placeholder !== undefined &&
            placeholder !== null && (
              <div className={prefixCls('image-placeholder')}>
                {placeholder}
              </div>
            )}

          {canPreview && (
            <button
              type="button"
              className={prefixCls('image-mask')}
              aria-label={
                alt ? `${locale.image.preview} ${alt}` : locale.image.preview
              }
              onClick={handleOpenPreview}
            >
              {maskContent}
            </button>
          )}
        </div>

        {!groupCtx?.isGroup && !previewDisabled && (
          <ImagePreviewModal
            visible={previewVisible}
            src={previewSrc}
            alt={alt}
            scaleStep={previewConfig.scaleStep ?? 0.5}
            minScale={previewConfig.minScale ?? 0.5}
            maxScale={previewConfig.maxScale ?? 5}
            getContainer={previewConfig.getContainer}
            onClose={() => setPreviewVisible(false)}
          />
        )}
      </>
    );
  },
);

ImageBase.displayName = 'Image';

type ImageCompoundComponent = React.ForwardRefExoticComponent<
  ImageProps & React.RefAttributes<HTMLImageElement>
> & {
  PreviewGroup: typeof ImagePreviewGroup;
};

export const Image = ImageBase as ImageCompoundComponent;
Image.PreviewGroup = ImagePreviewGroup;

export default Image;
