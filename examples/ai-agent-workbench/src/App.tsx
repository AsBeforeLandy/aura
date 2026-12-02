import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  XProvider,
} from '@aura-react-comp/x';
import type {
  ArtifactType,
  BubbleListItem,
  ToolCallStatus,
} from '@aura-react-comp/x';
import { DandelionField } from '@aura-react-comp/charts-3d';

interface ChatRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  loading?: boolean;
}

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

const INITIAL_MESSAGES: readonly ChatRecord[] = [
  {
    id: 'msg-1',
    role: 'user',
    content: '帮我检查当前双轴主题令牌，并生成一份可直接落地的主题覆盖方案。',
  },
  {
    id: 'msg-2',
    role: 'assistant',
    content: `已完成当前工作区的 Aura 令牌扫描，建议按以下结构接入：

1. 外层依次包裹 \`ThemeProvider\`、\`LocaleProvider\` 与 \`XProvider\`；
2. 入口文件引入 \`@aura-react-comp/design/style.css\` 与 \`@aura-react-comp/x/style.css\`；
3. 如需写入自定义令牌文件，请先审批下方 \`write_theme_tokens\` 工具调用。

\`\`\`tsx
import { ThemeProvider, LocaleProvider, zhCN } from '@aura-react-comp/design';
import { XProvider } from '@aura-react-comp/x';
\`\`\``,
  },
];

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

  const [messages, setMessages] = useState<ChatRecord[]>(() => [
    ...INITIAL_MESSAGES,
  ]);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);

  const [toolStatus, setToolStatus] =
    useState<ToolCallStatus>('awaiting-approval');
  const [toolResult, setToolResult] = useState<unknown>(undefined);
  const [toolError, setToolError] = useState<string | undefined>(undefined);
  const [toolDuration, setToolDuration] = useState<number | undefined>(
    undefined,
  );

  const [artifactKey, setArtifactKey] = useState<'css' | 'html'>('css');
  const [showAmbient, setShowAmbient] = useState(false);
  const [gustSignal, setGustSignal] = useState(0);

  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      if (toolTimerRef.current) clearTimeout(toolTimerRef.current);
    };
  }, []);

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
      const userId = `u-${Date.now()}`;
      const assistantId = `a-${Date.now() + 1}`;

      setInputValue('');
      setSending(true);
      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', content },
        { id: assistantId, role: 'assistant', content: '', loading: true },
      ]);

      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      replyTimerRef.current = setTimeout(() => {
        const replyMarkdown = isZh
          ? `已收到你的请求：**“${content}”**。

当前运行在 \`${mode} × ${palette}\` 主题与 \`${auraLocale.locale}\` 语言环境，你可以：

- 点击下方 **ToolCallCard** 完成工具调用审批；
- 在右侧 **ArtifactPanel** 切换查看 CSS 源码或 HTML 沙箱预览。`
          : `Received your prompt: **"${content}"**.

Active theme is \`${mode} × ${palette}\` with locale \`${auraLocale.locale}\`. You can approve the pending **ToolCallCard** below or inspect the generated code in **ArtifactPanel**.`;

        setMessages((prev) =>
          prev.map((item) =>
            item.id === assistantId
              ? { ...item, content: replyMarkdown, loading: false }
              : item,
          ),
        );
        setSending(false);
        replyTimerRef.current = null;
      }, 650);
    },
    [auraLocale.locale, isZh, mode, palette],
  );

  const handleCancelSend = useCallback(() => {
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setSending(false);
    setMessages((prev) =>
      prev.map((item) =>
        item.loading
          ? {
              ...item,
              loading: false,
              content: isZh
                ? '_已手动中断本次生成。_'
                : '_Generation stopped by user._',
            }
          : item,
      ),
    );
  }, [isZh]);

  const handleApproveTool = useCallback(() => {
    setToolStatus('running');
    setToolError(undefined);
    if (toolTimerRef.current) clearTimeout(toolTimerRef.current);
    toolTimerRef.current = setTimeout(() => {
      setToolStatus('success');
      setToolDuration(428);
      setToolResult({
        written: true,
        file: `aura-theme-${mode}-${palette}.css`,
        mode,
        palette,
        locale: auraLocale.locale,
      });
      toolTimerRef.current = null;
    }, 600);
  }, [auraLocale.locale, mode, palette]);

  const handleRejectTool = useCallback(() => {
    if (toolTimerRef.current) {
      clearTimeout(toolTimerRef.current);
      toolTimerRef.current = null;
    }
    setToolStatus('error');
    setToolResult(undefined);
    setToolDuration(undefined);
    setToolError(
      isZh
        ? '操作已被审批人拒绝：未写入本地主题令牌文件。'
        : 'Rejected by reviewer: theme token file was not written.',
    );
  }, [isZh]);

  const handleResetTool = useCallback(() => {
    setToolStatus('awaiting-approval');
    setToolResult(undefined);
    setToolError(undefined);
    setToolDuration(undefined);
  }, []);

  const bubbleItems = useMemo<BubbleListItem[]>(
    () =>
      messages.map((item) => ({
        key: item.id,
        role: item.role,
        content: item.content,
        loading: item.loading,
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
                    status="processing"
                    text={
                      isZh
                        ? `语言：${auraLocale.locale}`
                        : `Locale: ${auraLocale.locale}`
                    }
                  />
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

          {/* 主工作区：左侧对话流 + MCP 工具审批，右侧 Artifact 预览 */}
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
                    <Tag variant="info" size="sm">
                      @aura-react-comp/x
                    </Tag>
                  </Flex>
                </Card.Header>
                <Card.Body>
                  <Flex direction="column" gap="md">
                    <Bubble.List
                      items={bubbleItems}
                      autoScroll
                      style={{ maxHeight: '340px', overflowY: 'auto' }}
                    />

                    <ToolCallCard
                      name="write_theme_tokens"
                      title={
                        isZh
                          ? '写入双轴主题覆写令牌'
                          : 'Write Dual-Axis Theme Tokens'
                      }
                      status={toolStatus}
                      defaultExpanded
                      duration={toolDuration}
                      args={{
                        mode,
                        palette,
                        target: `src/styles/aura-theme-${mode}-${palette}.css`,
                        tokens: [
                          '--aura-primary-700',
                          '--aura-radius-md',
                          '--aura-x-accent',
                        ],
                      }}
                      result={toolResult}
                      error={toolError}
                      approveText={isZh ? '允许执行' : auraLocale.common.okText}
                      rejectText={isZh ? '拒绝' : auraLocale.common.cancelText}
                      onApprove={handleApproveTool}
                      onReject={handleRejectTool}
                      extra={
                        toolStatus !== 'awaiting-approval' ? (
                          <Button
                            size="sm"
                            variant="link"
                            onClick={handleResetTool}
                          >
                            {isZh ? '重置审批' : 'Reset'}
                          </Button>
                        ) : undefined
                      }
                    />

                    <Sender
                      value={inputValue}
                      onChange={setInputValue}
                      onSubmit={handleSubmit}
                      onCancel={handleCancelSend}
                      loading={sending}
                      placeholder={
                        isZh
                          ? '输入指令体验 Aura AI 工作台，Enter 发送，Shift + Enter 换行'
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
                            ? '全部组件均消费 var(--aura-*) 令牌 · skipLibCheck: false 严格校验'
                            : 'Powered by var(--aura-*) tokens · verified with skipLibCheck: false'}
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
