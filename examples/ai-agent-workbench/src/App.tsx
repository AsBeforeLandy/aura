import React, { useCallback, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  enUS,
  Flex,
  LocaleProvider,
  Switch,
  Tag,
  ThemeProvider,
  useLocale,
  zhCN,
} from '@aura-react-comp/design';
import type { ThemeMode, ThemePalette } from '@aura-react-comp/design';
import {
  ArtifactPanel,
  Bubble,
  MarkdownContent,
  Sender,
  ToolCallCard,
  useAgent,
  XProvider,
} from '@aura-react-comp/x';
import type {
  AgentMessage,
  AgentStatus,
  AgentToolCallRecord,
  AgentToolDefinition,
  ArtifactType,
  BubbleListItem,
} from '@aura-react-comp/x';
import { DandelionField } from '@aura-react-comp/charts-3d';

interface ArtifactOption {
  key: 'css' | 'html';
  labelZh: string;
  labelEn: string;
  title: string;
  subtitle: string;
  type: ArtifactType;
  language: string;
  filename: string;
  content: string;
}

const PALETTES: readonly { value: ThemePalette; label: string }[] = [
  { value: 'violet', label: 'Violet' },
  { value: 'ocean', label: 'Ocean' },
  { value: 'sunset', label: 'Sunset' },
];

const INITIAL_AGENT_MESSAGES: AgentMessage[] = [
  {
    id: 'msg-1',
    role: 'user',
    status: 'done',
    content: '帮我检查当前双轴主题令牌，并生成一份可直接落地的主题覆盖方案。',
  },
  {
    id: 'msg-2',
    role: 'assistant',
    status: 'streaming',
    content: `已完成当前工作区的 Aura 令牌扫描，建议按以下结构接入：

1. 外层依次包裹 \`ThemeProvider\`、\`LocaleProvider\` 与 \`XProvider\`；
2. 入口文件引入 \`@aura-react-comp/design/style.css\` 与 \`@aura-react-comp/x/style.css\`；
3. 如需写入自定义令牌文件，请先审批下方 \`write_theme_tokens\` 工具调用。

\`\`\`tsx
import { ThemeProvider, LocaleProvider, zhCN } from '@aura-react-comp/design';
import { XProvider, useAgent } from '@aura-react-comp/x';
\`\`\``,
    toolCalls: [
      {
        id: 'init-write-tokens',
        name: 'write_theme_tokens',
        status: 'awaiting-approval',
        arguments: {
          mode: 'light',
          palette: 'violet',
          target: 'src/styles/aura-theme-light-violet.css',
          tokens: ['--aura-primary-700', '--aura-radius-md', '--aura-x-accent'],
        },
      },
    ],
  },
];

function abortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(
      signal.reason ?? new DOMException('Aborted', 'AbortError'),
    );
  }
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function buildThemeCssArtifact(mode: ThemeMode, palette: ThemePalette): string {
  const accentMap: Record<ThemePalette, { light: string; dark: string }> = {
    violet: { light: '#7c3aed', dark: '#c4b5fd' },
    ocean: { light: '#2563eb', dark: '#93c5fd' },
    sunset: { light: '#ea580c', dark: '#fdba74' },
  };
  const anchor = accentMap[palette][mode];

  return `/* 由 Aura AI Agent 生成（${mode} × ${palette}） */
:root {
  --aura-primary-700: ${anchor};
  --aura-radius-md: 10px;
  --aura-x-accent: ${anchor};
}
`;
}

function buildHtmlPreviewArtifact(
  mode: ThemeMode,
  palette: ThemePalette,
): string {
  const bg = mode === 'dark' ? '#0f172a' : '#ffffff';
  const text = mode === 'dark' ? '#f8fafc' : '#0f172a';
  const accent =
    palette === 'ocean'
      ? '#2563eb'
      : palette === 'sunset'
        ? '#ea580c'
        : '#7c3aed';

  return `<!doctype html>
<html lang="zh-CN">
  <body style="margin:0;padding:24px;font-family:system-ui,sans-serif;background:${bg};color:${text};">
    <div style="border:1px solid ${accent};border-radius:12px;padding:18px;">
      <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:${accent};font-weight:700;">
        Aura Artifact Preview · ${mode} × ${palette}
      </div>
      <h2 style="margin:8px 0 6px;font-size:18px;">双轴主题令牌已就绪</h2>
      <p style="margin:0;font-size:14px;opacity:0.82;line-height:1.6;">
        本预览运行在 ArtifactPanel 受限沙箱 iframe 中，展示消费侧应用可直接复用的主题卡片结构。
      </p>
    </div>
  </body>
</html>`;
}

