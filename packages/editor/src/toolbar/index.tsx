import React, { useCallback, useEffect, useRef, useState } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import type { Editor as TiptapEditor } from '@tiptap/react';
import type { ResolvedFeatures } from '../types';
import {
  canMergeSelectedCells,
  canSplitTableCell,
  mergeSelectedCells,
  splitTableCell,
} from '../table-merge';
import { getCellVerticalAlign, setCellVerticalAlign } from '../table-align';
import {
  AlignBottomVIcon,
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignMiddleVIcon,
  AlignRightIcon,
  AlignTopVIcon,
  BoldIcon,
  ClearIcon,
  CodeBlockIcon,
  CodeIcon,
  DividerIcon,
  HighlightIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListBulletIcon,
  ListOrderedIcon,
  ListTaskIcon,
  PaletteIcon,
  QuoteIcon,
  RedoIcon,
  StrikeIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TableIcon,
  UnderlineIcon,
  UndoIcon,
} from '../icons';

export interface ToolbarProps {
  editor: TiptapEditor;
  features: ResolvedFeatures;
  locale: 'zh-CN' | 'en-US';
}

const TEXT = {
  'zh-CN': {
    toolbar: '编辑器工具栏',
    undo: '撤销',
    redo: '重做',
    bold: '加粗',
    italic: '斜体',
    underline: '下划线',
    strike: '删除线',
    inlineCode: '行内代码',
    highlight: '高亮',
    color: '文字颜色',
    fontSize: '字号',
    subscript: '下标',
    superscript: '上标',
    bulletList: '无序列表',
    orderedList: '有序列表',
    taskList: '任务列表',
    blockquote: '引用',
    codeBlock: '代码块',
    horizontalRule: '分割线',
    alignLeft: '左对齐',
    alignCenter: '居中对齐',
    alignRight: '右对齐',
    alignJustify: '两端对齐',
    link: '链接',
    linkDialog: '插入链接',
    linkPlaceholder: '输入链接地址，留空则移除链接',
    image: '图片',
    imageDialog: '插入图片',
    imagePlaceholder: '输入图片地址',
    upload: '上传图片',
    uploading: '上传中…',
    uploadError: '图片上传失败',
    insert: '确定',
    cancel: '取消',
    table: '表格',
    addRow: '加行',
    addColumn: '加列',
    deleteRow: '删行',
    deleteColumn: '删列',
    deleteTable: '删表格',
    mergeCells: '合并',
    splitCell: '拆分',
    verticalTop: '单元格顶部对齐',
    verticalMiddle: '单元格垂直居中',
    verticalBottom: '单元格底部对齐',
    clear: '清除格式',
    paragraph: '正文',
    headings: '标题',
  },
  'en-US': {
    toolbar: 'Editor toolbar',
    undo: 'Undo',
    redo: 'Redo',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    inlineCode: 'Inline code',
    highlight: 'Highlight',
    color: 'Text color',
    fontSize: 'Font size',
    subscript: 'Subscript',
    superscript: 'Superscript',
    bulletList: 'Bullet list',
    orderedList: 'Numbered list',
    taskList: 'Task list',
    blockquote: 'Quote',
    codeBlock: 'Code block',
    horizontalRule: 'Divider',
    alignLeft: 'Align left',
    alignCenter: 'Align center',
    alignRight: 'Align right',
    alignJustify: 'Justify',
    link: 'Link',
    linkDialog: 'Insert link',
    linkPlaceholder: 'Enter URL, leave empty to remove',
    image: 'Image',
    imageDialog: 'Insert image',
    imagePlaceholder: 'Enter image URL',
    upload: 'Upload',
    uploading: 'Uploading...',
    uploadError: 'Image upload failed',
    insert: 'Apply',
    cancel: 'Cancel',
    table: 'Table',
    addRow: 'Add row',
    addColumn: 'Add column',
    deleteRow: 'Delete row',
    deleteColumn: 'Delete column',
    deleteTable: 'Delete table',
    mergeCells: 'Merge cells',
    splitCell: 'Split',
    verticalTop: 'Align cell top',
    verticalMiddle: 'Align cell middle',
    verticalBottom: 'Align cell bottom',
    clear: 'Clear format',
    paragraph: 'Paragraph',
    headings: 'Heading',
  },
} as const;

