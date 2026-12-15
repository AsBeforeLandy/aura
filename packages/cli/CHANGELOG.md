# @aura-react-comp/cli

## 1.0.1

### Patch Changes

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

## 0.1.5

### Patch Changes

- 8742381: v1.0.0 准入前全仓 11 包深度排雷、元数据标准化与 React 18/19 双版本贯通（0.x 预发验证）：

  - **全 11 包 React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 补齐 `"type": "module"` 与中文 README，将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"` 并开放 `react/react-dom: ">=18.0.0"`；
  - **全包元数据标准化**：全部 11 公开包统一补齐 `"type": "module"`、`"author"`、`"engines"`；`@aura-react-comp/business` 显式声明 `@ant-design/icons` peer 依赖；`@aura-react-comp/icons` 修正 `sideEffects` 防样式误裁剪；`@aura-react-comp/request` 移除冗余依赖兑现零依赖；
  - **31 项 P0 阻断与 40+ 项 P1 问题清零**：涵盖 `x`（流竞态/StrictMode/多工具审批死锁/`Sources` XSS/`XProvider` SSR/`Folder` `directoryTreeWidth` 与键盘导航）、`editor`（`editorProps` 透传/`onReady` 类型/上传守卫/Popover 防裁剪/暗色与国际化）、`charts` & `charts-3d`（`ParticleField` 显存与越界/`Bar3D` >300 柱/`Voxel3D` 更新与空数据/热力图渐变/堆叠面积下沿/隐藏画布膨胀/Infinity 防护）、`business` & `motion`（`PdfViewer` 异步竞态与显存/`CascaderPanel` 受控与右滚/`YearCalendar` 时区/`SearchForm` 折叠保值/`Reveal` 视口触发/`Timeline` 受控与清理/双轴暗色与 10 组件 `useReducedMotion`）、`request`（204/205 空响应与 `ERR_PARSE` 禁重试）、`shared`（`generateCSSVariables` 对齐与 `debounce.cancel()`）、`icons`（全量 74 图标 `forwardRef` 与无障碍）、`design`（`ThemeProvider`/`ConfigProvider` `defaultMode`）与 `cli`（提示词刷新、JSONC/TOML 解析加固与 `doctor` 退出码）。

## 0.1.4

### Patch Changes

- 67189bb: - `@aura-react-comp/design`（扩容至 60 组件）：
  - 新增 8 大 P1 基础组件：`Statistic`（含 `Countdown`）、`Timeline`（含 `Timeline.Item`）、`Image`（含 `Image.PreviewGroup`）、`List`（含 `List.Item` / `List.Item.Meta`）、`AutoComplete`、`Transfer`、`Anchor`、`Affix`，全量接入中英 i18n、60/60 `jest-axe` 无障碍与 Node SSR 回归；
  - `ThemeProvider` / `ConfigProvider` 新增 `scoped` 局部主题作用域隔离，嵌套实例不再污染全局 `document.documentElement`；
  - 切换 `esbuild` 转译大幅压降产物体积（60 组件全量 ESM 仅 `175.17 kB / 180 kB`）；
  - 修复 `Table` 的 `defaultPageSize` 初始化与 `Table.Summary fixed="top"` 吸顶层叠遮挡问题，并完成全仓 Demo 清理与 7 个组件实战 Demo 补强。
  - `@aura-react-comp/cli`：
    - 升级顶层 `:root` 令牌解析正则以兼容组合选择器；
    - 同步全仓 164 条最新组件离线 AI 元数据（含 8 大 P1 组件、6 大 P0 组件与 `AuroraWave3D`）。

## 0.1.3

### Patch Changes

- fb5b725: 完成 P4 1.0 准入前夜四线演进（Agent 运行时闭环、全功能 Table 与轻量 DatePicker、3D 极光氛围与离屏降帧、1.0 工程防线）：

  - **`@aura-react-comp/x`**：新增零依赖 Agent 运行时编排 Hook `useAgent`（支持多步推理循环、工具自动执行与耗时统计、`requiresApproval` 人工审批暂停与 `approveToolCall` / `rejectToolCall` 自动续跑、`maxSteps` 防死循环、`stop`/`reset`）；增强 OpenAI / Anthropic 流式适配器的 `tool_calls` 跨分片增量解析与 `onToolCall` 归并回调；升级官方 `examples/ai-agent-workbench` 真实接入 `useAgent`。
  - **`@aura-react-comp/design`**：新增全功能轻量数据表格 `Table`（列筛选多选/单选/搜索 `filterSearch`/树形 `filterMode="tree"`/自定义浮层、单/多列优先级排序、嵌套 `dataIndex`、统一 `onChange`、Checkbox/Radio 行选择与 `selections` 快捷下拉、`expandable` 展开行与 `children` 树形父子联动勾选 `checkStrictly`、`SELECTION_COLUMN`/`EXPAND_COLUMN` 列序占位、左右固定列、多级表头分组、`onCell` 单元格合并、`title`/`footer`/`Table.Summary` 总结栏、JSX `Table.Column`/`ColumnGroup`、响应式断点列、对象形态 `loading`/`ellipsis`、轻量虚拟滚动 `virtual` 与多位置分页）与零第三方日期库的选择器 `DatePicker`（原生 `Date` 42 格月历、`minDate`/`maxDate`/`disabledDate`、中英 `zhCN`/`enUS` 完整国际化）。
  - **`@aura-react-comp/charts-3d`**：新增令牌驱动自定义 GLSL ES 1.00 丝绸极光波浪背景组件 `AuroraWave3D`（自动跟随亮/暗模式与三套色板、鼠标微视差、`prefers-reduced-motion` 与 CSS 降级）；`Scene3D` 新增硬件性能分级 `performance` 与 `IntersectionObserver` 离屏自动暂停渲染 `pauseWhenHidden`，显著降低多 3D 同屏 GPU 负载。
  - **`@aura-react-comp/cli`**：同步最新全包组件元数据索引、Skill 指南与 `llms.txt` 离线资产。

