# Aura AI Agent 工作台 — 官方消费侧 Starter 样板

本目录是一个**独立于 Monorepo Workspace 之外**的 Vite + React 18 + TypeScript 官方消费侧样板工程（刻意不加入 `pnpm-workspace.yaml`），用于模拟外部业务项目直接从 npm 消费已发布的 `@aura-react-comp/*` 包。

## 样板亮点

- **零 AntD 依赖**：`@aura-react-comp/design` 与 `@aura-react-comp/x` 均不依赖 `antd`，独立安装即可全功能运行，无额外框架包袱。
- **全链路真实消费**：完整串联 `ThemeProvider`（双轴 `data-mode` × `data-palette`）+ `LocaleProvider`（`zhCN` / `enUS`）+ `XProvider` + `Bubble.List` + `MarkdownContent` + `ToolCallCard`（支持人工审批交互）+ `ArtifactPanel`（源码 / 受限 HTML 沙箱预览切换）+ `Sender` + `DandelionField`（可选 3D 蒲公英氛围背景）。
- **零硬编码设计令牌**：页面布局、边框与过渡动画全部消费 `var(--aura-*)` CSS Variables，实时响应亮/暗模式与 `violet` / `ocean` / `sunset` 色板切换。
- **严格声明校验（`skipLibCheck: false`）**：`tsconfig.json` 显式关闭 `skipLibCheck`，在消费侧严格验证 Aura 发布包 `.d.ts` 类型声明文件的完整性与零报错。

---

## 3 分钟快速启动

> 环境要求：Node.js ≥ 20.19（推荐 Node 24）。

```bash
# 1. 进入独立样板目录
cd examples/ai-agent-workbench

# 2. 安装依赖（任选其一，示例直接从 npm 安装已发布包）
pnpm install
# 或 yarn install / npm install

# 3. 执行严格类型检查（skipLibCheck: false）
pnpm typecheck

# 4. 启动本地开发服务器
pnpm dev

# 5. 构建生产产物
pnpm build
```

---

## AI Agent 一键接入（`@aura-react-comp/cli`）

在你的外部消费项目中，可以直接通过 `@aura-react-comp/cli` 为 Claude Code、OpenAI Codex、Google Antigravity、WorkBuddy、ZCode、Qoder、Trae、Cursor、Windsurf 一键注入离线 Skills、MCP Server 与 `AGENTS.md` 规范：

```bash
# 1. 预演探测本机已安装的 AI Agent 工具（不修改文件）
npx -y @aura-react-comp/cli init --dry-run

# 2. 一键完成 Skills 安装 + MCP 配置安全合并 + AGENTS.md 规范注入
npx -y @aura-react-comp/cli init \
  --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 3. 体检确认全部工具就绪状态
npx -y @aura-react-comp/cli doctor
```

更多文档请参阅 [Aura 在线文档站](https://asbeforelandy.github.io/aura) 与 [AI 智能协同指南](https://asbeforelandy.github.io/aura/guide/ai)。
