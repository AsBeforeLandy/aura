import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button, Textarea } from '@aura-react-comp/design';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import './index.less';

/** `/` 斜杠命令配置项 */
export interface SenderSlashCommand {
  /** 唯一标识 */
  key: string;
  /** 命令字符串，如 `/review` */
  command: string;
  /** 展示名称 */
  label: React.ReactNode;
  /** 简要说明 */
  description?: React.ReactNode;
  /** 前置图标 */
  icon?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
}

/** `@` 上下文引用候选项 */
export interface SenderMentionItem {
  /** 唯一标识 */
  key: string;
  /** 展示标签 */
  label: string;
  /** 上下文分类标记（如 `file`、`doc`、`agent`） */
  type?: string;
  /** 简要说明 */
  description?: React.ReactNode;
  /** 前置图标 */
  icon?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
}

export interface SenderProps {
  /** 受控值；与 defaultValue 二选一 */
  value?: string;
  /** 非受控初值 */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** 提交回调（Enter 或点击发送；空白内容不会触发） */
  onSubmit?: (content: string) => void;
  /** 取消回调：loading 时点击「停止」触发 */
  onCancel?: () => void;
  /** 生成中：按钮变为「停止」，Enter 不再提交 */
  loading?: boolean;
  placeholder?: string;
  disabled?: boolean;
  /**
   * 提交后是否清空输入（仅非受控模式生效；非受控已选引用同步清空）
   * @default true
   */
  clearOnSubmit?: boolean;
  autoFocus?: boolean;
  /**
   * 提交键位
   * @default 'enter'
   */
  submitType?: 'enter' | 'shiftEnter';
  /** 输入框行数范围 */
  autoSize?: { minRows?: number; maxRows?: number };
  /** 顶部插槽 */
  header?: React.ReactNode;
  /** 底部插槽 */
  footer?: React.ReactNode;
  /** `/` 斜杠命令列表 */
  slashCommands?: SenderSlashCommand[];
  /** 选中斜杠命令回调 */
  onSelectCommand?: (cmd: SenderSlashCommand) => void;
  /** `@` 上下文引用候选项列表 */
  mentions?: SenderMentionItem[];
  /** 已选上下文引用（受控） */
  selectedMentions?: SenderMentionItem[];
  /** 已选上下文引用初值（非受控） */
  defaultSelectedMentions?: SenderMentionItem[];
  /** 已选上下文引用变化回调 */
  onMentionsChange?: (mentions: SenderMentionItem[]) => void;
  /** 选中某条上下文引用候选项回调 */
  onSelectMention?: (item: SenderMentionItem) => void;
  /** 剪贴板粘贴图片或文件回调 */
  onPasteFiles?: (files: File[]) => void;
  className?: string;
  style?: React.CSSProperties;
}

const normCmd = (command: string): string => {
  const s = command.trim();
  return !s ? '/' : s.startsWith('/') ? s : `/${s}`;
};

const stepEnabled = (
  items: ReadonlyArray<{ disabled?: boolean }>,
  cur: number,
  dir: 1 | -1,
): number => {
  const n = items.length;
  if (!n) return -1;
  const start = cur < 0 ? (dir === 1 ? -1 : 0) : cur;
  for (let i = 1; i <= n; i += 1) {
    const idx = (start + dir * i + n) % n;
    if (!items[idx]?.disabled) return idx;
  }
  return -1;
};

const readPasteFiles = (dt: DataTransfer | null | undefined): File[] => {
  if (!dt) return [];
  if (dt.files?.length) {
    return Array.from(dt.files).filter((f): f is File => Boolean(f));
  }
  const files: File[] = [];
  if (dt.items?.length) {
    for (let i = 0; i < dt.items.length; i += 1) {
      const it = dt.items[i];
      if (it?.kind === 'file') {
        const f = it.getAsFile();
        if (f) files.push(f);
      }
    }
  }
  return files;
};

/**
 * Sender — 对话输入框（支持 `/` 斜杠命令、`@` 上下文引用胶囊与剪贴板文件粘贴）。
 */
