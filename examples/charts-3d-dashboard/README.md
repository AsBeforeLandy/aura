# Aura 3D 全球运营指挥大屏 — 官方消费侧 Starter 样板

本目录是一个**独立于 Monorepo Workspace 之外**的 Vite + React 18 + TypeScript 官方 3D 数据大屏消费侧样板工程（刻意不加入 `pnpm-workspace.yaml`），用于模拟外部业务项目直接从 npm 消费已发布的 `@aura-react-comp/*` 套件。

## 样板亮点

- **全栈 3D + 2D 可视化组合**：
  - `@aura-react-comp/charts-3d`：`Scene3D`（开启 `showCameraControls` 交互视角预设与平滑复位）+ `Globe3D`（全球业务枢纽与飞线脉冲，默认内置程序化地球纹理，零外部贴图依赖开箱即用）+ `Bar3D`（区域算力负载矩阵）+ `Radar3D`（多云集群多维立体能力评测）+ `Tooltip3D`（毛玻璃悬浮态势卡片原语）；
  - `@aura-react-comp/charts`：`Sparkline`（KPI 迷你趋势条）+ `LineChart`（全球核心边缘节点实时吞吐趋势）；
  - `@aura-react-comp/design`：`ThemeProvider`（默认 `dark × ocean` 双轴暗色指挥台，支持实时切换 `ocean` / `violet` / `sunset` 色板与明暗模式）+ `Card`、`Flex`、`Space`、`Tag`、`Badge`、`Button`、`Switch`。
- **零硬编码设计令牌**：布局表面、边框、文字与交互过渡均基于 `var(--aura-*)` CSS Variables。
- **严格声明校验（`skipLibCheck: false`）**：`tsconfig.json` 显式关闭 `skipLibCheck`，在消费侧严格验证 Aura 各发布包 `.d.ts` 类型声明文件的完整性与零报错。

---

## 3 分钟快速启动

> 环境要求：Node.js ≥ 20.19（推荐 Node 24）。

```bash
# 1. 进入独立样板目录
cd examples/charts-3d-dashboard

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

更多文档请参阅 [Aura 3D 图表文档](https://asbeforelandy.github.io/aura/charts-3d) 与 [Aura 图表库文档](https://asbeforelandy.github.io/aura/charts)。
