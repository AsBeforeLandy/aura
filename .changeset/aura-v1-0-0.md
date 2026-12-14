---
'@aura-react-comp/design': major
'@aura-react-comp/x': major
'@aura-react-comp/charts': major
'@aura-react-comp/charts-3d': major
'@aura-react-comp/business': major
'@aura-react-comp/motion': major
'@aura-react-comp/editor': major
'@aura-react-comp/icons': major
'@aura-react-comp/request': major
'@aura-react-comp/shared': major
'@aura-react-comp/cli': major
---

🎉 **Aura `v1.0.0` 首个正式稳定版发布！**

自 `v1.0.0` 起，Aura 全部 **11 个公开包**进入 SemVer 2.0.0 稳定生命周期，公共导出、TypeScript 类型与 `--aura-*` / `--aura-x-*` / `--aura-motion-*` 设计令牌正式冻结：

- **全 11 包 100% React 18 & React 19 双版本兼容**：含 `@aura-react-comp/charts-3d`（`@react-three/fiber` `^8.17.10 || ^9.0.0` 双版本 peer）在内，全仓通过 React 18 与 React 19 构建及 2,383 条单元测试矩阵验证；
- **60 个基础组件 + 完整生态**：`@aura-react-comp/design`（60 组件，60/60 `jest-axe` 无障碍零违规 + Node SSR 安全 + 双轴与 `scoped` 局部主题 + 全量中英 i18n）、`x`（24 项独立 Agentic UI 含 `useAgent`）、`charts`（18 个 2D 图表）、`charts-3d`（15 项 3D 场景与图表）、`business`（9 个业务组件）、`motion`（30 个动效组件）、`editor`（Tiptap v3 富文本编辑器）、`icons`（74 图标全量 `forwardRef`）、`request`（零依赖 Fetch 客户端）、`shared` 与 `cli`（164 条离线 AI 元数据 / MCP / Skills）；
- **1.0 升级指南**：详见 `docs/guide/migration-v1.md`（包含 `@aura-react-comp/charts-3d` 与 `@aura-react-comp/business` 的两项显式 peerDependencies 调整说明）。
