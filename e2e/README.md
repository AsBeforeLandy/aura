# Aura E2E 浏览器与 WebGL 冒烟测试

本目录提供独立于单元测试（Vitest）与类型检查（`tsconfig.json`）的 Playwright 浏览器冒烟套件，用于在真实 Chromium 与软件 WebGL（SwiftShader）环境下验证文档站关键路径与 3D 场景渲染健康度。

## 目录说明

- `serve-dist.mjs`：零依赖 Node 静态服务器，将 `dist/` 挂载至 `/aura/` 子路径并支持 SPA 回退，精准复刻 GitHub Pages 部署路由。
- `playwright.config.mjs`：Playwright 配置（Chromium headless + SwiftShader WebGL 软件渲染兜底参数 + 自动托管 `dist/`）。
- `smoke.spec.mjs`：10 条核心冒烟用例（首页零错、暗色主题切换与 CSS 变量生效、`design` 组件交互、`x` AI 组件渲染、`charts` 2D 图表 SVG/Canvas、`charts-3d` DandelionField & Globe3D WebGL 渲染、Radar3D & Scene3D 视角预设控件、Theme Studio 在线调色沙箱、ArtifactPanel 预览/代码切换与 HTML 沙箱、`editor` ProseMirror 富文本编辑区挂载）。

## 本地运行方式

1. 先构建文档站静态产物（生成 `dist/`）：

```bash
pnpm build
```

2. 一行执行浏览器与 WebGL 冒烟测试（无需向仓库 `node_modules` 安装 Playwright）：

```bash
npx -y @playwright/test test -c e2e/playwright.config.mjs
```

如需首次下载 Chromium 浏览器内核再运行测试：

```bash
npx --yes @playwright/test@latest install chromium
npx --yes @playwright/test@latest test -c e2e/playwright.config.mjs
```

如需手动启动静态服务器在浏览器中排查 `/aura/` 路由：

```bash
node e2e/serve-dist.mjs
# 另开终端复用已有服务运行测试：
E2E_BASE_URL=http://127.0.0.1:4173 npx -y @playwright/test test -c e2e/playwright.config.mjs
```

## CI 触发说明

详见 `.github/workflows/e2e.yml`：当 PR 或推送至 `master` 修改了 `packages/**`、`docs/**`、`e2e/**`、`.dumirc.ts` 或工作流本身时自动触发，也支持在 GitHub Actions 页面通过 `workflow_dispatch` 手动触发；运行失败时自动上传 `playwright-report` 诊断报告。
