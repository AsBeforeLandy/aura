---
'@aura-react-comp/x': minor
'@aura-react-comp/design': minor
'@aura-react-comp/business': patch
'@aura-react-comp/motion': patch
'@aura-react-comp/charts-3d': patch
---

- `@aura-react-comp/x`：新增 `ToolCallCard` 与 `ArtifactPanel` AI 交互组件
- `@aura-react-comp/design`：新增 `Modal`、`Drawer`、`Popover`、`Skeleton`、`Progress` 与 `LocaleProvider`
- `@aura-react-comp/business`：修复 `BusinessProvider` 的 `borderRadius` 令牌透传
- `@aura-react-comp/motion`：修复 `NumberTicker` 的 `delay` 按位错峰生效问题
- `@aura-react-comp/charts-3d`：将 `peerDependencies` 中的 `react` / `react-dom` 收窄为 `^18.0.0`，精确声明 React 18 兼容边界
