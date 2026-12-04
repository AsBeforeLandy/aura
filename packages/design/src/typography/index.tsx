import React, {
  forwardRef,
  HTMLAttributes,
  AnchorHTMLAttributes,
  createElement,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useLocale } from '../locale';
import './index.less';

/** 复制配置 */
export interface TypographyCopyConfig {
  /** 自定义复制文本，缺省取子节点文本内容 */
  text?: string;
  /** 复制成功回调 */
  onCopy?: () => void;
}

/** 编辑配置 */
export interface TypographyEditConfig {
  /** 编辑完成回调 */
  onChange?: (val: string) => void;
}

/** 省略配置 */
export interface TypographyEllipsisConfig {
  /** 最多展示行数
   *  @default 1
   */
  rows?: number;
  /** 是否可展开与收起
   *  @default false
   */
  expandable?: boolean;
}

/** 从 ReactNode 提取纯文本用于复制或编辑初始值 */
function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
  return '';
}

/** 文本修饰语义属性 */
interface SemanticModifiers {
  strong?: boolean;
  underline?: boolean;
  delete?: boolean;
  code?: boolean;
  mark?: boolean;
  italic?: boolean;
  keyboard?: boolean;
}

/** 按语义顺序输出真实 HTML 语义标签 */
function wrapSemanticTags(
  content: React.ReactNode,
  mods: SemanticModifiers,
): React.ReactNode {
  let result = content;
  if (mods.code) result = <code>{result}</code>;
  if (mods.keyboard) result = <kbd>{result}</kbd>;
  if (mods.mark) result = <mark>{result}</mark>;
  if (mods.delete) result = <del>{result}</del>;
  if (mods.underline) result = <u>{result}</u>;
  if (mods.italic) result = <i>{result}</i>;
  if (mods.strong) result = <strong>{result}</strong>;
  return result;
}

/** 复用交互能力：复制、行内编辑、省略展开 */
function useTypographyFeatures({
  children,
  copyable,
  editable,
  ellipsis,
}: {
  children: React.ReactNode;
  copyable?: boolean | TypographyCopyConfig;
  editable?: boolean | TypographyEditConfig;
  ellipsis?: boolean | TypographyEllipsisConfig;
}) {
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [editedText, setEditedText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [expanded, setExpanded] = useState(false);

  // 外部 children 变更时清除本地编辑缓存
  const rawText = extractText(children);
  const prevRawRef = useRef(rawText);
  if (prevRawRef.current !== rawText) {
    prevRawRef.current = rawText;
    if (editedText !== null) {
      setEditedText(null);
    }
  }

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
    }
  }, [editing]);

  const copyConfig = useMemo<TypographyCopyConfig | null>(
    () => (copyable === true ? {} : copyable ? copyable : null),
    [copyable],
  );
  const editConfig = useMemo<TypographyEditConfig | null>(
    () => (editable === true ? {} : editable ? editable : null),
    [editable],
  );
  const ellipsisConfig: TypographyEllipsisConfig | null =
    ellipsis === true ? { rows: 1 } : ellipsis ? ellipsis : null;

  const displayChildren = editedText !== null ? editedText : children;

  const handleCopy = useCallback(() => {
    if (!copyConfig) return;
    const textToCopy =
      copyConfig.text ?? (editedText !== null ? editedText : rawText);
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        void Promise.resolve(navigator.clipboard.writeText(textToCopy)).catch(
          () => {
            /* 忽略剪贴板权限拒绝 */
          },
        );
      }
    } catch {
      /* 忽略环境异常 */
    }
    setCopied(true);
    copyConfig.onCopy?.();
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  }, [copyConfig, editedText, rawText]);

  const startEdit = useCallback(() => {
    if (!editConfig) return;
    setDraft(editedText !== null ? editedText : rawText);
    setEditing(true);
  }, [editConfig, editedText, rawText]);

  const commitEdit = useCallback(() => {
    setEditing(false);
    setEditedText(draft);
    editConfig?.onChange?.(draft);
  }, [draft, editConfig]);

  const cancelEdit = useCallback(() => {
    setEditing(false);
  }, []);

  const isEllipsisActive = Boolean(ellipsisConfig) && !expanded;
  const ellipsisRows = ellipsisConfig?.rows ?? 1;
  const ellipsisStyle: React.CSSProperties | undefined =
    isEllipsisActive && ellipsisRows > 1
      ? { WebkitLineClamp: ellipsisRows }
      : undefined;

  const actionNodes = (
    <>
      {editConfig && !editing && (
        <button
          type="button"
          className={prefixCls('typography-action')}
          onClick={startEdit}
          aria-label={locale.typography.edit}
        >
          {locale.typography.edit}
        </button>
      )}
      {copyConfig && (
        <button
          type="button"
          className={classNames(
            prefixCls('typography-action'),
            copied && prefixCls('typography-action-copied'),
          )}
          onClick={handleCopy}
          aria-label={
            copied ? locale.typography.copied : locale.typography.copy
          }
        >
          {copied ? locale.typography.copied : locale.typography.copy}
        </button>
      )}
      {ellipsisConfig?.expandable && (
        <button
          type="button"
          className={prefixCls('typography-expand')}
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? locale.typography.collapse : locale.typography.expand}
        </button>
      )}
    </>
  );

  const editInputNode = editing ? (
    <input
      ref={inputRef}
      type="text"
      className={prefixCls('typography-edit-input')}
      aria-label={locale.typography.edit}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commitEdit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitEdit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancelEdit();
        }
      }}
    />
  ) : null;

  return {
    editing,
    editInputNode,
    displayChildren,
    actionNodes,
    isEllipsisActive,
    ellipsisStyle,
  };
}

