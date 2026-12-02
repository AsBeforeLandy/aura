import React, { useState } from 'react';
import {
  Attachments,
  Sender,
  type AttachmentItem,
  type SenderMentionItem,
  type SenderSlashCommand,
} from '@aura-react-comp/x';

const SLASH_COMMANDS: SenderSlashCommand[] = [
  {
    key: 'review',
    command: '/review',
    label: '代码审查',
    description: '审查选中的代码片段并指出潜在风险与优化建议',
    icon: '🔍',
  },
  {
    key: 'summarize',
    command: '/summarize',
    label: '总结提炼',
    description: '提炼上下文核心要点与待办清单',
    icon: '📝',
  },
  {
    key: 'test',
    command: '/test',
    label: '生成单测',
    description: '按正常 / 边界 / 异常维度生成 Vitest 测试用例',
    icon: '🧪',
  },
  {
    key: 'deploy',
    command: '/deploy',
    label: '发布变更（暂不可用）',
    description: '当前环境未开放自动发布权限',
    icon: '🚀',
    disabled: true,
  },
];

const MENTION_ITEMS: SenderMentionItem[] = [
  {
    key: 'sender-tsx',
    label: 'sender/index.tsx',
    type: 'file',
    description: '对话输入框核心组件实现',
    icon: '📄',
  },
  {
    key: 'adapters-ts',
    label: 'adapters/index.ts',
    type: 'file',
    description: 'OpenAI / Anthropic / Vercel AI 流式适配器',
    icon: '🔌',
  },
  {
    key: 'standards-md',
    label: '编码规范.md',
    type: 'doc',
    description: '组件库编码规范与性能基线',
    icon: '📚',
  },
];

/** 演示 `/` 斜杠命令面板、`@` 上下文引用胶囊与剪贴板粘贴文件。 */
export default () => {
  const [value, setValue] = useState('');
  const [selectedMentions, setSelectedMentions] = useState<SenderMentionItem[]>(
    [MENTION_ITEMS[0]],
  );
  const [files, setFiles] = useState<AttachmentItem[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxWidth: 640,
        paddingTop: 180,
      }}
    >
      <Sender
        value={value}
        onChange={setValue}
        placeholder="输入 / 呼出命令面板，输入 @ 引用上下文，或直接粘贴截图/文件"
        slashCommands={SLASH_COMMANDS}
        onSelectCommand={(cmd) => {
          setLogs((prev) => [...prev, `选中命令：${cmd.command}`]);
        }}
        mentions={MENTION_ITEMS}
        selectedMentions={selectedMentions}
        onMentionsChange={setSelectedMentions}
        onSelectMention={(item) => {
          setLogs((prev) => [...prev, `引用上下文：@${item.label}`]);
        }}
        onPasteFiles={(pastedFiles) => {
          const nextItems: AttachmentItem[] = pastedFiles.map((file, idx) => ({
            id: `${Date.now()}-${idx}`,
            name: file.name || `粘贴文件-${idx + 1}`,
            size: file.size,
            status: 'done',
          }));
          setFiles((prev) => [...prev, ...nextItems]);
          setLogs((prev) => [
            ...prev,
            `粘贴文件：${pastedFiles.map((f) => f.name).join('、')}`,
          ]);
        }}
        header={
          files.length > 0 ? (
            <Attachments
              items={files}
              overflow="scrollX"
              onRemove={(item) =>
                setFiles((prev) => prev.filter((cur) => cur.id !== item.id))
              }
            />
          ) : undefined
        }
        onSubmit={(content) => {
          const refs =
            selectedMentions.map((m) => `@${m.label}`).join(' ') || '无引用';
          setLogs((prev) => [...prev, `提交：${content}（上下文：${refs}）`]);
          setValue('');
        }}
        footer={
          <span>
            提示：键入 <code>/</code> 切换命令，键入 <code>@</code> 引用文件，
            支持 ↑↓ / Enter / Esc
          </span>
        }
      />

      {logs.length > 0 ? (
        <ul
          style={{
            margin: 0,
            paddingLeft: 20,
            fontSize: 'var(--aura-font-size-xs)',
            color: 'var(--aura-text-secondary)',
          }}
        >
          {logs.map((entry, idx) => (
            <li key={idx}>{entry}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
