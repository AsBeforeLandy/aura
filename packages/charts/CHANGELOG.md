# @aura-react-comp/charts

## 1.1.0

### Minor Changes

- f773545: Aura v1.1.0 功能里程碑发布：

  - **@aura-react-comp/design (`1.1.0`)**：新增 `ColorPicker`、`Watermark`、`FloatButton`（含 `Group` & `BackTop`）、`Tour`、`QRCode` 5 大基础组件（扩容至 65 组件，65/65 `jest-axe` 零违规 + Node SSR 兼容）。
  - **@aura-react-comp/x (`1.1.0`)**：新增 `DiffViewer`、`TaskGraph`、`VoiceInput`、`TokenUsage` 4 大 Agentic UI 组件（扩容至 28 项），并切换 `esbuild` 编译器实现产物无损瘦身（`-15.1%`）。
  - **@aura-react-comp/charts (`1.1.0`)**：新增大屏组件 `KpiCard` 与 `DashboardGrid` / `DashboardPanel`；8 个非直角 2D 图表补齐 `usePlotPointer` 移动端触摸与首帧防闪烁；修复 `ChartSyncProvider` 焦点切换时旧同步状态清理缺陷。
  - **@aura-react-comp/charts-3d (`1.1.0`)**：新增 `useChart3DSync` 跨图联动 Hook，并在 `Bar3D` / `Pie3D` / `Scatter3D` / `Radar3D` 接入 `syncGroup`，实现 2D ↔ 3D 双向联动。
  - **@aura-react-comp/cli (`1.0.1`)**：同步 v1.1.0 全仓 173 条离线组件元数据、Tokens 与 LLMs 资产。

## 1.0.0

### Major Changes

- fc6b172: 🎉 **Aura `v1.0.0` 首个正式稳定版发布！**

  自 `v1.0.0` 起，Aura 全部 **11 个公开包**进入 SemVer 2.0.0 稳定生命周期，公共导出、TypeScript 类型与 `--aura-*` / `--aura-x-*` / `--aura-motion-*` 设计令牌正式冻结：

  - **全 11 包 100% React 18 & React 19 双版本兼容**：含 `@aura-react-comp/charts-3d`（`@react-three/fiber` `^8.17.10 || ^9.0.0` 双版本 peer）在内，全仓通过 React 18 与 React 19 构建及 2,383 条单元测试矩阵验证；
  - **60 个基础组件 + 完整生态**：`@aura-react-comp/design`（60 组件，60/60 `jest-axe` 无障碍零违规 + Node SSR 安全 + 双轴与 `scoped` 局部主题 + 全量中英 i18n）、`x`（24 项独立 Agentic UI 含 `useAgent`）、`charts`（18 个 2D 图表）、`charts-3d`（15 项 3D 场景与图表）、`business`（9 个业务组件）、`motion`（30 个动效组件）、`editor`（Tiptap v3 富文本编辑器）、`icons`（74 图标全量 `forwardRef`）、`request`（零依赖 Fetch 客户端）、`shared` 与 `cli`（164 条离线 AI 元数据 / MCP / Skills）；
  - **1.0 升级指南**：详见 `docs/guide/migration-v1.md`（包含 `@aura-react-comp/charts-3d` 与 `@aura-react-comp/business` 的两项显式 peerDependencies 调整说明）。

### Patch Changes

- Updated dependencies [fc6b172]
  - @aura-react-comp/shared@1.0.0

## 0.4.2

### Patch Changes

