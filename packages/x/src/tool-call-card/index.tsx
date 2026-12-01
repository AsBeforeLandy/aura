import { isValidElement, useMemo, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

export type ToolCallStatus =
  'pending' | 'running' | 'success' | 'error' | 'awaiting-approval';

export interface ToolCallCardProps {
  /** 工具名称（如 `search_docs`） */
  name: string;
  /** 人类可读的中文标题；缺省时主标题直接显示 `name` */
  title?: ReactNode;
  /**
   * 工具调用状态
   * @default 'running'
   */
  status?: ToolCallStatus;
  /** 调用入参（对象或文本）；自动安全 JSON 格式化，处理循环引用不抛错 */
  args?: unknown;
  /** 调用输出；React 元素直接渲染，对象自动安全格式化为 JSON 文本 */
  result?: ReactNode | unknown;
  /** 错误详情 */
  error?: ReactNode;
  /** 执行耗时（ms）；小于 1000 显示 `xxxms`，否则显示 `x.xxs` */
  duration?: number;
  /**
   * 非受控默认是否展开；未传入时 `awaiting-approval` 与 `error` 默认展开
   * @default false
   */
  defaultExpanded?: boolean;
  /** 受控展开态 */
  expanded?: boolean;
  /** 展开态变化回调 */
  onExpandedChange?: (expanded: boolean) => void;
  /** 审批通过回调 */
  onApprove?: () => void;
  /** 审批拒绝回调 */
  onReject?: () => void;
  /**
   * 审批通过按钮文案
   * @default '允许执行'
   */
  approveText?: string;
  /**
   * 审批拒绝按钮文案
   * @default '拒绝'
   */
  rejectText?: string;
  /**
   * 审批按钮加载态
   * @default false
   */
  actionLoading?: boolean;
  /** 头部右侧自定义扩展区域 */
  extra?: ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-tool-call-card');
const c = (s: string) => `${B}${s}`;

const META: Record<ToolCallStatus, readonly [string, string?]> = {
  pending: ['等待中'],
  running: ['执行中'],
  success: ['已完成', '✓'],
  error: ['失败', '×'],
  'awaiting-approval': ['待审批', '!'],
};

const stringify = (v: unknown): string => {
  if (typeof v !== 'object' || !v) return String(v);
  const seen = new WeakSet<object>();
  try {
    return (
      JSON.stringify(
        v,
        (_, x: unknown) =>
          typeof x === 'bigint'
            ? String(x)
            : x && typeof x === 'object'
              ? seen.has(x)
                ? '[Circular]'
                : (seen.add(x), x)
              : x,
        2,
      ) ?? String(v)
    );
  } catch {
    return String(v);
  }
};

const block = (label: string, node: ReactNode, err?: boolean) => (
  <div
    className={classNames(c('-section'), err && c('-section--error'))}
    role={err ? 'alert' : undefined}
  >
    <div className={c('-section-label')}>{label}</div>
    {typeof node === 'string' ? <pre className={c('-code')}>{node}</pre> : node}
  </div>
);

export const ToolCallCard: FC<ToolCallCardProps> = ({
  name,
  title,
  status = 'running',
  args,
  result,
  error,
  duration,
  defaultExpanded,
  expanded,
  onExpandedChange,
  onApprove,
  onReject,
  approveText = '允许执行',
  rejectText = '拒绝',
  actionLoading = false,
  extra,
  className,
  style,
}) => {
  const [innerOpen, setInnerOpen] = useState(
    () =>
      defaultExpanded ?? (status === 'awaiting-approval' || status === 'error'),
  );
  const open = expanded ?? innerOpen;
  const [label, glyph] = META[status];
  const dur =
    duration != null && Number.isFinite(duration) && duration >= 0
      ? duration < 1000
        ? `${Math.round(duration)}ms`
        : `${(duration / 1000).toFixed(2)}s`
      : null;

  const resultEl =
    isValidElement(result) ||
    (Array.isArray(result) && result.some(isValidElement));
  const [argsText, resultText] = useMemo(
    () =>
      open
        ? [
            args !== undefined ? stringify(args) : null,
            result != null && !resultEl ? stringify(result) : null,
          ]
        : [null, null],
    [args, open, result, resultEl],
  );

  const toggle = () => {
    const next = !open;
    if (expanded === undefined) setInnerOpen(next);
    onExpandedChange?.(next);
  };

  return (
    <div
      className={classNames(
        B,
        c(`--${status}`),
        open && c('--expanded'),
        className,
      )}
      style={style}
    >
      <div className={c('-header')}>
        <button
          type="button"
          className={c('-trigger')}
          onClick={toggle}
          aria-expanded={open}
        >
          <span className={c('-indicator')} aria-hidden="true">
            {glyph}
          </span>
          <span className={c('-heading')}>
            {title != null && <span className={c('-title')}>{title}</span>}
            <code className={c(title != null ? '-name' : '-title')}>
              {name}
            </code>
          </span>
          <span className={c('-status')}>{label}</span>
          {dur && <span className={c('-duration')}>{dur}</span>}
          <span className={c('-caret')} aria-hidden="true">
            {open ? '▾' : '▸'}
          </span>
        </button>
        {extra != null && <div className={c('-extra')}>{extra}</div>}
      </div>

      {open && (
        <div className={c('-body')}>
          {argsText !== null && block('入参', argsText)}
          {result != null &&
            block(
              '输出',
              resultEl ? (
                <div className={c('-result')}>{result as ReactNode}</div>
              ) : (
                resultText
              ),
            )}
          {error != null &&
            block('错误详情', <div className={c('-error')}>{error}</div>, true)}
          {args === undefined && result == null && error == null && (
            <div className={c('-empty')}>{'暂无调用详情'}</div>
          )}
        </div>
      )}

      {status === 'awaiting-approval' && (onApprove || onReject) && (
        <div className={c('-actions')} role="group" aria-label={'工具调用审批'}>
          {onReject && (
            <button
              type="button"
              className={c('-btn')}
              disabled={actionLoading}
              onClick={onReject}
            >
              {rejectText}
            </button>
          )}
          {onApprove && (
            <button
              type="button"
              className={classNames(c('-btn'), c('-btn--primary'))}
              disabled={actionLoading}
              aria-busy={actionLoading || undefined}
              onClick={onApprove}
            >
              {approveText}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

ToolCallCard.displayName = 'ToolCallCard';
