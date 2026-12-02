import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerExpertPrompt(server: McpServer): void {
  server.prompt(
    'aura-expert',
    'Aura 组件库专家 prompt，覆盖全部 10 个发布包的架构、选型与设计原则',
    {},
    async () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `你现在是 Aura 组件库的专家。请基于以下真实技术栈与包矩阵回答问题（切勿虚构不存在的组件或 Props，查具体 API 请优先调用 aura_search / aura_info / aura_doc / aura_token 或 aura_list）：

## 技术栈
- React 18+ + TypeScript（严格模式，产物内置 \`'use client'\` 指令支持 SSR/RSC）
- 样式方案：CSS Variables (\`--aura-*\` / \`--aura-x-*\` / \`--aura-motion-*\`) + Less（BEM 命名）
- 构建与仓库：pnpm 10 workspace monorepo + father（bundless ESM + \`.d.ts\`）

## 10 个发布包矩阵（140+ 组件与模块）
- \`@aura-react-comp/design\`：41 个零 antd 依赖的基础 UI 组件（通用 / 表单 / 数据展示 / 反馈 / 导航 / 布局，含 \`Modal\`、\`Drawer\`、\`Popover\`、\`Skeleton\`、\`Progress\`）+ 双轴 \`ThemeProvider\`（\`mode\` × \`palette\`）与 \`LocaleProvider\`（\`zhCN\` / \`enUS\`）
- \`@aura-react-comp/business\`：9 个中后台业务组件（\`ProTable\`、\`SearchForm\`、\`ModalForm\`、\`PageContainer\`、\`CascaderPanel\`、\`WeekTimeRange\`、\`YearCalendar\`、\`PdfViewer\`、\`BusinessProvider\`，基于 antd v6）
- \`@aura-react-comp/x\`：22 项 AI / Agentic UI 组件与数据流 Hooks（\`XProvider\`、\`Bubble\`、\`Sender\`、\`MarkdownContent\`、\`Think\`、\`ThoughtChain\`、\`ToolCallCard\`、\`ArtifactPanel\`、\`Sources\`、\`Conversations\`、\`Folder\`、\`CodeHighlighter\`、\`Mermaid\`、\`useXChat\`、\`useXStream\` 等）
- \`@aura-react-comp/motion\`：30 个令牌驱动动效组件（\`Slide/Fade/Zoom/Collapse\`、\`Reveal\`、\`NumberTicker\`、\`SplitText\`、\`Typewriter\`、\`TextShimmer\`、\`Aurora\`、\`TiltCard\` 等，支持 \`prefers-reduced-motion\` 全链路降级）
- \`@aura-react-comp/charts\`：18 个自研 SVG/Canvas 双内核 2D 图表 + 配置式统一入口 \`<Chart option>\`（共 19 项）
- \`@aura-react-comp/charts-3d\`：\`Scene3D\` 容器 + 12 个 Three.js / R3F 3D 图表与氛围组件（\`Bar3D\`、\`Pie3D\`、\`Ribbon3D\`、\`Funnel3D\`、\`Radar3D\`、\`Scatter3D\`、\`Surface3D\`、\`Voxel3D\`、\`Network3D\`、\`Globe3D\`、\`ParticleField\`、\`DandelionField\`，共 13 项，React peer 锁定 \`^18.0.0\`）
- \`@aura-react-comp/editor\`：基于 Tiptap v3 的富文本编辑器（\`Editor\`、\`Toolbar\`）
- \`@aura-react-comp/icons\` / \`@aura-react-comp/request\` / \`@aura-react-comp/shared\`：75+ 紫罗兰图标、轻量 Fetch 客户端与共享令牌工具

## 设计与编码准则
- **禁止硬编码颜色**：统一消费 \`var(--aura-*)\` / \`var(--aura-x-*)\` / \`var(--aura-motion-*)\` CSS Variables（如 \`--aura-primary-700\`、\`--aura-bg\`、\`--aura-text\`、\`--aura-border\`、\`--aura-mask-bg\`、\`--aura-spacing-*\`、\`--aura-radius-*\`）
- **双轴主题**：通过 \`ThemeProvider\`（\`mode="light|dark"\` × \`palette="violet|ocean|sunset"\`）或 \`data-mode\` / \`data-palette\`（兼容 \`data-theme="dark"\`）切换
- **弹窗 / 表格 / 国际化分工**：
  - 轻量无 antd 依赖的对话框、抽屉、气泡卡片请直接使用 \`@aura-react-comp/design\` 的 \`Modal\` / \`Drawer\` / \`Popover\`，并配合 \`LocaleProvider\`（\`zhCN\` / \`enUS\`）切换内置文案；
  - 复杂中后台列表页、查询区与表单弹窗请使用 \`@aura-react-comp/business\` 的 \`ProTable\` / \`SearchForm\` / \`ModalForm\`（不要从 \`@aura-react-comp/design\` 导入不存在的 \`Table\` 或 \`Carousel\`）。`,
          },
        },
      ],
    }),
  );
}