interface ToolButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  hasPopup?: 'dialog';
  buttonRef?: React.RefObject<HTMLButtonElement>;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolButton({
  label,
  active,
  disabled,
  expanded,
  hasPopup,
  buttonRef,
  onClick,
  children,
}: ToolButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={classNames(
        prefixCls('editor__tool'),
        active && prefixCls('editor__tool--active'),
      )}
      title={label}
      aria-label={label}
      aria-pressed={expanded === undefined ? active : undefined}
      aria-expanded={expanded}
      aria-haspopup={hasPopup}
      disabled={disabled}
      // 关键：阻止默认行为，否则点按钮会先让编辑区失焦、选区丢失
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** 轻量气泡：点击外部或 Esc 关闭（Esc 关闭时归还焦点至触发按钮） */
function Popover({
  dialogLabel,
  trigger,
  children,
  align = 'left',
}: {
  dialogLabel: string;
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    triggerRef: React.RefObject<HTMLButtonElement>;
  }) => React.ReactNode;
  children: (props: { close: () => void }) => React.ReactNode;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node))
        setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className={prefixCls('editor__popover-wrap')} ref={ref}>
      {trigger({
        open,
        toggle: () => setOpen((prev) => !prev),
        triggerRef,
      })}
      {open ? (
        <div
          role="dialog"
          aria-label={dialogLabel}
          className={classNames(
            prefixCls('editor__popover'),
            align === 'right' && prefixCls('editor__popover--right'),
          )}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      ) : null}
    </div>
  );
}

const FONT_SIZES = [
  '12px',
  '13px',
  '14px',
  '16px',
  '18px',
  '20px',
  '24px',
  '30px',
];

/**
 * 固定工具栏。
 *
 * 分组顺序遵循「先操作，后格式，再结构」：
 * 撤销重做 → 块级类型 → 行内样式 → 对齐 → 列表 → 块结构 → 插入 → 清理。
 */
