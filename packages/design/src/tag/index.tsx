import React, {
  forwardRef,
  useState,
  useCallback,
  useRef,
  useEffect,
  createContext,
  useContext,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { Close } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import { useComponentSize } from '../config-provider';
import './index.less';

/* ===== Tag Context（用于 Tag.Group） ===== */

interface TagGroupContextValue {
  /** 当前选中的值（仅在 CheckableTag 场景下使用） */
  value?: (string | number)[];
  /** 选中值变化回调 */
  onChange?: (value: (string | number)[]) => void;
}

const TagGroupContext = createContext<TagGroupContextValue | null>(null);

const PRESET_VARIANTS = new Set([
  'primary',
  'success',
  'warning',
  'error',
  'info',
]);

/* ===== Tag ===== */

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /** 标签变体样式
   *  @default 'default'
   */
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
  /** 标签尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 前置图标 */
  icon?: React.ReactNode;
  /** 是否有边框
   *  @default true
   */
  bordered?: boolean;
  /** 标签颜色（支持预设变体名或自定义 CSS 颜色值） */
  color?: string;
  /** 是否可关闭 */
  closable?: boolean;
  /** 关闭回调；调用 `e.preventDefault()` 可阻止组件自动销毁 */
  onClose?: (e: React.MouseEvent<HTMLElement>) => void;
}

const TagBase = forwardRef<HTMLSpanElement, TagProps>(
  (
    {
      variant = 'default',
      size,
      icon,
      bordered = true,
      color,
      closable = false,
      onClose,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const [visible, setVisible] = useState(true);
    const [closing, setClosing] = useState(false);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      return () => {
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      };
    }, []);

    const handleClose = useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        e.stopPropagation();
        onClose?.(e);
        if (e.defaultPrevented) {
          return;
        }
        setClosing(true);
        // 等待动画结束后真正移除
        closeTimerRef.current = setTimeout(() => {
          setVisible(false);
          closeTimerRef.current = null;
        }, 250);
      },
      [onClose],
    );

    if (!visible) return null;

    const isPresetColor = Boolean(color && PRESET_VARIANTS.has(color));
    const isCustomColor = Boolean(color && !isPresetColor);
    const resolvedVariant = isPresetColor ? color! : variant;

    const cls = classNames(
      prefixCls('tag'),
      resolvedVariant !== 'default' && prefixCls(`tag-${resolvedVariant}`),
      prefixCls(`tag-${resolvedSize}`),
      !bordered && prefixCls('tag-borderless'),
      isCustomColor && prefixCls('tag-has-color'),
      closing && prefixCls('tag-closing'),
      className,
    );

    const mergedStyle: React.CSSProperties | undefined = isCustomColor
      ? {
          backgroundColor: color,
          borderColor: bordered ? color : 'transparent',
          ...style,
        }
      : style;

    return (
      <span ref={ref} className={cls} style={mergedStyle} {...rest}>
        {icon && <span className={prefixCls('tag-icon')}>{icon}</span>}
        <span className={prefixCls('tag-content')}>{children}</span>
        {closable && (
          <span
            className={prefixCls('tag-close')}
            onClick={handleClose}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                // 键盘触发关闭，不复用键盘事件的 defaultPrevented 状态
                const syntheticMouseEvent = {
                  ...e,
                  defaultPrevented: false,
                  preventDefault: () => {
                    syntheticMouseEvent.defaultPrevented = true;
                  },
                  stopPropagation: () => e.stopPropagation(),
                } as unknown as React.MouseEvent<HTMLElement>;
                handleClose(syntheticMouseEvent);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={locale.common.closeText}
          >
            <Close size={12} />
          </span>
        )}
      </span>
    );
  },
);

TagBase.displayName = 'Tag';

/* ===== Tag.Checkable（可选中标签） ===== */

export interface TagCheckableProps extends Omit<
  HTMLAttributes<HTMLSpanElement>,
  'onChange'
> {
  /** 是否选中（受控） */
  checked?: boolean;
  /** 默认是否选中（非受控）
   *  @default false
   */
  defaultChecked?: boolean;
  /** 尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 是否禁用
   *  @default false
   */
  disabled?: boolean;
  /** 选中状态变化回调 */
  onChange?: (checked: boolean) => void;
  /** 标签值（在 Group 中使用） */
  value?: string | number;
}

export const TagCheckable = forwardRef<HTMLSpanElement, TagCheckableProps>(
  (
    {
      checked: controlledChecked,
      defaultChecked = false,
      size,
      disabled = false,
      onChange,
      value,
      className,
      style,
      children,
      onClick,
      ...rest
    },
    ref,
  ) => {
    const configSize = useComponentSize();
    const resolvedSize = size ?? configSize ?? 'md';
    const groupCtx = useContext(TagGroupContext);
    const [internalChecked, setInternalChecked] = useState(defaultChecked);

    const isChecked = groupCtx
      ? groupCtx.value !== undefined && value !== undefined
        ? groupCtx.value.includes(value)
        : internalChecked
      : (controlledChecked ?? internalChecked);

    const toggleChecked = useCallback(() => {
      if (disabled) return;
      if (groupCtx && groupCtx.onChange && value !== undefined) {
        const nextChecked = !isChecked;
        const nextValue = nextChecked
          ? [...(groupCtx.value ?? []), value]
          : (groupCtx.value ?? []).filter((v) => v !== value);
        groupCtx.onChange(nextValue);
      } else {
        const nextChecked = !isChecked;
        if (controlledChecked === undefined) {
          setInternalChecked(nextChecked);
        }
        onChange?.(nextChecked);
      }
    }, [disabled, groupCtx, isChecked, controlledChecked, onChange, value]);

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLSpanElement>) => {
        if (disabled) return;
        toggleChecked();
        onClick?.(e);
      },
      [disabled, toggleChecked, onClick],
    );

    const cls = classNames(
      prefixCls('tag'),
      prefixCls(`tag-${resolvedSize}`),
      prefixCls('tag-checkable'),
      isChecked && prefixCls('tag-checkable-checked'),
      disabled && prefixCls('tag-checkable-disabled'),
      className,
    );

    return (
      <span
        ref={ref}
        className={cls}
        style={style}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleChecked();
          }
        }}
        role="checkbox"
        tabIndex={disabled ? -1 : 0}
        aria-checked={isChecked}
        aria-disabled={disabled || undefined}
        {...rest}
      >
        <span className={prefixCls('tag-content')}>{children}</span>
      </span>
    );
  },
);

TagCheckable.displayName = 'TagCheckable';

/* ===== Tag.Group（标签组容器） ===== */

export interface TagGroupProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange'
> {
  /** 当前选中值（受控，配合 Tag.Checkable 使用） */
  value?: (string | number)[];
  /** 选中值变化回调 */
  onChange?: (value: (string | number)[]) => void;
}

export const TagGroup: React.FC<TagGroupProps> = ({
  value,
  onChange,
  className,
  style,
  children,
  ...rest
}) => {
  const ctx: TagGroupContextValue = { value, onChange };

  const cls = classNames(prefixCls('tag-group'), className);

  return (
    <TagGroupContext.Provider value={ctx}>
      <div className={cls} style={style} {...rest}>
        {children}
      </div>
    </TagGroupContext.Provider>
  );
};

TagGroup.displayName = 'TagGroup';

export interface TagComponent extends React.ForwardRefExoticComponent<
  TagProps & React.RefAttributes<HTMLSpanElement>
> {
  Checkable: typeof TagCheckable;
  Group: typeof TagGroup;
}

export const Tag = TagBase as TagComponent;
Tag.Checkable = TagCheckable;
Tag.Group = TagGroup;