export const Sender: React.FC<SenderProps> = ({
  value,
  defaultValue = '',
  onChange,
  onSubmit,
  onCancel,
  loading = false,
  placeholder = '输入消息，Enter 发送，Shift + Enter 换行',
  disabled = false,
  clearOnSubmit = true,
  autoFocus = false,
  submitType = 'enter',
  autoSize = { minRows: 1, maxRows: 6 },
  header,
  footer,
  slashCommands,
  onSelectCommand,
  mentions,
  selectedMentions,
  defaultSelectedMentions,
  onMentionsChange,
  onSelectMention,
  onPasteFiles,
  className,
  style,
}) => {
  const [inner, setInner] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : inner;

  const [innerMentions, setInnerMentions] = useState<SenderMentionItem[]>(
    () => defaultSelectedMentions ?? [],
  );
  const isMentionsCtrl = selectedMentions !== undefined;
  const currentMentions = isMentionsCtrl ? selectedMentions : innerMentions;

  const composingRef = useRef(false);
  const lastInternalValRef = useRef<string | undefined>(undefined);
  const [caret, setCaret] = useState(current.length);
  const [dismissedVal, setDismissedVal] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const popupId = useId();

  // 受控 value 由外部直接修改时同步光标位置（不影响内部输入已记录的光标）
  useEffect(() => {
    if (!isControlled) return;
    if (lastInternalValRef.current === value) {
      lastInternalValRef.current = undefined;
      return;
    }
    setCaret(value.length);
  }, [isControlled, value]);

  // 检测 `/` 与 `@` 触发态（斜杠命令优先；邮箱 a@b.com 不误触发）
  const slashMatch =
    !disabled && slashCommands?.length ? /^\/([^\s\n]*)$/.exec(current) : null;
  const slashQ = slashMatch ? slashMatch[1].toLowerCase() : null;

  const filteredCmds = useMemo(() => {
    if (slashQ === null || !slashCommands) return [];
    if (!slashQ) return slashCommands;
    return slashCommands.filter((c) => {
      const cmd = normCmd(c.command).slice(1).toLowerCase();
      const lbl = typeof c.label === 'string' ? c.label.toLowerCase() : '';
      const desc =
        typeof c.description === 'string' ? c.description.toLowerCase() : '';
      return (
        cmd.includes(slashQ) || lbl.includes(slashQ) || desc.includes(slashQ)
      );
    });
  }, [slashCommands, slashQ]);

  const mentionMatch = useMemo(() => {
    if (disabled || !mentions?.length || slashQ !== null) return null;
    const end = Math.max(0, Math.min(caret, current.length));
    const m = /(?:^|[\s\n])@([^\s\n]*)$/.exec(current.slice(0, end));
    if (!m) return null;
    return { start: end - m[1].length - 1, end, query: m[1].toLowerCase() };
  }, [caret, current, disabled, mentions, slashQ]);

  const filteredMentions = useMemo(() => {
    if (!mentionMatch || !mentions) return [];
    const q = mentionMatch.query;
    if (!q) return mentions;
    return mentions.filter((m) => {
      const desc =
        typeof m.description === 'string' ? m.description.toLowerCase() : '';
      return (
        m.label.toLowerCase().includes(q) ||
        (m.type?.toLowerCase().includes(q) ?? false) ||
        desc.includes(q)
      );
    });
  }, [mentionMatch, mentions]);

  const panel: 'slash' | 'mention' | null =
    disabled || (dismissedVal !== null && dismissedVal === current)
      ? null
      : slashQ !== null && filteredCmds.length > 0
        ? 'slash'
        : mentionMatch && filteredMentions.length > 0
          ? 'mention'
          : null;

  const activeList: ReadonlyArray<{ disabled?: boolean }> =
    panel === 'slash' ? filteredCmds : filteredMentions;

  const pickedKeys = useMemo(
    () => new Set(currentMentions.map((m) => m.key)),
    [currentMentions],
  );

  useEffect(() => {
    if (!panel) return;
    setActiveIdx((prev) =>
      prev >= 0 && prev < activeList.length && !activeList[prev]?.disabled
        ? prev
        : activeList.findIndex((item) => !item.disabled),
    );
  }, [panel, activeList]);

  const setVal = useCallback(
    (next: string, pos?: number) => {
      if (isControlled) lastInternalValRef.current = next;
      else setInner(next);
      setCaret(pos ?? next.length);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  const setMentions = useCallback(
    (next: SenderMentionItem[]) => {
      if (!isMentionsCtrl) setInnerMentions(next);
      onMentionsChange?.(next);
    },
    [isMentionsCtrl, onMentionsChange],
  );

  const pickCommand = (cmd: SenderSlashCommand) => {
    if (cmd.disabled) return;
    const next = `${normCmd(cmd.command)} `;
    setDismissedVal(current);
    setVal(next, next.length);
    onSelectCommand?.(cmd);
  };

  const pickMention = (item: SenderMentionItem) => {
    if (item.disabled) return;
    setDismissedVal(current);
    if (mentionMatch) {
      const next = `${current.slice(0, mentionMatch.start)}${current.slice(mentionMatch.end)}`;
      setVal(next, mentionMatch.start);
    }
    if (!pickedKeys.has(item.key)) setMentions([...currentMentions, item]);
    onSelectMention?.(item);
  };

  const triggerSubmit = useCallback(() => {
    if (disabled || loading || !current.trim()) return;
    onSubmit?.(current);
    if (clearOnSubmit) {
      if (!isControlled) {
        setInner('');
        setCaret(0);
        setDismissedVal(null);
      }
      if (!isMentionsCtrl && innerMentions.length > 0) {
        setInnerMentions([]);
        onMentionsChange?.([]);
      }
    }
  }, [
    clearOnSubmit,
    current,
    disabled,
    innerMentions.length,
    isControlled,
    isMentionsCtrl,
    loading,
    onMentionsChange,
    onSubmit,
  ]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const rawPos = e.target.selectionStart;
    // 兼容 jsdom fireEvent.change 未推进 selectionStart 的行为
    const pos =
      typeof rawPos === 'number' &&
      !(rawPos === 0 && next.length > current.length)
        ? rawPos
        : next.length;
    setDismissedVal(null);
    setVal(next, pos);
  };

  const syncCaret = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    if (typeof e.currentTarget.selectionStart === 'number') {
      setCaret(e.currentTarget.selectionStart);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (composingRef.current || e.nativeEvent.isComposing) return;

    if (panel) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((prev) =>
          stepEnabled(activeList, prev, e.key === 'ArrowDown' ? 1 : -1),
        );
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setDismissedVal(current);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (panel === 'slash') {
          const cmd = filteredCmds[activeIdx];
          if (cmd && !cmd.disabled) pickCommand(cmd);
        } else {
          const item = filteredMentions[activeIdx];
          if (item && !item.disabled) pickMention(item);
        }
        return;
      }
    }

    if (e.key !== 'Enter') return;
    if (submitType === 'enter' ? !e.shiftKey : Boolean(e.shiftKey)) {
      e.preventDefault();
      triggerSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (disabled || !onPasteFiles) return;
    const files = readPasteFiles(e.clipboardData);
    if (files.length > 0) onPasteFiles(files);
  };

  const isSlash = panel === 'slash';
  const popupEntries = isSlash ? filteredCmds : filteredMentions;
  const hasComboboxPopup = Boolean(slashCommands?.length || mentions?.length);
  const activeOptionId =
    panel &&
    activeIdx >= 0 &&
    activeIdx < popupEntries.length &&
    !popupEntries[activeIdx]?.disabled
      ? `${popupId}-opt-${activeIdx}`
      : undefined;

  return (
    <div
      className={classNames(
        prefixCls('x-sender'),
        disabled && prefixCls('x-sender--disabled'),
        className,
      )}
      style={style}
    >
      {panel ? (
        <div
          id={popupId}
          className={prefixCls('x-sender-popup')}
          role="listbox"
          aria-label={isSlash ? '斜杠命令列表' : '上下文引用列表'}
        >
          {popupEntries.map((entry, idx) => {
            const isActive = idx === activeIdx && !entry.disabled;
            const slashItem = isSlash ? (entry as SenderSlashCommand) : null;
            const mentionItem = !isSlash ? (entry as SenderMentionItem) : null;
            return (
              <div
                key={entry.key}
                id={`${popupId}-opt-${idx}`}
                role="option"
                aria-selected={isActive}
                aria-disabled={entry.disabled || undefined}
                className={classNames(
                  prefixCls('x-sender-popup-item'),
                  isActive && prefixCls('x-sender-popup-item--active'),
                  entry.disabled && prefixCls('x-sender-popup-item--disabled'),
                )}
                onMouseEnter={() => !entry.disabled && setActiveIdx(idx)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  slashItem
                    ? pickCommand(slashItem)
                    : mentionItem && pickMention(mentionItem)
                }
              >
                {entry.icon ? (
                  <span
                    className={prefixCls('x-sender-popup-icon')}
                    aria-hidden="true"
                  >
                    {entry.icon}
                  </span>
                ) : null}
                <div className={prefixCls('x-sender-popup-main')}>
                  <div className={prefixCls('x-sender-popup-title')}>
                    {slashItem ? (
                      <span className={prefixCls('x-sender-popup-command')}>
                        {normCmd(slashItem.command)}
                      </span>
                    ) : null}
                    <span className={prefixCls('x-sender-popup-label')}>
                      {entry.label}
                    </span>
                    {mentionItem?.type ? (
                      <span className={prefixCls('x-sender-popup-badge')}>
                        {mentionItem.type}
                      </span>
                    ) : null}
                    {mentionItem && pickedKeys.has(mentionItem.key) ? (
                      <span className={prefixCls('x-sender-popup-selected')}>
                        已引用
                      </span>
                    ) : null}
                  </div>
                  {entry.description ? (
                    <div className={prefixCls('x-sender-popup-desc')}>
                      {entry.description}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {header ? (
        <div className={prefixCls('x-sender-header')}>{header}</div>
      ) : null}
      {currentMentions.length > 0 ? (
        <div
          className={prefixCls('x-sender-mentions')}
          role="list"
          aria-label="已选上下文引用"
        >
          {currentMentions.map((item) => (
            <span
              key={item.key}
              role="listitem"
              className={prefixCls('x-sender-mention-chip')}
            >
              {item.icon ? (
                <span
                  className={prefixCls('x-sender-mention-chip-icon')}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              ) : null}
              {item.type ? (
                <span className={prefixCls('x-sender-mention-chip-type')}>
                  {item.type}
                </span>
              ) : null}
              <span className={prefixCls('x-sender-mention-chip-label')}>
                @{item.label}
              </span>
              <button
                type="button"
                className={prefixCls('x-sender-mention-chip-remove')}
                disabled={disabled}
                aria-label={`移除引用 ${item.label}`}
                onClick={() =>
                  !disabled &&
                  setMentions(currentMentions.filter((m) => m.key !== item.key))
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      <div
        role={hasComboboxPopup ? 'combobox' : undefined}
        aria-label={hasComboboxPopup ? '消息输入框' : undefined}
        aria-haspopup={hasComboboxPopup ? 'listbox' : undefined}
        aria-expanded={hasComboboxPopup ? Boolean(panel) : undefined}
        aria-controls={panel ? popupId : undefined}
      >
        <Textarea
          className={prefixCls('x-sender-input')}
          value={current}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onKeyUp={syncCaret}
          onClick={syncCaret}
          onPaste={onPasteFiles ? handlePaste : undefined}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          autoSize={{
            minRows: autoSize?.minRows ?? 1,
            maxRows: autoSize?.maxRows ?? 6,
          }}
          aria-label="消息输入框"
          aria-autocomplete={hasComboboxPopup ? 'list' : undefined}
          aria-controls={panel ? popupId : undefined}
          aria-activedescendant={activeOptionId}
        />
      </div>
      <div className={prefixCls('x-sender-actions')}>
        <Button
          variant="primary"
          disabled={disabled}
          onClick={loading ? onCancel : triggerSubmit}
          aria-label={loading ? '停止生成' : '发送'}
          style={{ borderRadius: 999, paddingInline: 22 }}
        >
          {loading ? '停止' : '发送'}
        </Button>
      </div>
      {footer ? (
        <div className={prefixCls('x-sender-footer')}>{footer}</div>
      ) : null}
    </div>
  );
};

Sender.displayName = 'Sender';
