# @aura-react-comp/icons

## 1.0.0

### Major Changes

- fc6b172: 🎉 **Aura `v1.0.0` 首个正式稳定版发布！**

  自 `v1.0.0` 起，Aura 全部 **11 个公开包**进入 SemVer 2.0.0 稳定生命周期，公共导出、TypeScript 类型与 `--aura-*` / `--aura-x-*` / `--aura-motion-*` 设计令牌正式冻结：

  - **全 11 包 100% React 18 & React 19 双版本兼容**：含 `@aura-react-comp/charts-3d`（`@react-three/fiber` `^8.17.10 || ^9.0.0` 双版本 peer）在内，全仓通过 React 18 与 React 19 构建及 2,383 条单元测试矩阵验证；
  - **60 个基础组件 + 完整生态**：`@aura-react-comp/design`（60 组件，60/60 `jest-axe` 无障碍零违规 + Node SSR 安全 + 双轴与 `scoped` 局部主题 + 全量中英 i18n）、`x`（24 项独立 Agentic UI 含 `useAgent`）、`charts`（18 个 2D 图表）、`charts-3d`（15 项 3D 场景与图表）、`business`（9 个业务组件）、`motion`（30 个动效组件）、`editor`（Tiptap v3 富文本编辑器）、`icons`（74 图标全量 `forwardRef`）、`request`（零依赖 Fetch 客户端）、`shared` 与 `cli`（164 条离线 AI 元数据 / MCP / Skills）；
  - **1.0 升级指南**：详见 `docs/guide/migration-v1.md`（包含 `@aura-react-comp/charts-3d` 与 `@aura-react-comp/business` 的两项显式 peerDependencies 调整说明）。

## 0.3.0

### Minor Changes

- 8742381: v1.0.0 准入前全仓 11 包深度排雷、元数据标准化与 React 18/19 双版本贯通（0.x 预发验证）：

  - **全 11 包 React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 补齐 `"type": "module"` 与中文 README，将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"` 并开放 `react/react-dom: ">=18.0.0"`；
  - **全包元数据标准化**：全部 11 公开包统一补齐 `"type": "module"`、`"author"`、`"engines"`；`@aura-react-comp/business` 显式声明 `@ant-design/icons` peer 依赖；`@aura-react-comp/icons` 修正 `sideEffects` 防样式误裁剪；`@aura-react-comp/request` 移除冗余依赖兑现零依赖；
  - **31 项 P0 阻断与 40+ 项 P1 问题清零**：涵盖 `x`（流竞态/StrictMode/多工具审批死锁/`Sources` XSS/`XProvider` SSR/`Folder` `directoryTreeWidth` 与键盘导航）、`editor`（`editorProps` 透传/`onReady` 类型/上传守卫/Popover 防裁剪/暗色与国际化）、`charts` & `charts-3d`（`ParticleField` 显存与越界/`Bar3D` >300 柱/`Voxel3D` 更新与空数据/热力图渐变/堆叠面积下沿/隐藏画布膨胀/Infinity 防护）、`business` & `motion`（`PdfViewer` 异步竞态与显存/`CascaderPanel` 受控与右滚/`YearCalendar` 时区/`SearchForm` 折叠保值/`Reveal` 视口触发/`Timeline` 受控与清理/双轴暗色与 10 组件 `useReducedMotion`）、`request`（204/205 空响应与 `ERR_PARSE` 禁重试）、`shared`（`generateCSSVariables` 对齐与 `debounce.cancel()`）、`icons`（全量 74 图标 `forwardRef` 与无障碍）、`design`（`ThemeProvider`/`ConfigProvider` `defaultMode`）与 `cli`（提示词刷新、JSONC/TOML 解析加固与 `doctor` 退出码）。

## 0.2.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。

## 0.2.0

### Minor Changes

- d603971: feat: 组件包 ESM 产物内置 'use client' 指令，Next.js App Router 等 SSR/RSC 环境开箱即用——Server Component 可直接渲染组件，无需手动标记。浏览器特有 API 均在 effect/事件回调/命令式方法中访问（带 typeof 守卫与回退值），并以 Node 环境 renderToString 回归测试锁住渲染期安全。shared/request 纯工具包不注入，保持 Server Component 可直接调用。

## 0.1.1

### Patch Changes

- c5b4a18: homepage 指向各包对应的文档站分区（components / businesses / components/icons / x-components），npm 页面 website 链接直达对应文档。