/* ===== Title ===== */

export interface TitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** 标题级别
   *  @default 1
   */
  level?: 1 | 2 | 3 | 4 | 5;
  /** 是否可复制 */
  copyable?: boolean | TypographyCopyConfig;
  /** 是否可编辑 */
  editable?: boolean | TypographyEditConfig;
  /** 是否省略 */
  ellipsis?: boolean | TypographyEllipsisConfig;
}

const levelTagMap: Record<number, string> = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
};

export const Title = forwardRef<HTMLHeadingElement, TitleProps>(
  (
    {
      level = 1,
      copyable,
      editable,
      ellipsis,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const {
      editing,
      editInputNode,
      displayChildren,
      actionNodes,
      isEllipsisActive,
      ellipsisStyle,
    } = useTypographyFeatures({ children, copyable, editable, ellipsis });

    const cls = classNames(
      prefixCls('typography-title'),
      prefixCls(`typography-title-${level}`),
      isEllipsisActive && prefixCls('typography-ellipsis'),
      className,
    );

    return createElement(
      levelTagMap[level] ?? 'h1',
      { ref, className: cls, style: { ...ellipsisStyle, ...style }, ...rest },
      editing ? editInputNode : displayChildren,
      !editing && actionNodes,
    );
  },
);

Title.displayName = 'Title';

/* ===== Text ===== */

export interface TextProps extends HTMLAttributes<HTMLSpanElement> {
  /** 文本语义变体
   *  @default 'default'
   */
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'danger';
  /** 是否加粗 */
  strong?: boolean;
  /** 是否斜体 */
  italic?: boolean;
  /** 是否下划线 */
  underline?: boolean;
  /** 是否删除线 */
  delete?: boolean;
  /** 是否代码样式 */
  code?: boolean;
  /** 是否键盘按键样式 */
  keyboard?: boolean;
  /** 是否高亮标记 */
  mark?: boolean;
  /** 是否禁用态 */
  disabled?: boolean;
  /** 是否可复制 */
  copyable?: boolean | TypographyCopyConfig;
  /** 是否可编辑 */
  editable?: boolean | TypographyEditConfig;
  /** 是否省略 */
  ellipsis?: boolean | TypographyEllipsisConfig;
}

export const Text = forwardRef<HTMLSpanElement, TextProps>(
  (
    {
      variant = 'default',
      strong,
      italic,
      underline,
      delete: del,
      code,
      keyboard,
      mark,
      disabled,
      copyable,
      editable,
      ellipsis,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const {
      editing,
      editInputNode,
      displayChildren,
      actionNodes,
      isEllipsisActive,
      ellipsisStyle,
    } = useTypographyFeatures({ children, copyable, editable, ellipsis });

    const cls = classNames(
      prefixCls('typography-text'),
      variant !== 'default' && prefixCls(`typography-text-${variant}`),
      strong && prefixCls('typography-text-strong'),
      italic && prefixCls('typography-text-italic'),
      underline && prefixCls('typography-text-underline'),
      code && prefixCls('typography-text-code'),
      keyboard && prefixCls('typography-text-keyboard'),
      mark && prefixCls('typography-text-mark'),
      disabled && prefixCls('typography-text-disabled'),
      isEllipsisActive && prefixCls('typography-ellipsis'),
      className,
    );

    const content = editing
      ? editInputNode
      : wrapSemanticTags(displayChildren, {
          strong,
          italic,
          underline,
          delete: del,
          code,
          keyboard,
          mark,
        });

    return (
      <span
        ref={ref}
        className={cls}
        style={{ ...ellipsisStyle, ...style }}
        aria-disabled={disabled || undefined}
        {...rest}
      >
        {content}
        {!editing && actionNodes}
      </span>
    );
  },
);

Text.displayName = 'Text';

/* ===== Paragraph ===== */

export interface ParagraphProps extends HTMLAttributes<HTMLParagraphElement> {
  /** 是否启用省略（支持布尔值或行数/展开配置） */
  ellipsis?: boolean | TypographyEllipsisConfig;
  /** 是否可复制 */
  copyable?: boolean | TypographyCopyConfig;
  /** 是否可编辑 */
  editable?: boolean | TypographyEditConfig;
}

export const Paragraph = forwardRef<HTMLParagraphElement, ParagraphProps>(
  (
    {
      ellipsis = false,
      copyable,
      editable,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const {
      editing,
      editInputNode,
      displayChildren,
      actionNodes,
      isEllipsisActive,
      ellipsisStyle,
    } = useTypographyFeatures({ children, copyable, editable, ellipsis });

    const cls = classNames(
      prefixCls('typography-paragraph'),
      isEllipsisActive && prefixCls('typography-paragraph-ellipsis'),
      className,
    );

    return (
      <p
        ref={ref}
        className={cls}
        style={{ ...ellipsisStyle, ...style }}
        {...rest}
      >
        {editing ? editInputNode : displayChildren}
        {!editing && actionNodes}
      </p>
    );
  },
);

Paragraph.displayName = 'Paragraph';

/* ===== Link ===== */

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** 是否禁用链接 */
  disabled?: boolean;
  /** 是否加粗 */
  strong?: boolean;
  /** 是否斜体 */
  italic?: boolean;
  /** 是否下划线 */
  underline?: boolean;
  /** 是否删除线 */
  delete?: boolean;
  /** 是否代码样式 */
  code?: boolean;
  /** 是否键盘样式 */
  keyboard?: boolean;
  /** 是否高亮标记 */
  mark?: boolean;
  /** 是否省略 */
  ellipsis?: boolean | TypographyEllipsisConfig;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  (
    {
      disabled = false,
      strong,
      italic,
      underline,
      delete: del,
      code,
      keyboard,
      mark,
      ellipsis,
      href,
      onClick,
      className,
      style,
      children,
      ...rest
    },
    ref,
  ) => {
    const ellipsisConfig: TypographyEllipsisConfig | null =
      ellipsis === true ? { rows: 1 } : ellipsis ? ellipsis : null;
    const ellipsisStyle: React.CSSProperties | undefined =
      ellipsisConfig && (ellipsisConfig.rows ?? 1) > 1
        ? { WebkitLineClamp: ellipsisConfig.rows }
        : undefined;

    const cls = classNames(
      prefixCls('typography-link'),
      disabled && prefixCls('typography-link-disabled'),
      ellipsisConfig && prefixCls('typography-ellipsis'),
      className,
    );

    const content = wrapSemanticTags(children, {
      strong,
      italic,
      underline,
      delete: del,
      code,
      keyboard,
      mark,
    });

    return (
      <a
        ref={ref}
        className={cls}
        style={{ ...ellipsisStyle, ...style }}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        {...rest}
      >
        {content}
      </a>
    );
  },
);

Link.displayName = 'Typography.Link';

/* ===== Typography 复合组件 ===== */

export type TypographyProps = HTMLAttributes<HTMLSpanElement>;

const TypographyBase = forwardRef<HTMLSpanElement, TypographyProps>(
  ({ className, children, ...rest }, ref) => {
    const cls = classNames(prefixCls('typography'), className);
    return (
      <span ref={ref} className={cls} {...rest}>
        {children}
      </span>
    );
  },
);

TypographyBase.displayName = 'Typography';

interface TypographyComponent extends React.ForwardRefExoticComponent<
  TypographyProps & React.RefAttributes<HTMLSpanElement>
> {
  Title: typeof Title;
  Text: typeof Text;
  Paragraph: typeof Paragraph;
  Link: typeof Link;
}

export const Typography = TypographyBase as unknown as TypographyComponent;
Typography.Title = Title;
Typography.Text = Text;
Typography.Paragraph = Paragraph;
Typography.Link = Link;
