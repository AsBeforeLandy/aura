# @aura-react-comp/design

## 0.3.0

### Minor Changes

- 5104a34: - `@aura-react-comp/x`：新增 `ToolCallCard` 与 `ArtifactPanel` AI 交互组件
  - `@aura-react-comp/design`：新增 `Modal`、`Drawer`、`Popover`、`Skeleton`、`Progress` 与 `LocaleProvider`
  - `@aura-react-comp/business`：修复 `BusinessProvider` 的 `borderRadius` 令牌透传
  - `@aura-react-comp/motion`：修复 `NumberTicker` 的 `delay` 按位错峰生效问题
  - `@aura-react-comp/charts-3d`：将 `peerDependencies` 中的 `react` / `react-dom` 收窄为 `^18.0.0`，精确声明 React 18 兼容边界

## 0.2.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。
- Updated dependencies [f820ac7]
  - @aura-react-comp/icons@0.2.1
  - @aura-react-comp/shared@0.1.1

## 0.2.0

### Minor Changes

- d603971: feat: 组件包 ESM 产物内置 'use client' 指令，Next.js App Router 等 SSR/RSC 环境开箱即用——Server Component 可直接渲染组件，无需手动标记。浏览器特有 API 均在 effect/事件回调/命令式方法中访问（带 typeof 守卫与回退值），并以 Node 环境 renderToString 回归测试锁住渲染期安全。shared/request 纯工具包不注入，保持 Server Component 可直接调用。

### Patch Changes

- Updated dependencies [d603971]
  - @aura-react-comp/icons@0.2.0

## 0.1.1

### Patch Changes

- c5b4a18: homepage 指向各包对应的文档站分区（components / businesses / components/icons / x-components），npm 页面 website 链接直达对应文档。
- Updated dependencies [c5b4a18]
  - @aura-react-comp/icons@0.1.1

## 0.1.0

- 首次发布。本包由 `@aura-react-comp/ui` 更名而来（组件 API 完全一致），
  此后以 design 为唯一包名持续维护；旧包 ui 不再更新。