- 8742381: v1.0.0 准入前全仓 11 包深度排雷、元数据标准化与 React 18/19 双版本贯通（0.x 预发验证）：

  - **全 11 包 React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 补齐 `"type": "module"` 与中文 README，将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"` 并开放 `react/react-dom: ">=18.0.0"`；
  - **全包元数据标准化**：全部 11 公开包统一补齐 `"type": "module"`、`"author"`、`"engines"`；`@aura-react-comp/business` 显式声明 `@ant-design/icons` peer 依赖；`@aura-react-comp/icons` 修正 `sideEffects` 防样式误裁剪；`@aura-react-comp/request` 移除冗余依赖兑现零依赖；
  - **31 项 P0 阻断与 40+ 项 P1 问题清零**：涵盖 `x`（流竞态/StrictMode/多工具审批死锁/`Sources` XSS/`XProvider` SSR/`Folder` `directoryTreeWidth` 与键盘导航）、`editor`（`editorProps` 透传/`onReady` 类型/上传守卫/Popover 防裁剪/暗色与国际化）、`charts` & `charts-3d`（`ParticleField` 显存与越界/`Bar3D` >300 柱/`Voxel3D` 更新与空数据/热力图渐变/堆叠面积下沿/隐藏画布膨胀/Infinity 防护）、`business` & `motion`（`PdfViewer` 异步竞态与显存/`CascaderPanel` 受控与右滚/`YearCalendar` 时区/`SearchForm` 折叠保值/`Reveal` 视口触发/`Timeline` 受控与清理/双轴暗色与 10 组件 `useReducedMotion`）、`request`（204/205 空响应与 `ERR_PARSE` 禁重试）、`shared`（`generateCSSVariables` 对齐与 `debounce.cancel()`）、`icons`（全量 74 图标 `forwardRef` 与无障碍）、`design`（`ThemeProvider`/`ConfigProvider` `defaultMode`）与 `cli`（提示词刷新、JSONC/TOML 解析加固与 `doctor` 退出码）。

- Updated dependencies [8742381]
  - @aura-react-comp/shared@0.1.2

## 0.4.1

### Patch Changes

- e695b7c: 修复消费侧无 Less 环境构建与 React 19 类型兼容性：

  - **`@aura-react-comp/design`**：新增 `scripts/build-styles.mjs`，构建期自动将 `tokens.css` 与全部 45 个组件 `.less` 预编译合并为 `esm/style.css` 并剥离 ESM 产物中的 `.less` 副作用导入，让未安装 `less` 的 Vite / Next.js 消费项目开箱零报错构建（同时新增 `./tokens.css` 子路径兼容）；
  - **`@aura-react-comp/charts`**：将 `useChartExport` 返回的 `containerRef` 修正为 `React.RefObject<T | null>`，完整兼容 React 18 与 React 19 类型定义。

## 0.4.0

### Minor Changes

- e17c37a: 完成 P3 四线演进（x 解耦 antd、charts 生产级交互、design 国际化闭环与高频组件、request 工业化升级）：

  - **`@aura-react-comp/x`**：彻底移除 `antd` 运行时与 `peerDependencies` 强依赖，成为全 React 生态独立可用的 Agentic UI 套件；`Folder` 切换为自研无障碍右键菜单浮层；`XProvider` 转为纯 Aura 令牌 + 轻量 `XLocale` / `useXContext()` 驱动，`buildXThemeConfig()` 返回纯数据 `{ dark, compact, algorithmNames, token }` 供宿主按需桥接。
  - **`@aura-react-comp/charts`**：新增 SVG/Canvas 双内核高清导出（`exportChartSvg` / `exportChartDataUrl` / `downloadChart` / `useChartExport`）、跨图表联动（`ChartSyncProvider` / `useChartSync` / `syncGroup`）、交互式图例筛选（`legend.selectable`）与移动端触摸 Tooltip；构建转译切换为 `esbuild` 进一步压降体积。
  - **`@aura-react-comp/design`**：将全量带文案存量组件（`Pagination`、`Empty`、`Popconfirm`、`Upload`、`Select`、`Form`、`Result`、`Input`、`Spin`、`Tag`、`Alert`、`Button`、`Textarea`、`Radio` 等）统一接入 `LocaleProvider`（`zhCN` / `enUS`）；新增统一 `ConfigProvider` / `useConfig`、分段控制器 `Segmented` 与数字输入框 `InputNumber`。
  - **`@aura-react-comp/request`**：新增 `createRequest()` 多实例工厂、异步请求/响应多拦截器链、外部 `AbortSignal` 透传与取消/超时语义区分、可选固定/指数退避自动重试（`retry`）、过滤空查询参数及 `FormData`/`Blob` 原生请求体透传。
  - **`@aura-react-comp/cli`**：同步最新 146 条全包组件元数据索引、Skill 指南与 `llms.txt` 离线资产。

## 0.3.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。
- Updated dependencies [f820ac7]
  - @aura-react-comp/shared@0.1.1

## 0.3.0

### Minor Changes

