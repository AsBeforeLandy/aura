import React, { useCallback, useEffect, useRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  ChevronLeft,
  ChevronRight,
  Close,
  Minus,
  Plus,
} from '@aura-react-comp/icons';
import {
  renderOverlayPortal,
  useFocusTrap,
  useOverlayEffects,
} from '../_utils/overlay';
import { useLocale } from '../locale';

/** 左旋 90° 矢量图标 */
const RotateLeftIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

/** 右旋 90° 矢量图标 */
const RotateRightIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

/** 水平翻转矢量图标 */
const FlipHorizontalIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v18" />
    <path d="M8 7l-5 5 5 5V7z" />
    <path d="M16 7l5 5-5 5V7z" />
  </svg>
);

/** 垂直翻转矢量图标 */
const FlipVerticalIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12h18" />
    <path d="M7 8l5-5 5 5H7z" />
    <path d="M7 16l5 5 5-5H7z" />
  </svg>
);

export interface ImagePreviewModalProps {
  visible: boolean;
  src?: string;
  alt?: string;
  scaleStep: number;
  minScale: number;
  maxScale: number;
  getContainer?: () => HTMLElement;
  onClose: () => void;
  /** 多图预览总数（> 1 时展示翻页箭头与计数器） */
  total?: number;
  /** 当前展示下标（从 0 开始） */
  current?: number;
  /** 切换至上一张 */
  onPrev?: () => void;
  /** 切换至下一张 */
  onNext?: () => void;
}

/** 通用图片预览浮层：支持缩放、旋转、翻转、滚轮缩放、焦点陷阱与多图键盘切换 */
export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  visible,
  src,
  alt,
  scaleStep,
  minScale,
  maxScale,
  getContainer,
  onClose,
  total = 1,
  current = 0,
  onPrev,
  onNext,
}) => {
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [flipX, setFlipX] = useState<1 | -1>(1);
  const [flipY, setFlipY] = useState<1 | -1>(1);

  const isGroup = total > 1;

  // 打开或切换图片时重置变换状态
  useEffect(() => {
    if (visible) {
      setScale(1);
      setRotate(0);
      setFlipX(1);
      setFlipY(1);
    }
  }, [visible, src, current]);

  // 接入公共浮层底座：ESC 栈关闭与 body 滚动锁定
  useOverlayEffects(visible, true, true, () => {
    onClose();
  });

  // 弹窗焦点陷阱与关闭还原
  useFocusTrap(visible, dialogRef);

  const handleZoomIn = useCallback(() => {
    setScale((prev) =>
      Math.min(maxScale, Number((prev + scaleStep).toFixed(4))),
    );
  }, [maxScale, scaleStep]);

  const handleZoomOut = useCallback(() => {
    setScale((prev) =>
      Math.max(minScale, Number((prev - scaleStep).toFixed(4))),
    );
  }, [minScale, scaleStep]);

  const handleRotateLeft = useCallback(() => {
    setRotate((prev) => prev - 90);
  }, []);

  const handleRotateRight = useCallback(() => {
    setRotate((prev) => prev + 90);
  }, []);

  const handleFlipHorizontal = useCallback(() => {
    setFlipX((prev) => (prev === 1 ? -1 : 1));
  }, []);

  const handleFlipVertical = useCallback(() => {
    setFlipY((prev) => (prev === 1 ? -1 : 1));
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (e.deltaY < 0) {
        handleZoomIn();
      } else if (e.deltaY > 0) {
        handleZoomOut();
      }
    },
    [handleZoomIn, handleZoomOut],
  );

  // 多图预览时支持左右方向键切换
  useEffect(() => {
    if (!visible || !isGroup || typeof document === 'undefined') {
      return undefined;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev?.();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, isGroup, onPrev, onNext]);

  if (!visible) {
    return null;
  }

  const transformStyle: React.CSSProperties = {
    transform: `scale3d(${scale * flipX}, ${scale * flipY}, 1) rotate(${rotate}deg)`,
  };

  const canPrev = isGroup && current > 0;
  const canNext = isGroup && current < total - 1;

  const modalNode = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={locale.image.preview}
      tabIndex={-1}
      className={prefixCls('image-preview-root')}
      onWheel={handleWheel}
    >
      <div
        className={prefixCls('image-preview-mask')}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={prefixCls('image-preview-body')}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        {src && (
          <img
            src={src}
            alt={alt ?? locale.image.preview}
            className={prefixCls('image-preview-img')}
            style={transformStyle}
            draggable={false}
          />
        )}
      </div>

      {isGroup && (
        <>
          <button
            type="button"
            className={classNames(
              prefixCls('image-preview-switch'),
              prefixCls('image-preview-switch-left'),
            )}
            aria-label={locale.image.prevAriaLabel}
            disabled={!canPrev}
            onClick={onPrev}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className={classNames(
              prefixCls('image-preview-switch'),
              prefixCls('image-preview-switch-right'),
            )}
            aria-label={locale.image.nextAriaLabel}
            disabled={!canNext}
            onClick={onNext}
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      <div className={prefixCls('image-preview-footer')}>
        {isGroup && (
          <div className={prefixCls('image-preview-counter')}>
            {`${current + 1} / ${total}`}
          </div>
        )}
        <div className={prefixCls('image-preview-toolbar')}>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.zoomOutAriaLabel}
            disabled={scale <= minScale}
            onClick={handleZoomOut}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.zoomInAriaLabel}
            disabled={scale >= maxScale}
            onClick={handleZoomIn}
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.rotateLeftAriaLabel}
            onClick={handleRotateLeft}
          >
            <RotateLeftIcon />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.rotateRightAriaLabel}
            onClick={handleRotateRight}
          >
            <RotateRightIcon />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.flipHorizontalAriaLabel}
            onClick={handleFlipHorizontal}
          >
            <FlipHorizontalIcon />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.flipVerticalAriaLabel}
            onClick={handleFlipVertical}
          >
            <FlipVerticalIcon />
          </button>
          <button
            type="button"
            className={prefixCls('image-preview-action')}
            aria-label={locale.image.closeAriaLabel}
            onClick={onClose}
          >
            <Close size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return <>{renderOverlayPortal(modalNode, getContainer)}</>;
};

ImagePreviewModal.displayName = 'ImagePreviewModal';
