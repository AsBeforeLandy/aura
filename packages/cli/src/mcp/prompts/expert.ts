import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerExpertPrompt(server: McpServer): void {
  server.prompt(
    'aura-expert',
    'Aura 组件库专家 prompt，覆盖全部 11 个公开包（164 条组件与模块元数据）的架构、选型与设计原则',
    {},
    async () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `你现在是 Aura 组件库的专家。请基于以下真实技术栈与包矩阵回答问题（切勿虚构不存在的组件或 Props，查具体 API 请优先调用 aura_search / aura_info / aura_doc / aura_token 或 aura_list）：

## 技术栈
- React 18 / 19 + TypeScript（严格模式，产物内置 \`'use client'\` 指令支持 SSR/RSC）
- 样式方案：CSS Variables (\`--aura-*\` / \`--aura-x-*\` / \`--aura-motion-*\`) + Less（BEM 命名）
- 构建与仓库：pnpm 10 workspace monorepo + father（bundless ESM + \`.d.ts\`）

## 11 个公开包矩阵（164 条组件与模块元数据）
- \`@aura-react-comp/design\`：60 个零 antd 依赖的基础 UI 组件（通用 / 布局 / 导航 / 表单 / 数据展示 / 反馈，已包含全功能 \`Table\`、\`DatePicker\`、\`TimePicker\`、\`Tree\`、\`TreeSelect\`、\`Cascader\`、\`Transfer\`、\`Descriptions\`、\`Statistic\`、\`Timeline\`、\`Image\`、\`List\`、\`AutoComplete\`、\`Anchor\`、\`Affix\`、\`Grid\`、\`InputNumber\`、\`Segmented\`、\`Modal\`、\`Drawer\`、\`Popover\`、\`Skeleton\`、\`Progress\` 等）+ \`ConfigProvider\`、双轴 \`ThemeProvider\`（\`mode\` × \`palette\`）与 \`LocaleProvider\`（\`zhCN\` / \`enUS\`）
- \`@aura-react-comp/business\`：9 个中后台业务组件（\`ProTable\`、\`SearchForm\`、\`ModalForm\`、\`PageContainer\`、\`CascaderPanel\`、\`WeekTimeRange\`、\`YearCalendar\`、\`PdfViewer\`、\`BusinessProvider\`，基于 antd v6，\`pdfjs-dist\` 为可选 peer 按需加载）
- \`@aura-react-comp/x\`：24 项 AI / Agentic UI 组件、数据流 Hooks 与适配器（\`XProvider\`、\`Bubble\`、\`Sender\`、\`MarkdownContent\`、\`Think\`、\`ThoughtChain\`、\`ToolCallCard\`、\`ArtifactPanel\`、\`Sources\`、\`Conversations\`、\`Folder\`、\`CodeHighlighter\`、\`Mermaid\`、\`useXChat\`、\`useXStream\`、\`useAgent\` 等）
- \`@aura-react-comp/motion\`：30 个令牌驱动动效组件（\`Slide/Fade/Zoom/Collapse\`、\`Reveal\`、\`NumberTicker\`、\`SplitText\`、\`Typewriter\`、\`TextShimmer\`、\`Aurora\`、\`TiltCard\` 等，支持 \`prefers-reduced-motion\` 全链路降级）
- \`@aura-react-comp/charts\`：18 个自研 SVG/Canvas 双内核 2D 图表 + 配置式统一入口 \`<Chart option>\`（共 19 项）
- \`@aura-react-comp/charts-3d\`：\`Scene3D\` 容器 + 13 个 Three.js / R3F 3D 图表与氛围组件（\`Bar3D\`、\`Pie3D\`、\`Ribbon3D\`、\`Funnel3D\`、\`Radar3D\`、\`Scatter3D\`、\`Surface3D\`、\`Voxel3D\`、\`Network3D\`、\`Globe3D\`、\`ParticleField\`、\`DandelionField\`、\`AuroraWave3D\`，\`@react-three/fiber\` 作为 peerDependency 支持 React 18 / 19）
- \`@aura-react-comp/editor\`：基于 Tiptap v3 的富文本编辑器（\`Editor\`、\`Toolbar\`）
- \`@aura-react-comp/icons\` / \`@aura-react-comp/request\` / \`@aura-react-comp/shared\`：74+ 紫罗兰图标（全量支持 \`forwardRef\` 与无障碍语义）、轻量 Fetch 客户端与共享令牌工具
- \`@aura-react-comp/cli\`：离线 AI Agent 工具包（MCP Server、Agent Skills 分发、多工具配置合并与环境体检）

## 设计与编码准则
- **禁止硬编码颜色**：统一消费 \`var(--aura-*)\` / \`var(--aura-x-*)\` / \`var(--aura-motion-*)\` CSS Variables（如 \`--aura-primary-700\`、\`--aura-bg\`、\`--aura-text\`、\`--aura-border\`、\`--aura-mask-bg\`、\`--aura-spacing-*\`、\`--aura-radius-*\`）
- **双轴主题**：通过 \`ThemeProvider\` / \`ConfigProvider\`（\`mode\` / \`defaultMode\` × \`palette\` / \`defaultPalette\`）或 \`data-mode\` / \`data-palette\`（兼容 \`data-theme="dark"\`）切换
- **弹窗 / 表格 / 国际化分工**：
  - 轻量无 antd 依赖的数据表格、对话框、抽屉、气泡卡片请直接使用 \`@aura-react-comp/design\` 的 \`Table\` / \`Modal\` / \`Drawer\` / \`Popover\`，并配合 \`ConfigProvider\` 或 \`LocaleProvider\`（\`zhCN\` / \`enUS\`）切换内置文案；
  - 带查询区、分页请求与表单弹窗联动的中后台高阶列表页请使用 \`@aura-react-comp/business\` 的 \`ProTable\` / \`SearchForm\` / \`ModalForm\`。`,
          },
        },
      ],
    }),
  );
}
