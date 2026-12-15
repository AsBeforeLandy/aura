import { useId, useMemo, useState } from 'react';
import type { CSSProperties, FC } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  flattenTaskNodes,
  formatTaskDuration,
  formatTaskTokens,
  summarizeTaskGraph,
} from './utils';
import type { TaskGraphNode, TaskGraphStatus } from './utils';
import './index.less';

export type { TaskGraphNode, TaskGraphStatus } from './utils';

/** 任务图排列方向 */
export type TaskGraphLayout = 'vertical' | 'horizontal';

export interface TaskGraphProps {
  /** 任务节点列表（支持通过 `children` 嵌套子任务） */
  nodes: TaskGraphNode[];
  /**
   * 布局方向
   * @default 'vertical'
   */
  layout?: TaskGraphLayout;
  /**
   * 是否在顶部展示总进度条及状态/耗时/Token 汇总
   * @default true
   */
  showProgress?: boolean;
  /**
   * 是否允许点击节点展开/收起 `summary` 与 `logs` 详情
   * @default true
   */
  collapsible?: boolean;
  /** 当前高亮激活的节点 ID */
  activeId?: string;
  /** 节点点击回调 */
  onNodeClick?: (node: TaskGraphNode) => void;
  /** 失败节点点击重试按钮回调 */
  onRetry?: (node: TaskGraphNode) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义内联样式 */
  style?: CSSProperties;
}

const B = prefixCls('x-task-graph');
const c = (s: string) => `${B}${s}`;

const STATUS_META: Record<TaskGraphStatus, readonly [string, string]> = {
  pending: ['等待中', ''],
  running: ['运行中', ''],
  success: ['已完成', '✓'],
  error: ['失败', '×'],
  skipped: ['已跳过', '–'],
};

