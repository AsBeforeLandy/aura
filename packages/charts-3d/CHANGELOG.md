# @aura-react-comp/charts-3d

## 0.4.1

### Patch Changes

- Updated dependencies [e17c37a]
  - @aura-react-comp/charts@0.4.0

## 0.4.0

### Minor Changes

- b8f3ba0: 完成 P2 四线综合演进（Agentic UI、工程减重与 a11y 门禁、3D 交互升级、DX 与离线资产同步）：

  - **`@aura-react-comp/x`**：`Sender` 新增 `/` 斜杠命令面板、`@` 上下文引用与顶部可关闭胶囊及剪贴板图片/文件粘贴；新增零依赖主流 AI SDK 流式适配器（`createOpenAIAdapter`、`createAnthropicAdapter`、`createVercelAIAdapter` 及纯解析器）；修复 `MarkdownContent` 链接无障碍透传。
  - **`@aura-react-comp/charts-3d`**：新增统一 2D 毛玻璃悬浮提示框原语 `Tooltip3D` 与防边缘溢出定位函数 `computeTooltip3DPosition`；`Scene3D` 新增 `showCameraControls` / `cameraPresets` 视角预设与复位控件；`Globe3D` 新增 `textureBaseUrl` 外部贴图零门槛交付方案。
  - **`@aura-react-comp/business`**：将 `pdfjs-dist` 从硬依赖降级为 `optional peerDependency` 按需动态加载，未用到 `PdfViewer` 的消费方不再被迫引入 PDF 引擎。
  - **`@aura-react-comp/design`**：补齐 `Input` 清除/密码切换、`Tag` 关闭/可选中、`Breadcrumb` 与 `Upload` 文件名的 Enter / Space 键盘无障碍支持。
  - **`@aura-react-comp/cli`**：离线 AI 元数据资产同步收录 `Tooltip3D`、`adapters` 与最新 `llms.txt` 能力说明。

## 0.3.1

### Patch Changes

- 5104a34: - `@aura-react-comp/x`：新增 `ToolCallCard` 与 `ArtifactPanel` AI 交互组件
  - `@aura-react-comp/design`：新增 `Modal`、`Drawer`、`Popover`、`Skeleton`、`Progress` 与 `LocaleProvider`
  - `@aura-react-comp/business`：修复 `BusinessProvider` 的 `borderRadius` 令牌透传
  - `@aura-react-comp/motion`：修复 `NumberTicker` 的 `delay` 按位错峰生效问题
  - `@aura-react-comp/charts-3d`：将 `peerDependencies` 中的 `react` / `react-dom` 收窄为 `^18.0.0`，精确声明 React 18 兼容边界

## 0.3.0

### Minor Changes

- 9534220: feat(charts-3d): 新增 7 个 3D 可视化与氛围组件并完善底层渲染能力

  - 新增 `Pie3D`（3D 立体饼图/环形图）、`Ribbon3D`（3D 丝带折线面积图）、`Funnel3D`（3D 立体漏斗/金字塔图）、`Radar3D`（3D 立体雷达图）
  - 新增 `DandelionField`（蒲公英被风吹散 3D 动态背景，支持根部稳固悬臂柔弯、绒毛逐根拂风微颤与阵风交互）
  - 新增 `Globe3D`（真实卫星地球贴图 + 内置兜底、云层、瑞利大气与 3D 飞线）与 `Network3D`（力导/球面/网格 3D 关系网络）
  - 修复 `Bar3D` 多段色带、`InstancedBars` 色值归一与 `TextSprite` 字体缩放缺陷，补齐 `Scene3D` 自动旋转速度与 `SceneLegend` 令牌，并清理废弃组件 `HoloRing`

## 0.2.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。
- Updated dependencies [f820ac7]
  - @aura-react-comp/charts@0.3.1

## 0.2.0

### Minor Changes

- d603971: feat: 组件包 ESM 产物内置 'use client' 指令，Next.js App Router 等 SSR/RSC 环境开箱即用——Server Component 可直接渲染组件，无需手动标记。浏览器特有 API 均在 effect/事件回调/命令式方法中访问（带 typeof 守卫与回退值），并以 Node 环境 renderToString 回归测试锁住渲染期安全。shared/request 纯工具包不注入，保持 Server Component 可直接调用。

### Patch Changes

- Updated dependencies [d603971]
- Updated dependencies [d603971]
  - @aura-react-comp/charts@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [6ff642b]
  - @aura-react-comp/charts@0.2.0
