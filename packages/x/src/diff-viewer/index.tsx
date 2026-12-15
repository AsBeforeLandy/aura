import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { buildSplitRows, computeDiffStats, computeLineDiff } from './utils';
import type { DiffLine, DiffLineType } from './utils';
import './index.less';

export { computeLineDiff } from './utils';
export type { DiffLine, DiffLineType } from './utils';

/** 视图展示模式 */
export type DiffViewMode = 'unified' | 'split';

/** 代码修改审阅状态 */
export type DiffStatus = 'pending' | 'accepted' | 'rejected';

export interface DiffViewerProps {
  /** 修改前的原始代码文本 */
  original: string;
  /** 修改后的目标代码文本 */
  modified: string;
  /** 文件名称（如 `src/utils/auth.ts`） */
  fileName?: string;
  /** 代码语言标识（如 `typescript`） */
  language?: string;
  /** 受控对比视图模式 */
  mode?: DiffViewMode;
  /**
   * 非受控默认对比视图模式
   * @default 'unified'
   */
  defaultMode?: DiffViewMode;
  /** 视图模式切换回调 */
  onModeChange?: (mode: DiffViewMode) => void;
  /**
   * 是否展示行号
   * @default true
   */
  showLineNumbers?: boolean;
  /** 代码审阅状态，传入后在顶栏展示状态徽标 */
  status?: DiffStatus;
  /**
   * 是否在顶栏展示 `+N / -M` 变更统计
   * @default true
   */
  showStats?: boolean;
  /** 接受修改回调 */
  onAccept?: () => void;
  /** 拒绝修改回调 */
  onReject?: () => void;
  /** 复制修改后代码时的回调 */
  onCopy?: (content: string) => void;
  /**
   * 接受按钮文案
   * @default '接受修改'
   */
  acceptText?: string;
  /**
   * 拒绝按钮文案
   * @default '拒绝'
   */
  rejectText?: string;
  /** 内容区最大高度，超出后内部滚动 */
  maxHeight?: number | string;
  /** 顶栏右侧自定义扩展区 */
  extra?: ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-diff-viewer');
const c = (s: string) => `${B}${s}`;

const STATUS_LABELS: Record<DiffStatus, string> = {
  pending: '待审阅',
  accepted: '已接受',
  rejected: '已拒绝',
};

const LINE_MARKERS: Record<DiffLineType, string> = {
  add: '+',
  remove: '-',
  equal: ' ',
};

/** 复制文本：优先 Clipboard API，不可用时回退 textarea + execCommand */
async function copyDiffText(text: string): Promise<void> {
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

export const DiffViewer: FC<DiffViewerProps> = ({
  original,
  modified,
  fileName,
  language,
  mode,
  defaultMode = 'unified',
  onModeChange,
  showLineNumbers = true,
  status,
  showStats = true,
  onAccept,
  onReject,
  onCopy,
  acceptText = '接受修改',
  rejectText = '拒绝',
  maxHeight,
  extra,
  className,
  style,
}) => {
  const [innerMode, setInnerMode] = useState<DiffViewMode>(defaultMode);
  const activeMode = mode ?? innerMode;

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const diffLines = useMemo(
    () => computeLineDiff(original, modified),
    [original, modified],
  );
  const stats = useMemo(() => computeDiffStats(diffLines), [diffLines]);
  const splitRows = useMemo(
    () => (activeMode === 'split' ? buildSplitRows(diffLines) : []),
    [activeMode, diffLines],
  );

  const handleModeChange = (next: DiffViewMode) => {
    if (next === activeMode) return;
    if (mode === undefined) setInnerMode(next);
    onModeChange?.(next);
  };

  const handleCopy = () => {
    void copyDiffText(modified).then(
      () => {
        onCopy?.(modified);
        if (!mountedRef.current) return;
        setCopied(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
          if (mountedRef.current) setCopied(false);
        }, 1500);
      },
      () => {
        // 剪贴板不可用时静默回退，避免未捕获 Promise 异常
      },
    );
  };

  const bodyStyle: CSSProperties | undefined =
    maxHeight !== undefined
      ? {
          maxHeight:
            typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
        }
      : undefined;

  const showFooter =
    Boolean(onAccept || onReject) && (!status || status === 'pending');

  const renderSplitCell = (
    line: DiffLine | undefined,
    side: 'left' | 'right',
  ) => {
    if (!line) {
      return (
        <>
          {showLineNumbers && (
            <td className={classNames(c('-gutter'), c('-cell--empty'))} />
          )}
          <td className={classNames(c('-code'), c('-cell--empty'))} />
        </>
      );
    }

    const lineNum = side === 'left' ? line.oldLineNumber : line.newLineNumber;
    const typeCls = c(`-cell--${line.type}`);

    return (
      <>
        {showLineNumbers && (
          <td className={classNames(c('-gutter'), typeCls)}>{lineNum ?? ''}</td>
        )}
        <td className={classNames(c('-code'), typeCls)}>
          <span className={c('-marker')} aria-hidden="true">
            {LINE_MARKERS[line.type]}
          </span>
          <span className={c('-text')}>{line.content}</span>
        </td>
      </>
    );
  };

  return (
    <section
      aria-label={fileName ? `代码差异审阅 ${fileName}` : '代码差异审阅'}
      className={classNames(
        B,
        c(`--${activeMode}`),
        status && c(`--${status}`),
        className,
      )}
      style={style}
    >
      <header className={c('-header')}>
        <div className={c('-meta')}>
          <span className={c('-filename')}>{fileName || '代码变更'}</span>
          {language && <span className={c('-lang')}>{language}</span>}
          {status && (
            <span className={classNames(c('-status'), c(`-status--${status}`))}>
              {STATUS_LABELS[status]}
            </span>
          )}
          {showStats && (
            <span
              className={c('-stats')}
              aria-label={`新增 ${stats.additions} 行，删除 ${stats.deletions} 行`}
            >
              <span className={c('-stat-add')}>{`+${stats.additions}`}</span>
              <span className={c('-stat-remove')}>{`-${stats.deletions}`}</span>
            </span>
          )}
        </div>

        <div className={c('-toolbar')}>
          <div className={c('-mode-group')} role="group" aria-label="视图切换">
            <button
              type="button"
              className={classNames(
                c('-mode-btn'),
                activeMode === 'unified' && c('-mode-btn--active'),
              )}
              aria-pressed={activeMode === 'unified'}
              onClick={() => handleModeChange('unified')}
            >
              Unified
            </button>
            <button
              type="button"
              className={classNames(
                c('-mode-btn'),
                activeMode === 'split' && c('-mode-btn--active'),
              )}
              aria-pressed={activeMode === 'split'}
              onClick={() => handleModeChange('split')}
            >
              Split
            </button>
          </div>

          <button
            type="button"
            className={c('-btn')}
            onClick={handleCopy}
            aria-label={copied ? '已复制修改后代码' : '复制修改后代码'}
          >
            {copied ? '已复制' : '复制'}
          </button>

          {extra != null && <div className={c('-extra')}>{extra}</div>}
        </div>
      </header>

      <div className={c('-body')} style={bodyStyle}>
        {diffLines.length === 0 ? (
          <div className={c('-empty')}>{'暂无代码变更'}</div>
        ) : activeMode === 'unified' ? (
          <table className={c('-table')} aria-label="逐行差异对比">
            <tbody>
              {diffLines.map((line, index) => (
                <tr
                  key={`${line.type}-${line.oldLineNumber ?? 'x'}-${line.newLineNumber ?? 'x'}-${index}`}
                  className={classNames(c('-row'), c(`-row--${line.type}`))}
                >
                  {showLineNumbers && (
                    <>
                      <td className={c('-gutter')}>
                        {line.oldLineNumber ?? ''}
                      </td>
                      <td className={c('-gutter')}>
                        {line.newLineNumber ?? ''}
                      </td>
                    </>
                  )}
                  <td className={c('-code')}>
                    <span className={c('-marker')} aria-hidden="true">
                      {LINE_MARKERS[line.type]}
                    </span>
                    <span className={c('-text')}>{line.content}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table
            className={classNames(c('-table'), c('-table--split'))}
            aria-label="双栏差异对比"
          >
            <tbody>
              {splitRows.map((row, index) => (
                <tr key={`split-${index}`} className={c('-row')}>
                  {renderSplitCell(row.left, 'left')}
                  {renderSplitCell(row.right, 'right')}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showFooter && (
        <footer className={c('-footer')} role="group" aria-label="代码审阅操作">
          {onReject && (
            <button type="button" className={c('-btn')} onClick={onReject}>
              {rejectText}
            </button>
          )}
          {onAccept && (
            <button
              type="button"
              className={classNames(c('-btn'), c('-btn--primary'))}
              onClick={onAccept}
            >
              {acceptText}
            </button>
          )}
        </footer>
      )}
    </section>
  );
};

DiffViewer.displayName = 'DiffViewer';