function formatAgentStatus(status: AgentStatus, isZh: boolean): string {
  if (status === 'running') return isZh ? '推理执行中' : 'Running';
  if (status === 'awaiting-approval')
    return isZh ? '等待审批' : 'Awaiting Approval';
  if (status === 'error') return isZh ? '运行异常' : 'Error';
  return isZh ? '空闲就绪' : 'Idle';
}

interface WorkbenchInnerProps {
  mode: ThemeMode;
  palette: ThemePalette;
  onModeChange: (next: ThemeMode) => void;
  onPaletteChange: (next: ThemePalette) => void;
  lang: 'zh' | 'en';
  onLangToggle: () => void;
}

const WorkbenchInner: React.FC<WorkbenchInnerProps> = ({
  mode,
  palette,
  onModeChange,
  onPaletteChange,
  lang,
  onLangToggle,
}) => {
  const auraLocale = useLocale();
  const isZh = auraLocale.locale === 'zh-CN';

  const [inputValue, setInputValue] = useState('');
  const [artifactKey, setArtifactKey] = useState<'css' | 'html'>('css');
  const [showAmbient, setShowAmbient] = useState(false);
  const [gustSignal, setGustSignal] = useState(0);

  const tools = useMemo<AgentToolDefinition[]>(
    () => [
      {
        name: 'scan_theme_tokens',
        description: '只读扫描当前双轴主题令牌（自动执行）',
        execute: async (args, { signal }) => {
          await abortableDelay(360, signal);
          return {
            mode: String(args.mode ?? mode),
            palette: String(args.palette ?? palette),
            tokenCount: 42,
            status: 'ready',
          };
        },
      },
      {
        name: 'write_theme_tokens',
        description: '写入自定义主题覆写令牌文件（需人工审批）',
        requiresApproval: true,
        execute: async (args, { signal }) => {
          await abortableDelay(520, signal);
          const targetMode = String(args.mode ?? mode);
          const targetPalette = String(args.palette ?? palette);
          return {
            written: true,
            file: String(
              args.target ?? `aura-theme-${targetMode}-${targetPalette}.css`,
            ),
            mode: targetMode,
            palette: targetPalette,
            locale: auraLocale.locale,
          };
        },
      },
    ],
    [auraLocale.locale, mode, palette],
  );

  const {
    messages,
    status,
    loading,
    pendingApprovals,
    send,
    approveToolCall,
    rejectToolCall,
    stop,
    reset,
  } = useAgent({
    tools,
    maxSteps: 6,
    initialMessages: INITIAL_AGENT_MESSAGES,
    onModelStep: async ({
      messages: history,
      step,
      signal,
      emitReasoning,
      emitText,
      emitToolCall,
    }) => {
      const lastUser = [...history].reverse().find((m) => m.role === 'user');
      const lastAssistant = history[history.length - 1];
      const existingCalls = lastAssistant?.toolCalls ?? [];
      const userPrompt = lastUser?.content ?? '';

      // 场景 A：初始消息审批完成后的自动续跑（仅有 write_theme_tokens 记录）
      if (
        existingCalls.length === 1 &&
        existingCalls[0]?.id === 'init-write-tokens'
      ) {
        const initCall = existingCalls[0];
        await abortableDelay(240, signal);
        if (initCall.status === 'success') {
          emitText(
            isZh
              ? `\n\n> 已通过审批并写入 \`aura-theme-${mode}-${palette}.css\`，可在右侧 **ArtifactPanel** 查看与下载。`
              : `\n\n> Approved and wrote \`aura-theme-${mode}-${palette}.css\`. Inspect or download it in **ArtifactPanel**.`,
          );
        } else {
          emitText(
            isZh
              ? `\n\n> 已记录拒绝原因（${initCall.error ?? '未执行'}），保持本地主题文件不变。`
              : `\n\n> Rejection recorded (${initCall.error ?? 'skipped'}). Local theme files were not modified.`,
          );
        }
        return;
      }

      // 场景 B：用户发起的新对话，走完整多步工具闭环
      if (step === 1) {
        emitReasoning(
          isZh
            ? `分析请求“${userPrompt}”，先自动扫描 ${mode} × ${palette} 主题令牌。`
            : `Analyzing "${userPrompt}" and scanning ${mode} × ${palette} tokens.`,
        );
        await abortableDelay(260, signal);
        emitToolCall({
          name: 'scan_theme_tokens',
          arguments: { mode, palette, locale: auraLocale.locale },
        });
        return;
      }

      if (step === 2) {
        await abortableDelay(280, signal);
        const target = `src/styles/aura-theme-${mode}-${palette}.css`;
        emitText(
          isZh
            ? `已收到你的请求：**“${userPrompt}”**，并完成 \`${mode} × ${palette}\` 令牌扫描。\n\n如需落地覆盖文件，请审批下方 \`write_theme_tokens\` 工具调用：`
            : `Received **"${userPrompt}"** and scanned \`${mode} × ${palette}\` tokens.\n\nPlease approve the pending \`write_theme_tokens\` tool call below:`,
        );
        emitToolCall({
          name: 'write_theme_tokens',
          arguments: {
            mode,
            palette,
            target,
            tokens: [
              '--aura-primary-700',
              '--aura-radius-md',
              '--aura-x-accent',
            ],
          },
        });
        return;
      }

      const writeCall = [...existingCalls]
        .reverse()
        .find((item) => item.name === 'write_theme_tokens');
      await abortableDelay(220, signal);
      if (writeCall?.status === 'success') {
        emitText(
          isZh
            ? `\n\n✅ 审批通过，主题覆写文件已写入，右侧 **ArtifactPanel** 已同步当前 \`${mode} × ${palette}\` 预览。`
            : `\n\n✅ Approved and written. Check **ArtifactPanel** for the \`${mode} × ${palette}\` output.`,
        );
      } else {
        emitText(
          isZh
            ? `\n\nℹ️ 工具写入已取消（${writeCall?.error ?? '用户拒绝'}），仅保留只读预览。`
            : `\n\nℹ️ Write cancelled (${writeCall?.error ?? 'rejected by user'}). Keeping read-only preview.`,
        );
      }
    },
  });

  const artifacts = useMemo<readonly ArtifactOption[]>(
    () => [
      {
        key: 'css',
        labelZh: '令牌 CSS',
        labelEn: 'Tokens CSS',
        title: 'aura-theme.css',
        subtitle: `${mode} × ${palette} · Design Tokens`,
        type: 'code',
        language: 'css',
        filename: `aura-theme-${mode}-${palette}.css`,
        content: buildThemeCssArtifact(mode, palette),
      },
      {
        key: 'html',
        labelZh: '沙箱 HTML 预览',
        labelEn: 'HTML Sandbox',
        title: 'theme-card.html',
        subtitle: isZh ? '受限 iframe 实时渲染' : 'Sandboxed iframe preview',
        type: 'html',
        language: 'html',
        filename: 'theme-card.html',
        content: buildHtmlPreviewArtifact(mode, palette),
      },
    ],
    [mode, palette, isZh],
  );

  const activeArtifact =
    artifacts.find((item) => item.key === artifactKey) ?? artifacts[0];

  const handleSubmit = useCallback(
    (content: string) => {
      setInputValue('');
      send(content);
    },
    [send],
  );

  const allToolCalls = useMemo<AgentToolCallRecord[]>(() => {
    const list: AgentToolCallRecord[] = [];
    for (const msg of messages) {
      if (msg.toolCalls) list.push(...msg.toolCalls);
    }
    return list;
  }, [messages]);

  const bubbleItems = useMemo<BubbleListItem[]>(
    () =>
      messages.map((item) => ({
        key: item.id,
        role: item.role,
        content:
          item.content ||
          (item.status === 'loading'
            ? isZh
              ? '正在分析并调用工具…'
              : 'Analyzing and running tools…'
            : ''),
        loading: item.status === 'loading',
        header:
          item.role === 'user' ? (isZh ? '开发者' : 'Developer') : 'Aura Agent',
        contentRender:
          item.role === 'assistant'
            ? (text: string) => <MarkdownContent>{text}</MarkdownContent>
            : undefined,
      })),
    [messages, isZh],
  );

  return (
    <div
      className="workbench-shell"
      data-mode={mode}
      data-palette={palette}
      data-theme={mode}
    >
      {showAmbient ? (
        <div className="workbench-ambient" aria-hidden="true">
          <DandelionField
            height={780}
            count={140}
            windStrength={0.9}
            gustSignal={gustSignal}
            interactive={false}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      ) : null}

      <div className="workbench-content">
        <Flex direction="column" gap="md">
          {/* 顶部导航与双轴主题 / 语言 / 3D 氛围控制栏 */}
          <Card variant="outlined" size="md">
            <Card.Body>
              <Flex justify="between" align="center" wrap="wrap" gap="md">
                <Flex align="center" gap="sm" wrap="wrap">
                  <strong
                    style={{
                      fontSize: 'var(--aura-font-size-xl)',
                      color: 'var(--aura-text)',
                    }}
                  >
                    {isZh ? 'Aura AI Agent 工作台' : 'Aura AI Agent Workbench'}
                  </strong>
                  <Tag variant="primary" size="sm">
                    {mode} × {palette}
                  </Tag>
                  <Badge
                    status={
                      status === 'running'
                        ? 'processing'
                        : status === 'awaiting-approval'
                          ? 'warning'
                          : status === 'error'
                            ? 'error'
                            : 'success'
                    }
                    text={
                      isZh
                        ? `Agent：${formatAgentStatus(status, true)}`
                        : `Agent: ${formatAgentStatus(status, false)}`
                    }
                  />
                  {pendingApprovals.length > 0 ? (
                    <Tag variant="warning" size="sm">
                      {isZh
                        ? `待审批 ${pendingApprovals.length}`
                        : `Pending ${pendingApprovals.length}`}
                    </Tag>
                  ) : null}
                </Flex>

                <Flex align="center" gap="sm" wrap="wrap">
                  <Button
                    size="sm"
                    variant="default"
                    aria-label={isZh ? '切换明暗模式' : 'Toggle color mode'}
                    onClick={() =>
                      onModeChange(mode === 'light' ? 'dark' : 'light')
                    }
                  >
                    {mode === 'light'
                      ? isZh
                        ? '切换暗色'
                        : 'Dark Mode'
                      : isZh
                        ? '切换亮色'
                        : 'Light Mode'}
                  </Button>

                  {PALETTES.map((item) => (
                    <Button
                      key={item.value}
                      size="sm"
                      variant={palette === item.value ? 'primary' : 'default'}
                      aria-pressed={palette === item.value}
                      onClick={() => onPaletteChange(item.value)}
                    >
                      {item.label}
                    </Button>
                  ))}

                  <Button
                    size="sm"
                    variant="dashed"
                    aria-label="Toggle Locale"
                    onClick={onLangToggle}
                  >
                    {lang === 'zh' ? 'EN' : '中文'}
                  </Button>

                  <Flex align="center" gap="sm">
                    <span
                      style={{
                        fontSize: 'var(--aura-font-size-xs)',
                        color: 'var(--aura-text-secondary)',
                      }}
                    >
                      {isZh ? '3D 蒲公英背景' : '3D Dandelion'}
                    </span>
                    <Switch
                      size="sm"
                      checked={showAmbient}
                      aria-label={
                        isZh
                          ? '切换 DandelionField 3D 氛围背景'
                          : 'Toggle DandelionField 3D ambient background'
                      }
                      onChange={setShowAmbient}
                    />
                    {showAmbient ? (
                      <Button
                        size="sm"
                        variant="link"
                        onClick={() => setGustSignal((v) => v + 1)}
                      >
                        {isZh ? '吹起微风' : 'Wind Gust'}
                      </Button>
                    ) : null}
                  </Flex>
                </Flex>
              </Flex>
            </Card.Body>
          </Card>

          {/* 主工作区：左侧 useAgent 对话流 + 工具审批，右侧 Artifact 预览 */}
          <div className="workbench-grid">
            <Flex direction="column" gap="md">
              <Card variant="outlined" size="md">
                <Card.Header>
                  <Flex
                    justify="between"
                    align="center"
                    style={{ width: '100%' }}
                  >
                    <Card.Title>
                      {isZh ? '对话与工具调用审批' : 'Conversation & Tool Call'}
                    </Card.Title>
                    <Flex align="center" gap="sm">
                      <Tag variant="info" size="sm">
                        useAgent · @aura-react-comp/x
                      </Tag>
                      <Button size="sm" variant="link" onClick={reset}>
                        {isZh ? '重置会话' : 'Reset'}
                      </Button>
                    </Flex>
                  </Flex>
                </Card.Header>
                <Card.Body>
                  <Flex direction="column" gap="md">
                    <Bubble.List
                      items={bubbleItems}
                      autoScroll
                      style={{ maxHeight: '320px', overflowY: 'auto' }}
                    />

                    {allToolCalls.map((call) => (
                      <ToolCallCard
                        key={call.id}
                        name={call.name}
                        title={
                          call.name === 'write_theme_tokens'
                            ? isZh
                              ? '写入双轴主题覆写令牌'
                              : 'Write Dual-Axis Theme Tokens'
                            : isZh
                              ? '扫描双轴主题令牌'
                              : 'Scan Dual-Axis Theme Tokens'
                        }
                        status={call.status}
                        defaultExpanded={call.status === 'awaiting-approval'}
                        duration={call.duration}
                        args={call.arguments}
                        result={call.result}
                        error={call.error}
                        approveText={
                          isZh ? '允许执行' : auraLocale.common.okText
                        }
                        rejectText={
                          isZh ? '拒绝' : auraLocale.common.cancelText
                        }
                        onApprove={
                          call.status === 'awaiting-approval'
                            ? () => void approveToolCall(call.id)
                            : undefined
                        }
                        onReject={
                          call.status === 'awaiting-approval'
                            ? () =>
                                rejectToolCall(
                                  call.id,
                                  isZh
                                    ? '操作已被审批人拒绝：未写入本地主题令牌文件。'
                                    : 'Rejected by reviewer: theme token file was not written.',
                                )
                            : undefined
                        }
                      />
                    ))}

                    <Sender
                      value={inputValue}
                      onChange={setInputValue}
                      onSubmit={handleSubmit}
                      onCancel={stop}
                      loading={loading}
                      placeholder={
                        isZh
                          ? '输入指令体验 useAgent 多步工具与审批闭环，Enter 发送'
                          : 'Ask Aura Agent anything. Press Enter to send.'
                      }
                      footer={
                        <span
                          style={{
                            fontSize: 'var(--aura-font-size-xs)',
                            color: 'var(--aura-text-tertiary)',
                          }}
                        >
                          {isZh
                            ? '由 useAgent 真实驱动 · 消费 var(--aura-*) 令牌 · skipLibCheck: false 严格校验'
                            : 'Driven by useAgent · var(--aura-*) tokens · verified with skipLibCheck: false'}
                        </span>
                      }
                    />
                  </Flex>
                </Card.Body>
              </Card>
            </Flex>

            <Flex direction="column" gap="md">
              <Flex gap="sm" align="center" wrap="wrap">
                {artifacts.map((item) => (
                  <Button
                    key={item.key}
                    size="sm"
                    variant={artifactKey === item.key ? 'primary' : 'default'}
                    aria-pressed={artifactKey === item.key}
                    onClick={() => setArtifactKey(item.key)}
                  >
                    {isZh ? item.labelZh : item.labelEn}
                  </Button>
                ))}
              </Flex>

              <ArtifactPanel
                key={`${activeArtifact.key}-${mode}-${palette}`}
                title={activeArtifact.title}
                subtitle={activeArtifact.subtitle}
                type={activeArtifact.type}
                language={activeArtifact.language}
                content={activeArtifact.content}
                copyable
                downloadable
                filename={activeArtifact.filename}
              />
            </Flex>
          </div>
        </Flex>
      </div>
    </div>
  );
};

export default function App() {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [palette, setPalette] = useState<ThemePalette>('violet');
  const [lang, setLang] = useState<'zh' | 'en'>('zh');

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, []);

  return (
    <ThemeProvider mode={mode} palette={palette}>
      <LocaleProvider locale={lang === 'zh' ? zhCN : enUS}>
        <XProvider dark={mode === 'dark'}>
          <WorkbenchInner
            mode={mode}
            palette={palette}
            onModeChange={setMode}
            onPaletteChange={setPalette}
            lang={lang}
            onLangToggle={handleToggleLang}
          />
        </XProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
