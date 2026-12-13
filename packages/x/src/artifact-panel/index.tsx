import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { CodeHighlighter } from '../code-highlighter';
import { MarkdownContent } from '../markdown-content';
import './index.less';

export type ArtifactType = 'code' | 'html' | 'markdown' | 'custom';

export type ArtifactView = 'preview' | 'code';

export interface ArtifactPanelProps {
  /** 面板标题 */
  title: ReactNode;
  /** 副标题 */
  subtitle?: ReactNode;
  /**
   * 内容类型
   * @default 'code'
   */
  type?: ArtifactType;
  /** 代码视图高亮语言；默认按 `type` 推导 */
  language?: string;
  /** 源码或文本内容 */
  content?: string;
  /** 自定义预览渲染函数 */
  renderPreview?: () => ReactNode;
  /** 受控视图态 */
  view?: ArtifactView;
  /** 非受控默认视图 */
  defaultView?: ArtifactView;
  /** 视图切换回调 */
  onViewChange?: (view: ArtifactView) => void;
  /**
   * 是否显示复制按钮
   * @default true
   */
  copyable?: boolean;
  /**
   * 是否显示下载按钮
   * @default false
   */
  downloadable?: boolean;
  /** 下载文件名 */
  filename?: string;
  /** 受控全屏态 */
  fullscreen?: boolean;
  /**
   * 非受控默认全屏态
   * @default false
   */
  defaultFullscreen?: boolean;
  /** 全屏状态变化回调 */
  onFullscreenChange?: (next: boolean) => void;
  /** 关闭面板回调 */
  onClose?: () => void;
  /** 头部操作区扩展内容 */
  extra?: ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-artifact-panel');
const c = (s: string) => `${B}${s}`;

const LANG: Record<ArtifactType, string> = {
  code: 'tsx',
  html: 'html',
  markdown: 'markdown',
  custom: 'text',
};

const OBJECT_URL_REVOKE_DELAY = 1000;

/** 复制文本：优先 Clipboard API，不可用时回退临时 textarea + execCommand */
async function copyArtifactText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  if (
    typeof document === 'undefined' ||
    typeof document.execCommand !== 'function'
  ) {
    throw new Error('clipboard unavailable');
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    const ok = document.execCommand('copy');
    if (!ok) throw new Error('execCommand copy returned false');
  } finally {
    document.body.removeChild(area);
  }
}

export const ArtifactPanel: FC<ArtifactPanelProps> = ({
  title,
  subtitle,
  type = 'code',
  language,
  content = '',
  renderPreview,
  view,
  defaultView,
  onViewChange,
  copyable = true,
  downloadable = false,
  filename,
  fullscreen,
  defaultFullscreen = false,
  onFullscreenChange,
  onClose,
  extra,
  className,
  style,
}) => {
  const lang = language ?? LANG[type];
  const canPreview = type !== 'code' || Boolean(renderPreview);
  const [innerView, setInnerView] = useState<ArtifactView>(
    () => defaultView ?? (canPreview ? 'preview' : 'code'),
  );
  const activeView = canPreview ? (view ?? innerView) : 'code';

  const [innerFs, setInnerFs] = useState(defaultFullscreen);
  const isFs = fullscreen ?? innerFs;
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const setFs = useCallback(
    (next: boolean) => {
      if (fullscreen === undefined) setInnerFs(next);
      onFullscreenChange?.(next);
    },
    [fullscreen, onFullscreenChange],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isFs) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFs(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFs, setFs]);

  const setView = (next: ArtifactView) => {
    if (next === activeView) return;
    if (view === undefined) setInnerView(next);
    onViewChange?.(next);
  };

  const hasContent = content.length > 0;

  const onCopy = () => {
    if (!hasContent) return;
    void copyArtifactText(content).then(
      () => {
        if (!mountedRef.current) return;
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          if (mountedRef.current) setCopied(false);
        }, 1500);
      },
      () => {},
    );
  };

  const onDownload = () => {
    if (!hasContent || typeof URL?.createObjectURL !== 'function') return;
    const subMime = type === 'html' || type === 'markdown' ? type : 'plain';
    const ext =
      type === 'code'
        ? lang.replace(/\W+/g, '') || 'txt'
        : ({ html: 'html', markdown: 'md', custom: 'txt' } as const)[type];
    const url = URL.createObjectURL(
      new Blob([content], { type: `text/${subMime};charset=utf-8` }),
    );
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename?.trim() || `artifact.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setTimeout(() => {
        URL.revokeObjectURL?.(url);
      }, OBJECT_URL_REVOKE_DELAY);
    }
  };

  const label = typeof title === 'string' && title.trim() ? title : '';

  const btn = (
    text: string,
    onClick: () => void,
    disabled?: boolean,
    pressed?: boolean,
    cls = c('-action'),
  ) => (
    <button
      key={text}
      type="button"
      className={cls}
      disabled={disabled}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {text}
    </button>
  );

  const body =
    activeView === 'preview' && renderPreview ? (
      <div className={c('-preview-custom')}>{renderPreview()}</div>
    ) : !hasContent ? (
      <div className={c('-empty')}>
        {`暂无${activeView === 'code' ? '源码' : '预览'}内容`}
      </div>
    ) : activeView === 'code' || type === 'code' ? (
      <CodeHighlighter lang={lang} header={false} className={c('-code')}>
        {content}
      </CodeHighlighter>
    ) : type === 'html' ? (
      <iframe
        className={c('-iframe')}
        sandbox="allow-scripts"
        srcDoc={content}
        title={label || 'HTML 预览'}
      />
    ) : type === 'markdown' ? (
      <MarkdownContent className={c('-preview-markdown')}>
        {content}
      </MarkdownContent>
    ) : (
      <pre className={c('-preview-text')}>{content}</pre>
    );

  return (
    <section
      aria-label={label || '内容面板'}
      className={classNames(
        B,
        c(`--${type}`),
        isFs && c('--fullscreen'),
        className,
      )}
      style={style}
    >
      <header className={c('-header')}>
        <div className={c('-meta')}>
          <span className={c('-title')}>{title}</span>
          <span className={c('-badge')}>{lang}</span>
          {subtitle != null && <div className={c('-subtitle')}>{subtitle}</div>}
        </div>
        <div className={c('-toolbar')}>
          {canPreview ? (
            <div className={c('-views')} role="group" aria-label={'视图切换'}>
              {(['preview', 'code'] as const).map((val) =>
                btn(
                  val === 'preview' ? '预览' : '代码',
                  () => setView(val),
                  undefined,
                  activeView === val,
                  classNames(
                    c('-view-btn'),
                    activeView === val && c('-view-btn--active'),
                  ),
                ),
              )}
            </div>
          ) : null}
          <div className={c('-actions')}>
            {extra}
            {copyable && btn(copied ? '已复制' : '复制', onCopy, !hasContent)}
            {downloadable && btn('下载', onDownload, !hasContent)}
            {btn(
              isFs ? '退出全屏' : '全屏',
              () => setFs(!isFs),
              undefined,
              isFs,
            )}
            {onClose && btn('关闭', onClose)}
          </div>
        </div>
      </header>
      <div className={c('-body')}>{body}</div>
    </section>
  );
};

ArtifactPanel.displayName = 'ArtifactPanel';
