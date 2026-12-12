---
'@aura-react-comp/design': minor
'@aura-react-comp/cli': patch
---

- `@aura-react-comp/design`（扩容至 60 组件）：
  - 新增 8 大 P1 基础组件：`Statistic`（含 `Countdown`）、`Timeline`（含 `Timeline.Item`）、`Image`（含 `Image.PreviewGroup`）、`List`（含 `List.Item` / `List.Item.Meta`）、`AutoComplete`、`Transfer`、`Anchor`、`Affix`，全量接入中英 i18n、60/60 `jest-axe` 无障碍与 Node SSR 回归；
  - `ThemeProvider` / `ConfigProvider` 新增 `scoped` 局部主题作用域隔离，嵌套实例不再污染全局 `document.documentElement`；
  - 切换 `esbuild` 转译大幅压降产物体积（60 组件全量 ESM 仅 `175.17 kB / 180 kB`）；
  - 修复 `Table` 的 `defaultPageSize` 初始化与 `Table.Summary fixed="top"` 吸顶层叠遮挡问题，并完成全仓 Demo 清理与 7 个组件实战 Demo 补强。
- `@aura-react-comp/cli`：
  - 升级顶层 `:root` 令牌解析正则以兼容组合选择器；
  - 同步全仓 164 条最新组件离线 AI 元数据（含 8 大 P1 组件、6 大 P0 组件与 `AuroraWave3D`）。