## 0.1.2

### Patch Changes

- e17c37a: 完成 P3 四线演进（x 解耦 antd、charts 生产级交互、design 国际化闭环与高频组件、request 工业化升级）：

  - **`@aura-react-comp/x`**：彻底移除 `antd` 运行时与 `peerDependencies` 强依赖，成为全 React 生态独立可用的 Agentic UI 套件；`Folder` 切换为自研无障碍右键菜单浮层；`XProvider` 转为纯 Aura 令牌 + 轻量 `XLocale` / `useXContext()` 驱动，`buildXThemeConfig()` 返回纯数据 `{ dark, compact, algorithmNames, token }` 供宿主按需桥接。
  - **`@aura-react-comp/charts`**：新增 SVG/Canvas 双内核高清导出（`exportChartSvg` / `exportChartDataUrl` / `downloadChart` / `useChartExport`）、跨图表联动（`ChartSyncProvider` / `useChartSync` / `syncGroup`）、交互式图例筛选（`legend.selectable`）与移动端触摸 Tooltip；构建转译切换为 `esbuild` 进一步压降体积。
  - **`@aura-react-comp/design`**：将全量带文案存量组件（`Pagination`、`Empty`、`Popconfirm`、`Upload`、`Select`、`Form`、`Result`、`Input`、`Spin`、`Tag`、`Alert`、`Button`、`Textarea`、`Radio` 等）统一接入 `LocaleProvider`（`zhCN` / `enUS`）；新增统一 `ConfigProvider` / `useConfig`、分段控制器 `Segmented` 与数字输入框 `InputNumber`。
  - **`@aura-react-comp/request`**：新增 `createRequest()` 多实例工厂、异步请求/响应多拦截器链、外部 `AbortSignal` 透传与取消/超时语义区分、可选固定/指数退避自动重试（`retry`）、过滤空查询参数及 `FormData`/`Blob` 原生请求体透传。
  - **`@aura-react-comp/cli`**：同步最新 146 条全包组件元数据索引、Skill 指南与 `llms.txt` 离线资产。

## 0.1.1

### Patch Changes

- b8f3ba0: 完成 P2 四线综合演进（Agentic UI、工程减重与 a11y 门禁、3D 交互升级、DX 与离线资产同步）：

  - **`@aura-react-comp/x`**：`Sender` 新增 `/` 斜杠命令面板、`@` 上下文引用与顶部可关闭胶囊及剪贴板图片/文件粘贴；新增零依赖主流 AI SDK 流式适配器（`createOpenAIAdapter`、`createAnthropicAdapter`、`createVercelAIAdapter` 及纯解析器）；修复 `MarkdownContent` 链接无障碍透传。
  - **`@aura-react-comp/charts-3d`**：新增统一 2D 毛玻璃悬浮提示框原语 `Tooltip3D` 与防边缘溢出定位函数 `computeTooltip3DPosition`；`Scene3D` 新增 `showCameraControls` / `cameraPresets` 视角预设与复位控件；`Globe3D` 新增 `textureBaseUrl` 外部贴图零门槛交付方案。
  - **`@aura-react-comp/business`**：将 `pdfjs-dist` 从硬依赖降级为 `optional peerDependency` 按需动态加载，未用到 `PdfViewer` 的消费方不再被迫引入 PDF 引擎。
  - **`@aura-react-comp/design`**：补齐 `Input` 清除/密码切换、`Tag` 关闭/可选中、`Breadcrumb` 与 `Upload` 文件名的 Enter / Space 键盘无障碍支持。
  - **`@aura-react-comp/cli`**：离线 AI 元数据资产同步收录 `Tooltip3D`、`adapters` 与最新 `llms.txt` 能力说明。

## 0.1.0

### Minor Changes

- 首次公开发布 `@aura-react-comp/cli`（bin 命令 `aura`），面向 AI Agent 开发提供全 10 包（141 条元数据）零配置离线能力：
  - **MCP Server（`aura mcp`）**：9 个离线工具（含省 Token 意图检索 `aura_search` 与分域令牌查询 `aura_token`）、5 个标准 MCP Resources（`aura://llms.txt`、`aura://llms-full.txt`、`aura://llms-semantic.md`、`aura://tokens`、`aura://manifest`）与 2 个 Prompts（`aura-expert`、`aura-page-generator`）。
  - **10 大 AI Agent 工具一键适配（`aura init` / `aura skill` / `aura mcp-config` / `aura doctor`）**：原生支持 Agent Skills 开放标准（`<skill-name>/SKILL.md`）与 JSON / Codex TOML 安全合并，覆盖 Claude Code、OpenAI Codex、Google Antigravity、Tencent WorkBuddy、ZCode、Alibaba Qoder、ByteDance Trae（别名 `trea`）、Cursor、Windsurf 与 `.agents/skills`。
  - **全包离线终端查询（`aura search` / `list` / `doc` / `token`）**：构建期预打包全 10 个组件库文档、示例、公开类型、Design/X/Motion Tokens、LLMs 三件套与 4 份 Skills 到 `dist/assets/`，外部项目开箱离线可用。
