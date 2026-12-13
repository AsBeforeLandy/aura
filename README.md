<div align="center">
  <img src="public/logo.svg" alt="Aura" width="120" />

# Aura

基于 React 18 的现代化组件库，为构建优雅的用户界面而生。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/AsBeforeLandy/aura/blob/master/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/AsBeforeLandy/aura/pulls)
[![GitHub stars](https://img.shields.io/github/stars/AsBeforeLandy/aura.svg)](https://github.com/AsBeforeLandy/aura/stargazers)

[快速开始](#安装) · [在线文档](https://asbeforelandy.github.io/aura) · [1.0 升级指南](docs/guide/migration-v1.md) · [更新日志](docs/changelog.md) · [GitHub](https://github.com/AsBeforeLandy/aura) · [English](#english)

  <img src="https://img.shields.io/badge/react-18%20%7C%2019-61dafb.svg" alt="React 18 | 19" />
  <img src="https://img.shields.io/badge/typescript-6+-3178c6.svg" alt="TypeScript 6+" />
</div>

---

## 特性

- **💎 优雅设计** — Violet / Ocean / Sunset 三套色板 × 明暗双轴主题，CSS Variables 驱动，支持全局与 `scoped` 局部隔离切换
- **🧩 60 个基础组件 + i18n** — 覆盖通用、布局、导航、表单、表单高级、数据展示、反馈七大分类，内置 `LocaleProvider`（中/英语言包）与 `ConfigProvider`
- **🔒 TypeScript 优先** — 完整类型定义与 1.0 公共 API 冻结契约，所有 Props 均有详细 JSDoc 注释
- **⚡ React 18 & 19 全包兼容** — 全仓 11 个公开包（含 `@aura-react-comp/charts-3d` 适配 `@react-three/fiber` v8/v9）均通过 React 18 & 19 双版本构建与单测矩阵验证
- **♿ 无障碍** — 静态 25 条 `eslint-plugin-jsx-a11y` 硬门禁 + 运行期 `jest-axe` 60/60 全量基线检测，支持 `aria-*` 属性与键盘导航
- **🤖 AI Agent 原生** — 内置离线 MCP Server（9 工具 + 5 Resources + 2 Prompts，覆盖全 11 公开包 164 条元数据）、9 命令 CLI 与标准 `SKILL.md`，一键适配 Claude Code / Codex / Antigravity / WorkBuddy / ZCode / Qoder / Trae / Cursor / Windsurf
- **🧱 业务组件** — `@aura-react-comp/business` 提供 9 个中后台高频业务组件（`pdfjs-dist` 为可选 `peerDependency` 按需加载）
- **💬 AI 对话组件** — `@aura-react-comp/x` 独立轻量零多余 UI 库强依赖，提供 24 项 Agentic UI 原子组件、`useAgent` / `useXChat` / `useXStream` 数据流 Hooks 与主流 AI SDK 适配器
- **✨ 动效组件** — `@aura-react-comp/motion` 提供 30 个令牌驱动、全量支持 `prefers-reduced-motion` 降级的场景化动画组件
- **📊 2D / 3D 图表库** — `@aura-react-comp/charts`（18 个自研 SVG/Canvas 图表）与 `@aura-react-comp/charts-3d`（15 项：`Scene3D`、`Tooltip3D` 与 13 个 Three.js / R3F 3D 图表、地球、网络、极光与氛围组件）
- **✍️ 富文本编辑器** — `@aura-react-comp/editor` 基于 Tiptap v3 / ProseMirror 封装，功能开关同时作用于扩展注册与工具栏，内置中英国际化与暗色模式适配
- **🛡️ 生产级工程防线** — `pnpm 10` + Node 24、9 步 `pnpm verify` 门禁、175+ 测试文件 / 2,400+ 用例（语句覆盖率 89%+）、14 条 Playwright 浏览器与 WebGL 冒烟、消费侧 Starter `.tgz` 真实构建与全 11 包 React 19 兼容矩阵 CI

## 兼容环境

| 浏览器  | 版本 |
| ------- | ---- |
| Chrome  | 80+  |
| Firefox | 80+  |
| Safari  | 14+  |
| Edge    | 80+  |

## 安装

```bash
# pnpm（推荐）
pnpm add @aura-react-comp/design

# yarn
yarn add @aura-react-comp/design

# npm
npm install @aura-react-comp/design
```

## 使用

```tsx
import { Button, Space } from '@aura-react-comp/design';
import '@aura-react-comp/design/style.css';

const App = () => (
  <Space>
    <Button variant="primary">开始使用</Button>
    <Button variant="outline">了解更多</Button>
  </Space>
);
```

> `@aura-react-comp/design/style.css` 导出的是主题令牌（`--aura-*` CSS 变量）。引入 `@aura-react-comp/design` 时其入口已自动引入该文件，
> 这一行仅在你需要手动控制样式加载顺序时才需显式书写。请勿使用 `@aura-react-comp/design/src/...` 或
> `@aura-react-comp/design/dist/...` 之类的路径——发布包只包含 `esm/` 产物。

### 主题切换

```tsx
import { ThemeProvider, useTheme } from '@aura-react-comp/design';

const App = () => (
  <ThemeProvider defaultTheme="light">
    <Content />
  </ThemeProvider>
);
```

## 组件一览

| 分类         | 组件                                                                                                                                                                                                                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **通用**     | Button、Typography、Space、Divider                                                                                                                                                                                                                                                                        |
| **表单**     | Input、Textarea、Select、Checkbox、Radio、Switch                                                                                                                                                                                                                                                          |
| **数据展示** | Tag、Badge、Avatar、Tooltip、Popover、Card、Collapse、Tabs、Empty                                                                                                                                                                                                                                         |
| **反馈**     | Alert、Spin、Message、Notification、Result、Popconfirm、Modal、Drawer、Skeleton、Progress                                                                                                                                                                                                                 |
| **导航**     | Menu、Breadcrumb、Pagination、Steps、Dropdown                                                                                                                                                                                                                                                             |
| **表单高级** | Slider、Rate、Upload、Form                                                                                                                                                                                                                                                                                |
| **布局**     | Layout、Flex、Scrollbar                                                                                                                                                                                                                                                                                   |
| **业务**     | PageContainer、SearchForm、ProTable、ModalForm、CascaderPanel、WeekTimeRange、YearCalendar、PdfViewer、BusinessProvider（基于 `antd v6`，`pdfjs-dist` 为可选 peer）                                                                                                                                       |
| **AI 对话**  | XProvider、Bubble、Sender、Attachments、FileCard、MarkdownContent、Welcome、Prompts、Suggestion、Think、ThoughtChain、ToolCallCard、ArtifactPanel、Actions、Conversations、Folder、Sources、CodeHighlighter、Mermaid、XNotification、useXStream、useXChat、主流 AI SDK 适配器（零 `antd` 依赖，共 23 项） |
| **动效**     | Slide、Fade、Zoom、Collapse、Reveal、NumberTicker、SplitText、Typewriter、TextShimmer、TypingDots、GradientBorder、Marquee、Aurora、Confetti、TiltCard、Parallax、FlipList 等（共 30 个）                                                                                                                 |
| **2D 图表**  | LineChart、BarChart、AreaChart、PieChart、FunnelChart、WaterfallChart、ComboChart、ScatterChart、RadarChart、HeatmapChart、CandlestickChart、TreemapChart、TreeChart、SankeyChart、GraphChart、GaugeChart、RingProgress、Sparkline、Chart（共 18 图表 + 配置式入口）                                      |
| **3D 图表**  | Scene3D、Bar3D、Pie3D、Ribbon3D、Funnel3D、Radar3D、Scatter3D、Surface3D、Voxel3D、Network3D、Globe3D、ParticleField、DandelionField、Tooltip3D（含视角预设控件，共 13 项）                                                                                                                               |
| **编辑器**   | Editor、Toolbar                                                                                                                                                                                                                                                                                           |

## 包结构

仓库包含 **12 个 workspace 包**（**11 个公开 npm 包**：10 个库包 + 1 个 CLI 工具包，另含 1 个私有技能源资产包 `skill`）：

```
aura/
├── packages/
│   ├── design/    # @aura-react-comp/design — 基础 UI 组件库（41+ 组件 + 双轴令牌 + i18n）
│   ├── business/  # @aura-react-comp/business — 业务组件库（9 组件，基于 antd v6，pdfjs-dist 为可选 peer）
│   ├── x/         # @aura-react-comp/x — 零 antd 依赖的 AI / Agentic UI 组件库（23 项含主流 AI SDK 适配器）
│   ├── motion/    # @aura-react-comp/motion — 动效组件库（30 组件，令牌驱动）
│   ├── charts/    # @aura-react-comp/charts — 2D 图表库（18 图表，自研 SVG/Canvas）
│   ├── charts-3d/ # @aura-react-comp/charts-3d — 3D 图表与氛围组件（13 项含 Tooltip3D 与视角控件，Three.js / R3F）
│   ├── editor/    # @aura-react-comp/editor — 富文本编辑器（Tiptap v3 封装）
│   ├── icons/     # @aura-react-comp/icons — 紫罗兰图标系统（75+ 图标）
│   ├── shared/    # @aura-react-comp/shared — 跨包工具与令牌桥接
│   ├── request/   # @aura-react-comp/request — 零依赖轻量 Fetch 请求封装
│   ├── cli/       # @aura-react-comp/cli — 全包离线 MCP Server 与 CLI 工具
│   └── skill/     # @aura-react-comp/skill — 私有 AI 编码技能源资产（private: true，构建期同步进 CLI）
├── examples/
│   ├── ai-agent-workbench/  # 官方 Starter：AI Agent 审批工作台（Vite + React 18 + TS，skipLibCheck: false）
│   └── charts-3d-dashboard/ # 官方 Starter：3D + 2D 全球运营指挥大屏（Vite + React 18 + TS，skipLibCheck: false）
├── e2e/           # Playwright 真浏览器与 WebGL 冒烟测试（10 条核心场景）
├── docs/          # 文档站内容
└── public/        # 静态资源与 llms*.txt 资产
```

## 官方消费侧样板（Starter）

`examples/` 下提供两套独立的 Vite + React 18 + TypeScript 消费侧样板工程（均强制 `compilerOptions.skipLibCheck: false`，严格校验发布包 `.d.ts` 声明完整性）：

- [`examples/ai-agent-workbench`](examples/ai-agent-workbench)：串联双轴主题、国际化、零 `antd` 的 `@aura-react-comp/x` Agent 审批流与 3D 氛围背景；
- [`examples/charts-3d-dashboard`](examples/charts-3d-dashboard)：组合 `Scene3D`、`Globe3D`、`Bar3D`、`Radar3D`、`Tooltip3D` 与 2D 图表构建全球运营大屏。

可在本地以真实 `.tgz` 压缩包复现外部消费者安装与构建流程（隔离在系统临时目录运行，不污染仓库）：

```bash
# 仅校验配置、依赖闭包与打包计划（离线秒级自检）
node scripts/verify-examples-build.mjs --dry-run

# 真实打包 .tgz + 隔离安装 + tsc --noEmit (skipLibCheck=false) + vite build
node scripts/verify-examples-build.mjs
```

## 开发

环境要求：**Node 24**（`.nvmrc`）与 **pnpm 10**（`lockfileVersion: 9.0`，由 `packageManager` 字段锁定）。

```bash
# 克隆仓库
git clone https://github.com/AsBeforeLandy/aura.git
cd aura

# 安装依赖
# --ignore-scripts 用于跳过 `prepare: dumi setup`（在 CI 中会拖慢乃至卡住安装）
pnpm install --ignore-scripts

# 启动文档开发服务器
pnpm dev

# 运行全量单元测试（156+ 测试文件 / 2,000+ 用例）与覆盖率
pnpm test
pnpm test:coverage

# 监听模式测试
pnpm test:watch

# 运行 Playwright 浏览器与 WebGL 冒烟测试（10 条用例，需先 pnpm build）
pnpm test:e2e

# 类型检查（全仓，TypeScript 6）
pnpm typecheck

# 代码检查（含 25 条 jsx-a11y 规则）与全量格式检查
pnpm lint
pnpm format:check

# 构建文档站
pnpm build

# 构建组件库（pnpm -r 按依赖拓扑排序 + postbuild-dts + add-use-client + sync-license）
pnpm build:lib

# 10 包产物体积预算检查与交付态冒烟测试
pnpm size
pnpm smoke

# 一键跑完 9 步完整门禁（与 CI 严格同步）：
# check:ci-sync → check:examples → lint → format:check → typecheck → test:coverage → build:lib → size → smoke
pnpm verify
```

> **关于产物冒烟测试**：文档站通过 alias 直连 `src` 源码，产物 `esm/` 不在开发流程中被消费，
> 因此「开发态正常、交付态断裂」类问题（声明文件缺失、跨包导入被改写成仓库内相对路径、
> 主题令牌未随包发布）无法被 lint / test 发现。`pnpm smoke` 专门校验产物本身，请在构建后执行。

### 代码风格

仓库统一使用 **Prettier**（`.prettierrc.json`）与 **ESLint 10 flat config**（`eslint.config.mjs`，内置 25 条 `jsx-a11y` 静态无障碍规则并开启 `--max-warnings=0` 零警告门禁）。
全量 `ts/tsx/js/jsx/json/css/less/md/yml/yaml` 已完成收敛并通过 `pnpm format:check` 正式纳入 `pnpm verify` 与 CI 门禁（历史一次性格式化提交已登记在 `.git-blame-ignore-revs` 中保护 `git blame`），提交时由 `lint-staged` 自动格式化暂存文件。

## 部署与 CI

文档站通过 **GitHub Actions** 自动部署到 GitHub Pages：

1. 推送代码到 `master` 分支，自动触发 `.github/workflows/deploy.yml`
2. CI 执行 `pnpm build`（dumi 构建）生成静态站点到 `dist/`
3. 通过 `upload-pages-artifact` + `deploy-pages` 上传并发布

工程质量由多条 GitHub Actions 工作流联合把关：

- **`.github/workflows/ci.yml`**：与本地 `pnpm verify` 严格同步的 **9 步全链路门禁**（`check:ci-sync → check:examples → lint → format:check → typecheck → test:coverage → build:lib → size → smoke`）；
- **`.github/workflows/e2e.yml`**：Playwright **10 条**真浏览器与 WebGL 冒烟测试；
- **`.github/workflows/examples.yml`**：将本仓包打成 `.tgz` 后在隔离临时目录验证 `examples/ai-agent-workbench` 与 `examples/charts-3d-dashboard` 的 `skipLibCheck: false` 类型检查与 `vite build` 生产构建；
- **`.github/workflows/compat-react19.yml`**：React 19 兼容性矩阵验证（每周定时 + 包依赖变动触发，覆盖除 `charts-3d` 外全部核心包，因 R3F v8 显式锁定 React 18）。

> 无需手动部署。仓库 Settings → Pages 的 Source 需设为 **"GitHub Actions"**。

在线访问：<https://asbeforelandy.github.io/aura>

## 链接

- [在线文档](https://asbeforelandy.github.io/aura)
- [更新日志](docs/changelog.md)
- [主题定制](docs/guide/theme.md)
- [GitHub Issues](https://github.com/AsBeforeLandy/aura/issues)

## 许可证

Aura 基于 [MIT License](https://github.com/AsBeforeLandy/aura/blob/master/LICENSE) 开源。

---

<div align="center">
  Copyright © 2026-present Aura Team
</div>