export function Toolbar({ editor, features, locale }: ToolbarProps) {
  const t = TEXT[locale] ?? TEXT['zh-CN'];
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const setLink = useCallback(
    (url: string) => {
      if (editor.isDestroyed) return;
      const chain = editor.chain().focus().extendMarkRange('link');
      if (!url) chain.unsetLink().run();
      else chain.setLink({ href: url }).run();
    },
    [editor],
  );

  const insertImage = useCallback(
    (src: string) => {
      if (!src || editor.isDestroyed) return;
      editor.chain().focus().setImage({ src }).run();
    },
    [editor],
  );

  const handleUpload = useCallback(
    async (file: File): Promise<boolean> => {
      const upload = features.image.upload;
      if (!upload) return false;
      setUploading(true);
      setUploadError(null);
      try {
        const url = await upload(file);
        if (!mountedRef.current || editor.isDestroyed) return false;
        if (url) insertImage(url);
        return true;
      } catch {
        if (mountedRef.current) setUploadError(t.uploadError);
        return false;
      } finally {
        if (mountedRef.current) setUploading(false);
      }
    },
    [editor, features.image.upload, insertImage, t.uploadError],
  );

  const headingValue = (() => {
    for (let level = 1; level <= 6; level += 1) {
      if (editor.isActive('heading', { level })) return String(level);
    }
    return '0';
  })();

  const inTable = editor.isActive('table');

  return (
    <div
      className={prefixCls('editor__toolbar')}
      role="toolbar"
      aria-label={t.toolbar}
    >
      {features.undoRedo && (
        <div className={prefixCls('editor__group')}>
          <ToolButton
            label={t.undo}
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <UndoIcon />
          </ToolButton>
          <ToolButton
            label={t.redo}
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <RedoIcon />
          </ToolButton>
        </div>
      )}

      {features.heading && (
        <div className={prefixCls('editor__group')}>
          <select
            className={prefixCls('editor__select')}
            aria-label={t.headings}
            value={headingValue}
            onChange={(event) => {
              const level = Number(event.target.value);
              if (level === 0) editor.chain().focus().setParagraph().run();
              else
                editor
                  .chain()
                  .focus()
                  .setHeading({ level: level as 1 | 2 | 3 | 4 | 5 | 6 })
                  .run();
            }}
          >
            <option value="0">{t.paragraph}</option>
            <option value="1">H1</option>
            <option value="2">H2</option>
            <option value="3">H3</option>
            <option value="4">H4</option>
            <option value="5">H5</option>
            <option value="6">H6</option>
          </select>
        </div>
      )}

      <div className={prefixCls('editor__group')}>
        {features.bold && (
          <ToolButton
            label={t.bold}
            active={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <BoldIcon />
          </ToolButton>
        )}
        {features.italic && (
          <ToolButton
            label={t.italic}
            active={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <ItalicIcon />
          </ToolButton>
        )}
        {features.underline && (
          <ToolButton
            label={t.underline}
            active={editor.isActive('underline')}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon />
          </ToolButton>
        )}
        {features.strike && (
          <ToolButton
            label={t.strike}
            active={editor.isActive('strike')}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <StrikeIcon />
          </ToolButton>
        )}
        {features.inlineCode && (
          <ToolButton
            label={t.inlineCode}
            active={editor.isActive('code')}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <CodeIcon />
          </ToolButton>
        )}
        {features.subscript && (
          <ToolButton
            label={t.subscript}
            active={editor.isActive('subscript')}
            onClick={() => editor.chain().focus().toggleSubscript().run()}
          >
            <SubscriptIcon />
          </ToolButton>
        )}
        {features.superscript && (
          <ToolButton
            label={t.superscript}
            active={editor.isActive('superscript')}
            onClick={() => editor.chain().focus().toggleSuperscript().run()}
          >
            <SuperscriptIcon />
          </ToolButton>
        )}
      </div>

      {(features.color || features.highlight || features.fontSize) && (
        <div className={prefixCls('editor__group')}>
          {features.highlight && (
            <ToolButton
              label={t.highlight}
              active={editor.isActive('highlight')}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .toggleHighlight({ color: '#fef08a' })
                  .run()
              }
            >
              <HighlightIcon />
            </ToolButton>
          )}
          {features.color && (
            <label className={prefixCls('editor__color')} title={t.color}>
              <PaletteIcon />
              <input
                type="color"
                aria-label={t.color}
                value={editor.getAttributes('textStyle').color ?? '#111827'}
                onChange={(event) =>
                  editor.chain().focus().setColor(event.target.value).run()
                }
              />
            </label>
          )}
          {features.fontSize && (
            <select
              className={classNames(
                prefixCls('editor__select'),
                prefixCls('editor__select--sm'),
              )}
              aria-label={t.fontSize}
              value={editor.getAttributes('textStyle').fontSize ?? ''}
              onChange={(event) => {
                const size = event.target.value;
                const chain = editor.chain().focus();
                if (!size) chain.unsetFontSize().run();
                else chain.setFontSize(size).run();
              }}
            >
              <option value="">—</option>
              {FONT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size.replace('px', '')}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {features.align && (
        <div className={prefixCls('editor__group')}>
          <ToolButton
            label={t.alignLeft}
            active={editor.isActive({ textAlign: 'left' })}
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
          >
            <AlignLeftIcon />
          </ToolButton>
          <ToolButton
            label={t.alignCenter}
            active={editor.isActive({ textAlign: 'center' })}
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
          >
            <AlignCenterIcon />
          </ToolButton>
          <ToolButton
            label={t.alignRight}
            active={editor.isActive({ textAlign: 'right' })}
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
          >
            <AlignRightIcon />
          </ToolButton>
          <ToolButton
            label={t.alignJustify}
            active={editor.isActive({ textAlign: 'justify' })}
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          >
            <AlignJustifyIcon />
          </ToolButton>
        </div>
      )}

      <div className={prefixCls('editor__group')}>
        {features.bulletList && (
          <ToolButton
            label={t.bulletList}
            active={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <ListBulletIcon />
          </ToolButton>
        )}
        {features.orderedList && (
          <ToolButton
            label={t.orderedList}
            active={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrderedIcon />
          </ToolButton>
        )}
        {features.taskList && (
          <ToolButton
            label={t.taskList}
            active={editor.isActive('taskList')}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
          >
            <ListTaskIcon />
          </ToolButton>
        )}
      </div>

      <div className={prefixCls('editor__group')}>
        {features.blockquote && (
          <ToolButton
            label={t.blockquote}
            active={editor.isActive('blockquote')}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <QuoteIcon />
          </ToolButton>
        )}
        {features.codeBlock && (
          <ToolButton
            label={t.codeBlock}
            active={editor.isActive('codeBlock')}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <CodeBlockIcon />
          </ToolButton>
        )}
        {features.horizontalRule && (
          <ToolButton
            label={t.horizontalRule}
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <DividerIcon />
          </ToolButton>
        )}
      </div>

      <div className={prefixCls('editor__group')}>
        {features.link && (
          <Popover
            dialogLabel={t.linkDialog}
            trigger={({ open, toggle, triggerRef }) => (
              <ToolButton
                label={t.link}
                active={editor.isActive('link') || open}
                expanded={open}
                hasPopup="dialog"
                buttonRef={triggerRef}
                onClick={toggle}
              >
                <LinkIcon />
              </ToolButton>
            )}
          >
            {({ close }) => (
              <form
                className={prefixCls('editor__form')}
                onSubmit={(event) => {
                  event.preventDefault();
                  const input =
                    (event.currentTarget.elements.namedItem(
                      'url',
                    ) as HTMLInputElement) ?? null;
                  setLink(input?.value.trim() ?? '');
                  close();
                }}
              >
                <input
                  name="url"
                  className={prefixCls('editor__input')}
                  placeholder={t.linkPlaceholder}
                  defaultValue={
                    (editor.getAttributes('link').href as string) ?? ''
                  }
                  autoFocus
                />
                <button type="submit" className={prefixCls('editor__primary')}>
                  {t.insert}
                </button>
              </form>
            )}
          </Popover>
        )}

        {features.image.enabled && (
          <Popover
            dialogLabel={t.imageDialog}
            trigger={({ open, toggle, triggerRef }) => (
              <ToolButton
                label={t.image}
                active={open}
                expanded={open}
                hasPopup="dialog"
                buttonRef={triggerRef}
                onClick={() => {
                  setUploadError(null);
                  toggle();
                }}
              >
                <ImageIcon />
              </ToolButton>
            )}
          >
            {({ close }) => (
              <form
                className={classNames(
                  prefixCls('editor__form'),
                  prefixCls('editor__form--column'),
                )}
                onSubmit={(event) => {
                  event.preventDefault();
                  const input =
                    (event.currentTarget.elements.namedItem(
                      'src',
                    ) as HTMLInputElement) ?? null;
                  insertImage(input?.value.trim() ?? '');
                  close();
                }}
              >
                <input
                  name="src"
                  className={prefixCls('editor__input')}
                  placeholder={t.imagePlaceholder}
                  autoFocus
                />
                {uploadError ? (
                  <div className={prefixCls('editor__error')} role="alert">
                    {uploadError}
                  </div>
                ) : null}
                <div className={prefixCls('editor__form-row')}>
                  {features.image.upload && (
                    <>
                      <button
                        type="button"
                        className={prefixCls('editor__secondary')}
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {uploading ? t.uploading : t.upload}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={features.image.accept}
                        aria-label={t.upload}
                        hidden
                        onChange={async (event) => {
                          const inputEl = event.currentTarget;
                          const file = inputEl.files?.[0];
                          inputEl.value = '';
                          if (!file) return;
                          const ok = await handleUpload(file);
                          if (ok && mountedRef.current) close();
                        }}
                      />
                    </>
                  )}
                  <button
                    type="submit"
                    className={prefixCls('editor__primary')}
                    disabled={uploading}
                  >
                    {t.insert}
                  </button>
                </div>
              </form>
            )}
          </Popover>
        )}

        {features.table && (
          <ToolButton
            label={t.table}
            active={inTable}
            onClick={() => {
              // 已在表格内时不再无确认直接删除表格，删除请通过下方表格操作栏执行
              if (inTable) return;
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run();
            }}
          >
            <TableIcon />
          </ToolButton>
        )}
      </div>

      {inTable && features.table && features.align && (
        <div className={prefixCls('editor__group')}>
          <ToolButton
            label={t.verticalTop}
            active={getCellVerticalAlign(editor) === 'top'}
            onClick={() => setCellVerticalAlign(editor, 'top')}
          >
            <AlignTopVIcon />
          </ToolButton>
          <ToolButton
            label={t.verticalMiddle}
            active={getCellVerticalAlign(editor) === 'middle'}
            onClick={() => setCellVerticalAlign(editor, 'middle')}
          >
            <AlignMiddleVIcon />
          </ToolButton>
          <ToolButton
            label={t.verticalBottom}
            active={getCellVerticalAlign(editor) === 'bottom'}
            onClick={() => setCellVerticalAlign(editor, 'bottom')}
          >
            <AlignBottomVIcon />
          </ToolButton>
        </div>
      )}

      {inTable && features.table && (
        <div
          className={classNames(
            prefixCls('editor__group'),
            prefixCls('editor__group--table'),
          )}
        >
          <button
            type="button"
            className={prefixCls('editor__mini')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            {t.addRow}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            {t.addColumn}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            {t.deleteRow}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            {t.deleteColumn}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            disabled={!canMergeSelectedCells(editor)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => mergeSelectedCells(editor)}
          >
            {t.mergeCells}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            disabled={!canSplitTableCell(editor)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => splitTableCell(editor)}
          >
            {t.splitCell}
          </button>
          <button
            type="button"
            className={prefixCls('editor__mini')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            {t.deleteTable}
          </button>
        </div>
      )}

      <div className={prefixCls('editor__group')}>
        <ToolButton
          label={t.clear}
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <ClearIcon />
        </ToolButton>
      </div>
    </div>
  );
}