- d603971: feat: 组件包 ESM 产物内置 'use client' 指令，Next.js App Router 等 SSR/RSC 环境开箱即用——Server Component 可直接渲染组件，无需手动标记。浏览器特有 API 均在 effect/事件回调/命令式方法中访问（带 typeof 守卫与回退值），并以 Node 环境 renderToString 回归测试锁住渲染期安全。shared/request 纯工具包不注入，保持 Server Component 可直接调用。

### Patch Changes

- d603971: fix: PieChart 传 centerContent 时不再叠加内置中心文本——环图内置「总计」文本由调用方完全接管中心区域，与 RingProgress 的 children 接管语义对齐。

## 0.2.0

### Minor Changes

- 6ff642b: 新增两个库：`@aura-react-comp/charts` 与 `@aura-react-comp/editor`。

  ## @aura-react-comp/charts（图表库）

  自研 SVG / Canvas 双渲染内核，不依赖任何第三方图表引擎：

  - **图表组件（18 个）**：LineChart、BarChart、AreaChart、PieChart、FunnelChart、
    WaterfallChart、ComboChart、ScatterChart、RadarChart、HeatmapChart、CandlestickChart、
    TreemapChart、TreeChart、SankeyChart、GraphChart、GaugeChart、RingProgress、Sparkline
  - **渲染内核**：刻度算法（1/2/2.5/5 × 10^n）、band / point / linear 三种坐标、路径生成器（linear / monotone / smooth / step、扇形、圆弧、圆角矩形、符号）、场景图与 Canvas 批量绘制
  - **主题**：运行时读取 Aura CSS 变量，默认为组件库主题；支持 `'dark'`、`createChartTheme` 局部覆盖与 `palette` 快捷替换；`data-theme` 切换后自动跟随
  - **无障碍**：SVG `role="img"` + 隐藏数据表，读屏器可读取真实数值
  - **配置式入口**：`<Chart option={...}>` 支持 ECharts 风格的常用子集，便于迁移与 AI 生成

  ## @aura-react-comp/editor（编辑器）

  基于 Tiptap / ProseMirror 的 headless 引擎封装，外观完全由 Aura 令牌驱动：

  - 行内样式（加粗/斜体/下划线/删除线/行内码/上下标/高亮/颜色/字号）
  - 块级（H1-H6、引用、分割线、对齐、代码块含语法高亮）
  - 列表与任务列表、表格（增删行列、列宽拖拽）、图片（URL / 上传）、链接
  - 工具栏、撤销重做、字数统计、只读模式、中英文语言包
  - `features` 开关同时作用于「扩展注册」与「工具栏」，关闭即彻底关闭
  - `onChange` 一次给出 html / json / text / 字数

  ## 大数据能力（新增）
  - **LTTB 降采样**：`sampling`（默认 800 点）。分桶取「与前后选中点构成三角形面积最大」的点，
    保住尖峰；多系列共用一套下标，避免折线错位
  - **dataZoom 缩略轴**：`dataZoom` / `defaultZoom` / `zoom`（受控）/ `onZoomChange`，
    支持拖手柄、拖窗口、点轨道跳转；窗口最窄 2%，窗口变化时 y 轴重新缩放
  - 动画状态机在数据点数变化时跳过插值，避免缩放时出现「从 0 长出来」

  ## 双轴（新增）

  `yAxisRight` + `series[].yAxisIndex` 支持第二根数值轴，右轴刻度独立、可与左轴量纲不同。
  只在「传了 yAxisRight」且「确有系列使用右轴」时才绘制，避免出现空轴。

  ## 动画（新增）
  - 入场与数据更新拆成两套机制：入场逐图元错峰生长，更新走值插值，**不再每次数据变化重播入场**
  - `animation` 支持配置对象：`duration` / `easing` / `stagger` / `delay`，内置 5 条缓动曲线
  - 默认改为 `easeOutQuint` + `stagger 0.35`，图元按序扫过而非同时弹起
  - 柱图从各自基线生长、饼图扇区顺时针依次展开、散点淡入、仪表盘弧与数字同步推进
  - 命中 `prefers-reduced-motion`、页面隐藏、或 rAF 不触发时自动落到终态（避免图表卡在起始帧）

  ## 文档

  每个组件都有独立文档页（含 2~4 个可运行 demo、完整 API 表格与设计说明），
  由 dumi 依据目录内的 `index.md` 自动生成路由与侧边栏菜单。

  两个包均已接入 monorepo 的类型检查、覆盖率、体积与产物冒烟门禁。
