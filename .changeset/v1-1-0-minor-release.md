---
'@aura-react-comp/design': minor
'@aura-react-comp/x': minor
'@aura-react-comp/charts': minor
'@aura-react-comp/charts-3d': minor
'@aura-react-comp/cli': patch
---

Aura v1.1.0 功能里程碑发布：

- **@aura-react-comp/design (`1.1.0`)**：新增 `ColorPicker`、`Watermark`、`FloatButton`（含 `Group` & `BackTop`）、`Tour`、`QRCode` 5 大基础组件（扩容至 65 组件，65/65 `jest-axe` 零违规 + Node SSR 兼容）。
- **@aura-react-comp/x (`1.1.0`)**：新增 `DiffViewer`、`TaskGraph`、`VoiceInput`、`TokenUsage` 4 大 Agentic UI 组件（扩容至 28 项），并切换 `esbuild` 编译器实现产物无损瘦身（`-15.1%`）。
- **@aura-react-comp/charts (`1.1.0`)**：新增大屏组件 `KpiCard` 与 `DashboardGrid` / `DashboardPanel`；8 个非直角 2D 图表补齐 `usePlotPointer` 移动端触摸与首帧防闪烁；修复 `ChartSyncProvider` 焦点切换时旧同步状态清理缺陷。
- **@aura-react-comp/charts-3d (`1.1.0`)**：新增 `useChart3DSync` 跨图联动 Hook，并在 `Bar3D` / `Pie3D` / `Scatter3D` / `Radar3D` 接入 `syncGroup`，实现 2D ↔ 3D 双向联动。
- **@aura-react-comp/cli (`1.0.1`)**：同步 v1.1.0 全仓 173 条离线组件元数据、Tokens 与 LLMs 资产。
