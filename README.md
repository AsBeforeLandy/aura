<div align="center">
  <img src="public/logo.svg" alt="Aura" width="120" />

# Aura

基于 React 18 的现代化组件库，为构建优雅的用户界面而生。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/AsBeforeLandy/aura/blob/master/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/AsBeforeLandy/aura/pulls)
[![GitHub stars](https://img.shields.io/github/stars/AsBeforeLandy/aura.svg)](https://github.com/AsBeforeLandy/aura/stargazers)

[快速开始](#安装) · [在线文档](https://asbeforelandy.github.io/aura) · [更新日志](docs/changelog.md) · [GitHub](https://github.com/AsBeforeLandy/aura) · [English](#english)

  <img src="https://img.shields.io/badge/react-18+-61dafb.svg" alt="React 18+" />
  <img src="https://img.shields.io/badge/typescript-6+-3178c6.svg" alt="TypeScript 6+" />
</div>

---

## 特性

- **💎 优雅设计** — Violet 紫罗兰色系主色调，精心调配的视觉体系
- **🌙 双模式主题** — 亮色柔和 + 暗色光晕，CSS Variables 驱动，支持运行时切换
- **🧩 41+ 基础组件 + i18n** — 覆盖通用、表单、数据展示、反馈、导航、布局六大分类，内置 `LocaleProvider`（中/英语言包）
- **🔒 TypeScript 优先** — 完整类型定义，所有 Props 均有详细 JSDoc 注释
- **⚡ React 18** — `forwardRef`、Compound Component 等 React 最新特性
- **♿ 无障碍** — 支持 `aria-*` 属性、键盘导航
- **🤖 AI Agent 原生** — 内置离线 MCP Server（9 工具 + 5 Resources + 2 Prompts，覆盖全 10 包 140+ 组件）、9 命令 CLI 与标准 `SKILL.md`，一键适配 Claude Code / Codex / Antigravity / WorkBuddy / ZCode / Qoder / Trae / Cursor / Windsurf
- **🧱 业务组件** — `@aura-react-comp/business` 基于 antd 二次封装，覆盖中后台列表页、查询区、弹窗表单、PDF 预览等高频场景
- **💬 AI 对话组件** — `@aura-react-comp/x` 提供 22 个对话式 AI / Agentic UI 原子组件与 `useXChat` / `useXStream` 数据流 Hooks
- **✨ 动效组件** — `@aura-react-comp/motion` 提供 30 个令牌驱动的场景化动画组件
- **📊 2D / 3D 图表库** — `@aura-react-comp/charts`（18 个自研 SVG/Canvas 图表）与 `@aura-react-comp/charts-3d`（12 个 Three.js / R3F 3D 图表与氛围组件）
- **✍️ 富文本编辑器** — `@aura-react-comp/editor` 基于 Tiptap / ProseMirror 封装，功能开关同时作用于扩展注册与工具栏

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

| 分类         | 组件                                                                                                                                                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **通用**     | Button、Typography、Space、Divider                                                                                                                                                                                                                                    |
| **表单**     | Input、Textarea、Select、Checkbox、Radio、Switch                                                                                                                                                                                                                      |
| **数据展示** | Tag、Badge、Avatar、Tooltip、Popover、Card、Collapse、Tabs、Empty                                                                                                                                                                                                     |
| **反馈**     | Alert、Spin、Message、Notification、Result、Popconfirm、Modal、Drawer、Skeleton、Progress                                                                                                                                                                             |
| **导航**     | Menu、Breadcrumb、Pagination、Steps、Dropdown                                                                                                                                                                                                                         |
| **表单高级** | Slider、Rate、Upload、Form                                                                                                                                                                                                                                            |
| **布局**     | Layout、Flex、Scrollbar                                                                                                                                                                                                                                               |
| **业务**     | PageContainer、SearchForm、ProTable、ModalForm、CascaderPanel、WeekTimeRange、YearCalendar、PdfViewer、BusinessProvider（基于 antd）                                                                                                                                  |
| **AI 对话**  | XProvider、Bubble、Sender、Attachments、FileCard、MarkdownContent、Welcome、Prompts、Suggestion、Think、ThoughtChain、ToolCallCard、ArtifactPanel、Actions、Conversations、Folder、Sources、CodeHighlighter、Mermaid、XNotification、useXStream、useXChat（共 22 项） |
| **动效**     | Slide、Fade、Zoom、Collapse、Reveal、NumberTicker、SplitText、Typewriter、TextShimmer、TypingDots、GradientBorder、Marquee、Aurora、Confetti、TiltCard、Parallax、FlipList 等（共 30 个）                                                                             |
| **2D 图表**  | LineChart、BarChart、AreaChart、PieChart、FunnelChart、WaterfallChart、ComboChart、ScatterChart、RadarChart、HeatmapChart、CandlestickChart、TreemapChart、TreeChart、SankeyChart、GraphChart、GaugeChart、RingProgress、Sparkline、Chart（共 18 图表 + 配置式入口）  |
| **3D 图表**  | Scene3D、Bar3D、Pie3D、Ribbon3D、Funnel3D、Radar3D、Scatter3D、Surface3D、Voxel3D、Network3D、Globe3D、ParticleField、DandelionField（共 12 组件 + Scene3D 容器）                                                                                                     |
| **编辑器**   | Editor、Toolbar                                                                                                                                                                                                                                                       |

## 包结构

```
aura/
├── packages/
│   ├── design/    # @aura-react-comp/design — 基础 UI 组件库（41 组件 + 亮暗令牌 + i18n）
│   ├── business/  # @aura-react-comp/business — 业务组件库（9 组件，基于 antd 封装）
│   ├── x/         # @aura-react-comp/x — AI / Agentic UI 组件库（22 组件与 Hooks）
│   ├── motion/    # @aura-react-comp/motion — 动效组件库（30 组件，令牌驱动）
│   ├── charts/    # @aura-react-comp/charts — 2D 图表库（18 图表，自研 SVG/Canvas）
│   ├── charts-3d/ # @aura-react-comp/charts-3d — 3D 图表与氛围组件（12 组件，Three.js / R3F）
│   ├── editor/    # @aura-react-comp/editor — 富文本编辑器（Tiptap v3 封装）
│   ├── icons/     # @aura-react-comp/icons — 紫罗兰图标系统（75+ 图标）
│   ├── shared/    # @aura-react-comp/shared — 跨包工具与令牌桥接
│   ├── request/   # @aura-react-comp/request — 零依赖轻量 Fetch 请求封装
│   ├── cli/       # @aura-react-comp/cli — 全包离线 MCP Server 与 CLI 工具
│   └── skill/     # @aura-react-comp/skill — AI 编码技能文档资产
├── docs/          # 文档站内容
└── public/        # 静态资源与 llms*.txt 资产
```

## 开发

```bash
# 克隆仓库
git clone https://github.com/AsBeforeLandy/aura.git
cd aura

# 安装依赖
# --ignore-scripts 用于跳过 `prepare: dumi setup`（在 CI 中会拖慢乃至卡住安装）
pnpm install --ignore-scripts

# 启动文档开发服务器
pnpm dev

# 运行测试
pnpm test

# 监听模式测试
pnpm test:watch

# 类型检查（全仓）
pnpm typecheck

# 代码检查 / 格式化
pnpm lint
pnpm format

# 构建文档站
pnpm build

# 构建组件库（pnpm -r，按依赖拓扑自动排序）
pnpm build:lib

# 产物冒烟测试（校验 esm/ 产物是否真的可交付）
pnpm smoke

# 一键跑完 lint → typecheck → test → build:lib → smoke
pnpm verify
```

> **关于产物冒烟测试**：文档站通过 alias 直连 `src` 源码，产物 `esm/` 不在开发流程中被消费，
> 因此「开发态正常、交付态断裂」类问题（声明文件缺失、跨包导入被改写成仓库内相对路径、
> 主题令牌未随包发布）无法被 lint / test 发现。`pnpm smoke` 专门校验产物本身，请在构建后执行。

### 代码风格

仓库统一使用 **Prettier**（`.prettierrc.json`）与 **ESLint flat config**（`eslint.config.mjs`，已开启 `--max-warnings=0` 零警告门禁）。
样式、文档与 JSON 资产已通过 `pnpm format:check:assets` 纳入 CI 门禁；`ts/tsx` 存量代码走 `lint-staged` 增量收敛，切勿在业务提交中执行全仓 `pnpm format`。

## 部署

文档站通过 **GitHub Actions** 自动部署到 GitHub Pages：

1. 推送代码到 `master` 分支，自动触发 `.github/workflows/deploy.yml`
2. CI 执行 `pnpm build`（dumi 构建）生成静态站点到 `dist/`
3. 通过 `upload-pages-artifact` + `deploy-pages` 上传并发布

代码质量由 `.github/workflows/ci.yml` 把关：`lint → typecheck → test → build:lib → smoke`。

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