export const TaskGraph: FC<TaskGraphProps> = ({
  nodes,
  layout = 'vertical',
  showProgress = true,
  collapsible = true,
  activeId,
  onNodeClick,
  onRetry,
  className,
  style,
}) => {
  const baseId = useId();
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});

  const summary = useMemo(() => summarizeTaskGraph(nodes), [nodes]);
  const titleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of flattenTaskNodes(nodes)) {
      map.set(n.id, n.title);
    }
    return map;
  }, [nodes]);

  const toggleExpand = (id: string) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNode = (node: TaskGraphNode, depth: number) => {
    const [statusLabel, glyph] = STATUS_META[node.status];
    const durText = formatTaskDuration(node.durationMs);
    const tokenText = formatTaskTokens(node.tokens);
    const hasDetails = Boolean(node.summary || node.logs?.length);
    const isExpanded = collapsible ? Boolean(expandedMap[node.id]) : hasDetails;
    const isActive = activeId !== undefined && activeId === node.id;
    const panelId = `${baseId}-panel-${node.id}`;

    const handleTriggerClick = () => {
      if (collapsible && hasDetails) {
        toggleExpand(node.id);
      }
      onNodeClick?.(node);
    };

    const isInteractive = Boolean((collapsible && hasDetails) || onNodeClick);

    const headerInner = (
      <>
        <span
          className={classNames(
            c('-indicator'),
            c(`-indicator--${node.status}`),
          )}
          aria-hidden="true"
        >
          {glyph}
        </span>

        <span className={c('-main')}>
          <span className={c('-title-row')}>
            <span className={c('-title')}>{node.title}</span>
            {node.agent && <span className={c('-agent')}>{node.agent}</span>}
          </span>
          {node.dependsOn && node.dependsOn.length > 0 && (
            <span className={c('-deps')}>
              {`依赖：${node.dependsOn.map((depId) => titleMap.get(depId) ?? depId).join('、')}`}
            </span>
          )}
        </span>

        <span className={c('-metrics')}>
          <span
            className={classNames(c('-status'), c(`-status--${node.status}`))}
          >
            {statusLabel}
          </span>
          {durText && <span className={c('-meta-item')}>{durText}</span>}
          {tokenText && (
            <span className={c('-meta-item')}>{`${tokenText} tok`}</span>
          )}
          {collapsible && hasDetails && (
            <span className={c('-caret')} aria-hidden="true">
              {isExpanded ? '▾' : '▸'}
            </span>
          )}
        </span>
      </>
    );

    return (
      <li
        key={node.id}
        className={classNames(
          c('-item'),
          c(`-item--${node.status}`),
          isActive && c('-item--active'),
          depth > 0 && c('-item--nested'),
        )}
      >
        <div className={c('-card')}>
          <div className={c('-node-header')}>
            {isInteractive ? (
              <button
                type="button"
                className={c('-trigger')}
                onClick={handleTriggerClick}
                aria-expanded={
                  collapsible && hasDetails ? isExpanded : undefined
                }
                aria-controls={collapsible && hasDetails ? panelId : undefined}
                aria-current={isActive ? 'step' : undefined}
              >
                {headerInner}
              </button>
            ) : (
              <div
                className={c('-static-header')}
                aria-current={isActive ? 'step' : undefined}
              >
                {headerInner}
              </div>
            )}

            {node.status === 'error' && onRetry && (
              <button
                type="button"
                className={c('-retry-btn')}
                onClick={() => onRetry(node)}
                aria-label={`重试 ${node.title}`}
              >
                重试
              </button>
            )}
          </div>

          {hasDetails && isExpanded && (
            <div id={panelId} className={c('-details')}>
              {node.summary && <p className={c('-summary')}>{node.summary}</p>}
              {node.logs && node.logs.length > 0 && (
                <ul
                  className={c('-logs')}
                  aria-label={`${node.title} 执行日志`}
                >
                  {node.logs.map((log, idx) => (
                    <li
                      key={`${node.id}-log-${idx}`}
                      className={c('-log-line')}
                    >
                      {log}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {node.children && node.children.length > 0 && (
          <ol className={c('-children')} aria-label={`${node.title} 子任务`}>
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ol>
        )}
      </li>
    );
  };

  const totalDurText = formatTaskDuration(summary.totalDurationMs);
  const totalTokenText = formatTaskTokens(summary.totalTokens);

  return (
    <section
      aria-label="多 Agent 任务图"
      className={classNames(B, c(`--${layout}`), className)}
      style={style}
    >
      {showProgress && summary.total > 0 && (
        <header className={c('-summary-bar')}>
          <div className={c('-summary-top')}>
            <div className={c('-summary-counts')}>
              <span className={c('-summary-title')}>
                {`任务进度 ${summary.completed}/${summary.total}`}
              </span>
              <span className={c('-summary-percent')}>
                {`${summary.progress}%`}
              </span>
              {summary.running > 0 && (
                <span className={classNames(c('-pill'), c('-pill--running'))}>
                  {`${summary.running} 运行中`}
                </span>
              )}
              {summary.error > 0 && (
                <span className={classNames(c('-pill'), c('-pill--error'))}>
                  {`${summary.error} 失败`}
                </span>
              )}
            </div>

            <div className={c('-summary-totals')}>
              {summary.totalDurationMs > 0 && totalDurText && (
                <span
                  className={c('-meta-item')}
                >{`耗时 ${totalDurText}`}</span>
              )}
              {summary.totalTokens > 0 && totalTokenText && (
                <span className={c('-meta-item')}>
                  {`Token ${totalTokenText}`}
                </span>
              )}
            </div>
          </div>

          <div
            className={c('-progress-track')}
            role="progressbar"
            aria-label="任务执行总进度"
            aria-valuenow={summary.progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={classNames(
                c('-progress-fill'),
                summary.error > 0 && c('-progress-fill--error'),
              )}
              style={{ width: `${summary.progress}%` }}
            />
          </div>
        </header>
      )}

      {nodes.length === 0 ? (
        <div className={c('-empty')}>{'暂无任务节点'}</div>
      ) : (
        <ol className={c('-list')} aria-label="任务流水线">
          {nodes.map((node) => renderNode(node, 0))}
        </ol>
      )}
    </section>
  );
};

TaskGraph.displayName = 'TaskGraph';
