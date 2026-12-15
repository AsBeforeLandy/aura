# 更新日志

> 与仓库根目录的 `CHANGELOG.md` 及各包 `packages/*/CHANGELOG.md` 保持同步；以下为面向使用者的全仓版本与里程碑摘要，按时间倒序排列。

## 当前已发布包版本总览

| 包名                         | npm 最新版本 | 定位摘要                                                                          |
| ---------------------------- | :----------: | --------------------------------------------------------------------------------- |
| `@aura-react-comp/design`    |   `1.0.0`    | 60 个基础 UI 组件 + 双轴/局部隔离主题 + 全量中英 i18n（轻量自研，内置预编译 CSS） |
| `@aura-react-comp/x`         |   `1.0.0`    | 24 项独立 Agentic UI 套件（独立轻量，含 `useAgent` 与主流 SDK 适配器）            |
| `@aura-react-comp/charts`    |   `1.0.0`    | 18 个自研 SVG/Canvas 双内核 2D 图表（含导出、跨图联动、图例筛选与触摸 Tooltip）   |
| `@aura-react-comp/charts-3d` |   `1.0.0`    | `Scene3D` + `Tooltip3D` + 13 个 3D 图表/地球/网络/极光与蒲公英氛围组件            |
| `@aura-react-comp/business`  |   `1.0.0`    | 9 个中后台业务组件（`pdfjs-dist` 为可选 peerDependency）                          |
| `@aura-react-comp/motion`    |   `1.0.0`    | 30 个令牌驱动、全量支持 `prefers-reduced-motion` 的场景化动效组件                 |
| `@aura-react-comp/editor`    |   `1.0.0`    | 基于 Tiptap v3 / ProseMirror 的令牌主题富文本编辑器                               |
| `@aura-react-comp/cli`       |   `1.0.0`    | AI Agent 原生 CLI / MCP Server / Skills（支持 10 大 AI 编程工具，164 条离线资产） |
| `@aura-react-comp/icons`     |   `1.0.0`    | 75+ 紫罗兰图标系统与空状态/结果页插画（全量 `forwardRef` + 无障碍语义）           |
| `@aura-react-comp/request`   |   `1.0.0`    | 零依赖 Fetch 客户端（多实例、异步拦截器、外部 `AbortSignal`、指数退避重试）       |
| `@aura-react-comp/shared`    |   `1.0.0`    | 跨包共享工具函数、设计令牌与主题桥接工具                                          |

---

## 2026-12-14 · Aura `v1.1.0` 全景王牌深化（待发布 `1.1.0`）

> 同步落地三大增量方向：`@aura-react-comp/x` 4 大 AI 王牌组件、`@aura-react-comp/design` 5 大 P2 基础组件扩容至 **65 组件**、以及 `@aura-react-comp/charts` & `charts-3d` 数据大屏场景化与 2D ↔ 3D 双向跨图联动；两大官方 Starter 同步升级至 `^1.0.0`。

### 新增

- **`@aura-react-comp/x` 4 大 Agentic UI 王牌组件（24 → 28 项）**：
  - **`DiffViewer`**：AI 代码修改对比与审阅卡片（Unified / Split 双视图、LCS 逐行 diff、变更统计、状态徽标与一键 Accept/Reject/Copy）；
  - **`TaskGraph`**：多 Agent 协同任务图与状态流水线（纵/横布局、嵌套子任务、总进度/耗时/Token 汇总、展开日志与失败重试）；
  - **`VoiceInput`**：基于浏览器原生 Web Speech API 的零依赖语音输入与声波动画（实时转写、超时保护、降级与无缝嵌入 `Sender`）；
  - **`TokenUsage`**：上下文窗口与 Token 消耗仪表条（Input/Cached/Output/Reasoning 多段占比、费用估算、紧凑模式与高水位压缩回调）。
- **`@aura-react-comp/design` 5 大 P2 基础组件扩容至 65 组件（65/65 无障碍零违规 + SSR 回归）**：
  - **`ColorPicker`**（HSB 画板 / Hue & Alpha 滑条 / 预设色板 / HEX-RGB-HSB 互转）、**`Watermark`**（高 DPR Canvas/SVG 水印 + `MutationObserver` 防篡改）、**`FloatButton`**（含 `FloatButton.Group` 与 `FloatButton.BackTop`）、**`Tour`**（Portal + SVG 镂空遮罩分步新手指引）、**`QRCode`**（零依赖纯 SVG/Canvas 二维码生成器 + 状态遮罩）。
- **`@aura-react-comp/charts` & `@aura-react-comp/charts-3d` 数据大屏场景化**：
  - 新增 **`KpiCard`**（趋势徽章、迷你 Sparkline、目标进度与交互态）与 **`DashboardGrid` / `DashboardPanel`**（12 栏响应式大屏栅格与一键导出面板）；
  - 为 8 个非直角 2D 图表（Funnel / Waterfall / Heatmap / Candlestick / Treemap / Tree / Sankey / Graph）补齐 `usePlotPointer` 移动端触摸支持与 `size.width === 0` 首帧防闪烁；
  - 新增 **`useChart3DSync`** 并接入 `Bar3D` / `Pie3D` / `Scatter3D` / `Radar3D` 的 `syncGroup` 属性，实现 2D ↔ 3D 双向跨图实时高亮联动。

---

## 2026-12-14 · Aura `v1.0.0` 首个正式稳定版发布 🎉

> 全部 **11 个公开包**正式升版 **`1.0.0`**（全链路 OIDC Trusted Publisher + SLSA Provenance 签发），进入 SemVer 2.0.0 稳定维护周期；完整升级指引与公共 API 冻结契约见 [1.0 升级指南](/guide/migration-v1)。

### 里程碑基线

- **全 11 包 100% React 18 & 19 双版本兼容**：含 `@aura-react-comp/charts-3d`（`@react-three/fiber` `^8.17.10 || ^9.0.0`）在内，全仓通过 React 18 与 React 19 构建及单元测试矩阵；
- **全仓质量防线**：9 步 `pnpm verify` 门禁、179 个测试文件 / **2,383 条单测**（全仓语句覆盖率 **91.51%**）、`design` **60/60 `jest-axe` 无障碍零违规**、Node SSR 回归、Playwright **14/14 真浏览器与 WebGL 冒烟**、2/2 消费侧 Starter `.tgz` 真实构建全部通过；
- **公共 API 冻结**：全部 11 包 `package.json#exports`、公共 TypeScript 类型与 `--aura-*` / `--aura-x-*` / `--aura-motion-*` 令牌正式冻结，在 `1.x` 周期内保持向后兼容。

---

## 2026-12-13 · `v1.0.0` 准入全仓深度体检、31 项 P0 清零与 React 19 全 11 包贯通（`0.x` 预发验证）

> 面向 `v1.0.0` 正式稳定版准入，先以 `0.x` 版本在生产链路完成全部 11 个公开包的源码级稳定性体检、31 项 P0 阻断缺陷与 40+ 项 P1 问题清零、全包元数据标准化与 React 18/19 双版本贯通验证；同步发布 [1.0 升级指南](/guide/migration-v1)。

### 重大改进与破坏性依赖调整

- **全 11 包 100% React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"`，放宽 `react/react-dom: ">=18.0.0"`，并升级 `.github/workflows/compat-react19.yml` 全量覆盖全部 11 个公开包构建与单测；补齐 `"type": "module"`、`"author"` 与中文 `README.md`。
- **`@aura-react-comp/business` 消除幽灵依赖**：在 `peerDependencies` 显式声明 `@ant-design/icons >= 5.0.0`，保障 pnpm 严格模式下零模块缺失。
- **全 11 包 `package.json` 元数据冻结标准化**：统一补齐 `"type": "module"`、`"author"`、`"engines"`（`^20.19.0 || ^22.13.0 || >=24`）；`icons` 修正 `"sideEffects": ["**/*.css"]` 防止样式被 tree-shake；`request` 移除未使用的 `@aura-react-comp/shared` 兑现零依赖；`cli` 补齐 `exports`。

### 核心修复与质量加固

- **`@aura-react-comp/x` & `@aura-react-comp/editor`**：
  - 修复 `useXStream` StrictMode 永久卡死、并发流竞态与流释放/UTF-8 尾帧截断；修复 `useXChat` 卸载未中止、同步重入双发与 `resolveDefault` 异常未捕获；修复 `useAgent` 多工具并发审批死锁与残留待审批项；
  - `Sources` 增加 URL 协议白名单防御 `javascript:` XSS 并支持行内浮层键盘 Tab 访问；`XProvider` 修复 SSR 水合失配；`Folder` 修正公开属性 `directoryTreeWidth`（保留旧名回退）并补齐 Tree 键盘导航；`Mermaid` 锁定 `securityLevel: 'strict'` 与 `useId()`；`Conversations`/`Sender` 补齐 ARIA 与交互关闭；
  - `Editor` 透传 `editorProps`、收窄 `onReady` 类型、补齐图片上传异常与销毁守卫、移除误删表风险与 Popover 裁剪、全量联动中英 `locale`、修复暗色 `mark` 对比度与 `.hljs-*` 全局样式隔离，补齐 `Editor` 与 `Suggestion` `jest-axe` 无障碍单测。
- **`@aura-react-comp/charts` & `@aura-react-comp/charts-3d`**：
  - 修复 `ParticleField` `linkGeometry` GPU 显存泄漏与连线缓冲区越界崩溃、接入 `useRenderActive` 与 `ErrorBoundary`；修复 `Bar3D` >300 柱实例化默认压扁不可见；修复 `Voxel3D` 二次更新体素消失与空数据点击崩溃；优化 `Globe3D` / `Scatter3D` / `Ribbon3D` / `AuroraWave3D` / `DandelionField` / `Scene3D` 纹理与生命周期；
  - 修复 `HeatmapChart` 默认色阶无渐变、`toNumber`/`extentOf`/`ticksFn` 拦截 `Infinity` 与防死循环、`canvas.ts` 隐藏容器尺寸指数膨胀、`CartesianChart` 堆叠面积图下沿错画至 0 基线、右轴精度与 `dataZoom` 拖拽粘滞，以及 `Tooltip`/`ScatterChart`/`PieChart`/`RadarChart`/`CandlestickChart`/`useChartTransition`/`Chart`/`export` 等多项边界。
- **`@aura-react-comp/business` & `@aura-react-comp/motion`**：
  - 修复 `PdfViewer` 切 URL 错位销毁、渲染取消与 canvas 显存释放；修复 `CascaderPanel` 受控半选、自动右滚 `scrollRef` 与动态选项解析；修复 `YearCalendar` 西半球时区月份错位与键盘可达性；修复 `SearchForm` 折叠丢值；修复 `useDragSelect` 竞态、`ModalForm` 重置与防重入、`BusinessProvider` SSR 水合与全包 `[data-mode='dark']` 暗色适配；
  - 修复 `Reveal` `animate` 覆盖 `whileInView` 失效、`Timeline` 补 `playing` 受控与 `useSequence` 清理、`motion/tokens.css` 双轴暗色卡片白底，为 10 个动效组件统一补齐 `useReducedMotion()` 降级并修复 `Cursor`/`Confetti`/`FocusRing`/`NumberTicker`/`SplitText`/`Typewriter`/`Draggable`/`Parallax`/`ScrollDriven`/`LottiePlayer`/`TypingDots`/`Marquee`。
- **`@aura-react-comp/request` / `shared` / `icons` / `cli` / `design`**：
  - `request` 修复 `204/205` 空响应 JSON 报错与 `ERR_PARSE` 误重试、`waitRetry` 取消响应、`GET` 跳过 `Content-Type`、退避上限与 `setDefaults` headers 合并；
  - `shared` 修复 `generateCSSVariables()` `px` 单位与 kebab-case 与 `tokens.css` 100% 一致，为 `debounce` 补 `.cancel()`，`isEmpty` 正确支持 `Map`/`Set`/`Date`/`RegExp`；
  - `icons` 全量 74 图标重构为 `forwardRef` + `focusable="false"` + 规范无障碍语义；
  - `design` `ThemeProvider`/`ConfigProvider` 补齐 `defaultMode`；
  - `cli` 刷新 `expert.ts` 事实、加固 JSONC/TOML 解析与 `doctor` 非零退出码。

---

## 2026-12-11 · `@aura-react-comp/design` P1 扩容至 60 组件与工程瘦身（`0.7.0`）

> 已通过 OIDC 发布并签发 SLSA Provenance：`@aura-react-comp/design@0.7.0`、`@aura-react-comp/cli@0.1.4`、`@aura-react-comp/x@0.6.3`、`@aura-react-comp/business@0.4.5`。新增 8 大中后台高频 P1 组件将基础组件库扩容至 **60 组件**，同时完成 `esbuild` 产物无损瘦身、局部主题作用域隔离、Demo 全仓整理与 AI 离线资产同步。

### 新增

- **8 大 P1 基础组件（零外部 UI 库依赖，全量纳入 60/60 `jest-axe` 无障碍与 Node SSR 回归）**：
  - **`Statistic`（含 `Statistic.Countdown`）**：关键统计数值展示（千分位/精度/前后缀/自定义格式化/骨架 loading）与精准实时倒计时；
  - **`Timeline`（含 `Timeline.Item`）**：语义化时间轴，支持 `items`/`children` 双模式、`left`/`alternate`/`right` 排布、时间戳 `label`、自定义圆点、`pending` 与 `reverse` 倒序；
  - **`Image`（含 `Image.PreviewGroup`）**：图片容错/占位与 Portal 预览器（缩放、滚轮、左右旋 90°、水平/垂直翻转、ESC/Focus Trap，支持 `PreviewGroup` 多图键盘切换与计数）；
  - **`List`（含 `List.Item` / `List.Item.Meta`）**：通用列表容器，支持横/竖排、`actions`/`extra`、`Spin` 加载、`grid` 栅格、`Pagination` 分页与 `requestAnimationFrame` 合帧轻量虚拟滚动；
  - **`AutoComplete`**：Portal 防裁切自动完成输入，支持平铺/分组建议、自定义过滤、`backfill` 键盘回填、自定义 `children` 输入控件与完整 `combobox`/`listbox` ARIA 导航；
  - **`Transfer`**：双栏穿梭框，支持受控/非受控、搜索筛选、带 `indeterminate` 半选的全选、`oneWay` 单向模式、分页与自定义渲染/页脚；
  - **`Anchor`**：页面目录锚点导航，支持多级嵌套、`vertical`/`horizontal` 方向与活动指示条、`requestAnimationFrame` 滚动监听高亮与 `affix` 吸顶；
  - **`Affix`**：滚动固钉组件，采用 `requestAnimationFrame` + `ResizeObserver` 防抖动占位，支持 `offsetTop`/`offsetBottom` 与自定义滚动容器。
- **局部主题作用域隔离**：`ThemeProvider` 与 `ConfigProvider` 新增 `scoped` 属性，嵌套实例默认自动隔离在 `.aura-theme-scope` 容器上而不再覆盖全局 `document.documentElement`；`tokens.css` 补齐 `[data-mode="light"][data-palette="violet"]` 以支持暗色下的局部亮色区块。
- **文档与 Demo 体验增强**：清理全部 29 个历史 `*-2.tsx` 与孤儿重复 Demo，为 `Modal` / `Drawer` / `Popover` / `ConfigProvider` / `Spin` / `Progress` / `Skeleton` 补齐 7 个实战 Demo；同步更新组件总览索引（60 组件）、`public/llms.txt` 与 `@aura-react-comp/cli` 离线 AI 元数据（含 `AuroraWave3D`）。

### 性能与修复

- **产物体积显著压降**：`@aura-react-comp/design` 构建转译由 `babel` 切换为 `esbuild`，在扩容 8 大组件（52 → 60 组件）后总包体仍远低于 `180 kB` 预算；
- **边界修复**：`Table` 分页初始化支持读取 `defaultPageSize`；`Table.Summary fixed="top"` 改为紧贴表头下方渲染并自动测量表头高度防粘性层叠遮挡；`@aura-react-comp/charts` 导出单测由固定延时改为 `waitFor` 消除高并发时序抖动。

---

## 2026-12-05 · `@aura-react-comp/design` 1.0 全量完备度升级（`0.6.0`）

> 已通过 OIDC 发布并签发 SLSA Provenance：`@aura-react-comp/design@0.6.0`、`@aura-react-comp/x@0.6.2`、`@aura-react-comp/business@0.4.4`。面向企业级生产标准，一次性完成全包 **52 个基础组件**的横切架构统一、17 项源码缺陷清零、存量短板组件深度增强以及 6 大核心基础组件新增。

### 新增

- **6 大核心基础组件（零外部 UI 库依赖，支持双轴主题与中英 i18n）**：
  - **`Grid`（`Row` / `Col`）**：24 栏响应式栅格系统（`gutter` 单值/数组/响应式断点、`span`/`offset`/`order`/`push`/`pull`/`flex` 与 `xs~xxl` 纯 CSS 媒体查询）；
  - **`Descriptions`（含 `Descriptions.Item`）**：详情页只读键值对列表（`items` 数据驱动与 children 双模式、`bordered`、水平/垂直布局、响应式 `column` 与 `span`）；
  - **`TimePicker`**：零第三方库时间选择器（Portal 防裁切、24/12 小时制、`hourStep`/`minuteStep`/`secondStep`、`disabledTime`、`showNow`）；
  - **`Tree`**：树形控件（`checkable` 父子级联与半选 `indeterminate`、`checkStrictly`、`showLine`/`showIcon`、`filterTreeNode`、`fieldNames`、完整方向键导航）；
  - **`TreeSelect`**：树选择器（Portal 防裁切、单/多选、`treeCheckable`、`showSearch` 保留祖先路径与自动展开、`maxTagCount`、`status`）；
  - **`Cascader`**：级联选择器（Portal 防裁切、`click`/`hover` 多级联展、单/多选、`changeOnSelect`、`showSearch` 扁平路径搜索、`displayRender`、`status`）。
- **核心存量组件企业级能力补齐**：
  - **`DatePicker` & `DatePicker.RangePicker`**：新增区间选择器 `RangePicker`、`picker="date|month|year|quarter"`、年月标题快捷面板、`showTime` 时分秒、`presets` 与日历方向键导航；
  - **`Select`**：新增 `OptGroup` 分组、`mode="tags"`、`optionRender`/`tagRender`/`dropdownRender`、轻量 `virtual` 虚拟滚动、`status` 与受控 `open`；
  - **`Modal` / `Drawer` / `Message` / `Notification`**：新增 `Modal.confirm/info/success/warning/error`、`Modal.useModal()`、`message.useMessage()`、`notification.useNotification()`、`maxCount`、`pauseOnHover`、焦点陷阱 `useFocusTrap`、嵌套 ESC 栈隔离与 `Drawer` 多级 `push` 联动；
  - **`Tabs` / `Typography` / `Layout` / `Button` / `Card` / `Upload` 等**：补齐 `Tabs` 增删与 4 方位、`Typography` 复制/编辑/多行省略与 `Link`、`Layout.Sider` 受控折叠与 `breakpoint`、`Button` `danger`/`ghost`/`shape`/`iconPosition`、`Card.Meta`/`Grid`/页签、`Upload` XHR 进度条与 `children` 触发器、`Radio.Button`、`Badge.Ribbon`、`Space.Compact`、`Skeleton.Node`、`Progress` 分段/多段/渐变、`ConfigProvider` `componentDisabled`/`direction`/`getPopupContainer`。

### 修复

- **统一浮层 Portal + 12 方位自动翻转防裁切**：下沉 `useAnchoredOverlay` 至 `_utils/overlay.ts`，将 `Select`、`DatePicker`、`RangePicker`、`Dropdown`、`Popover`、`Popconfirm`、`Tooltip`、`TimePicker`、`TreeSelect`、`Cascader` 全部迁入 Portal + 视口防裁切定位；
- **修复 17 项源码级交互/样式缺陷**：含 `Form` `validateTrigger="onBlur"` 锁死输入、打通 `FormItemStatusContext` 校验红框与全控件 `FormDisabledContext`/`useComponentSize`/`useLocale` 级联、`Layout` 暗色白底白字故障、6 组件硬编码紫色光晕清零、`<Badge dot>` 不显示、`Slider` range `onChangeComplete` 单值错误、`Upload` 受控并发覆写与 `createObjectURL` 泄漏、`Menu` inline 点外部误收起、`Dropdown` ref 失效与 timer 泄漏、`Spin` delay 依赖缺失、`Checkbox` 原生 `indeterminate`、`Radio` 单用与键盘导航、`Collapse` 动态高度裁剪、`Layout` 地标无障碍违规；全量 52 组件达成 100% `jest-axe` 无障碍基线覆盖。

---

## 2026-12-03 · P4 1.0 准入前夜

> 已通过 OIDC 发布并签发 SLSA Provenance：`@aura-react-comp/design@0.5.1`、`@aura-react-comp/x@0.6.1`、`@aura-react-comp/charts-3d@0.5.1`、`@aura-react-comp/charts@0.4.1`、`@aura-react-comp/business@0.4.3`、`@aura-react-comp/cli@0.1.3`。

### 新增

- **`@aura-react-comp/x` Agent 运行时闭环**：
  - 新增零依赖 `useAgent` Hook：一行编排多步模型推理循环、免审工具自动执行与耗时统计、`requiresApproval` 人工审批暂停 → `approveToolCall` / `rejectToolCall` 自动续跑、`maxSteps` 防死循环、`stop`/`reset` 与卸载自动 abort；
  - 增强 OpenAI（Chat Completions / Responses API）与 Anthropic 流式适配器，新增 `tool_calls` 跨分片增量解析与 `onToolCall` 归并回调；
  - 升级官方样板 `examples/ai-agent-workbench` 接入真实 `useAgent` 驱动。
- **`@aura-react-comp/design` 核心中后台组件补齐**：
  - 新增全功能数据表格 **`Table`**（列筛选多选/单选/搜索 `filterSearch`/树形 `filterMode="tree"`/自定义浮层、单/多列优先级排序、嵌套 `dataIndex`、统一 `onChange`、Checkbox/Radio 行选择与 `selections` 快捷下拉、`expandable` 展开行与 `children` 树形父子联动勾选 `checkStrictly`、`Table.SELECTION_COLUMN` / `EXPAND_COLUMN` 列序占位、`fixed` 左右固定列、`column.children` 多级分组表头、`onCell` 单元格合并、`title`/`footer`/`Table.Summary` 总结栏、JSX `<Table.Column>`/`<Table.ColumnGroup>`、响应式列 `responsive`、对象形态 `loading`/`ellipsis` 与轻量纵向虚拟滚动 `virtual`，配套 14 个实战 Demo）；
  - 新增零第三方日期库的选择器 **`DatePicker`**（原生 `Date` 42 格月历、`minDate`/`maxDate`/`disabledDate`、完整 `zhCN`/`enUS` 国际化与 `role="dialog"` 无障碍）。
- **`@aura-react-comp/charts-3d` 旗舰极光背景与 GPU 离屏优化**：
  - 新增令牌驱动自定义 WebGL1 / GLSL ES 1.00 丝绸极光波浪背景 **`AuroraWave3D`**（随亮/暗模式与三套色板联动、鼠标微视差、支持叠加前景 `children` 与 `prefers-reduced-motion` / CSS 降级）；
  - `Scene3D` 新增硬件性能分级 `performance`（`'auto' | 'high' | 'low'`）与 `IntersectionObserver` + `visibilityState` 离屏自动暂停渲染 `pauseWhenHidden`。
- **1.0 准入工程防线**：
  - 新增 `.github/workflows/compat-react19.yml`：React 19 兼容性验证矩阵（验证除 R3F v8 锁定 React 18 的 `charts-3d` 外全部核心包）；
  - 新增 `scripts/verify-examples-build.mjs` 与 `.github/workflows/examples.yml`：基于本地真实 `.tgz` 依赖闭包验证消费侧 Starter 的 `skipLibCheck: false` 与 `vite build`；
  - Playwright 真浏览器 E2E 扩展至 **12 条**（补齐 `AuroraWave3D`、`Table` 14 个 Demo 及筛选浮层防裁切与 `DatePicker` 渲染边界断言），全仓单测达 **160 文件 / 2,061 用例**（语句覆盖率 **86.84%**）。

### 修复

- 修复 `DatePicker`、`InputNumber` 与 `ConfigProvider` 文档 Demo 在双列预览卡中未折行导致的横向溢出与跨卡片叠压重影，并将 `DatePicker` 默认宽度收敛至 `196px`；
- 修复 E2E 首页用例在 `domcontentloaded` 瞬间的 SPA 水合竞态；同步校准 `README.md`、工具链、规范与更新日志基线数据。

---

## 2026-12-02 · P3 独立化与生产级交互

> 已通过 OIDC 发布并签发 Provenance：`@aura-react-comp/x@0.5.0`、`@aura-react-comp/charts@0.4.0`、`@aura-react-comp/design@0.4.0`、`@aura-react-comp/request@0.2.0`、`@aura-react-comp/business@0.4.1`、`@aura-react-comp/charts-3d@0.4.1`、`@aura-react-comp/cli@0.1.2`。

### 重大改进

- **`@aura-react-comp/x` 彻底解耦 `antd` 强依赖**：移除 `peerDependencies.antd` 与全部源码/产物 `antd` 引用；`Folder` 切换为自研无障碍右键菜单浮层；`XProvider` 转为纯 Aura 令牌 + 轻量 `XLocale` / `useXContext()` 驱动，`buildXThemeConfig()` 返回纯数据结构 `{ dark, compact, algorithmNames, token }`。

### 新增

- **`@aura-react-comp/charts` 生产级交互**：新增 SVG/Canvas 双内核高清导出（`exportChartSvg` / `exportChartDataUrl` / `downloadChart` / `useChartExport`）、跨图表联动（`ChartSyncProvider` / `useChartSync` / `syncGroup`）、交互式图例筛选（`legend.selectable`）与移动端触摸 Tooltip；构建转译切换为 `esbuild` 进一步压降体积。
- **`@aura-react-comp/design` 国际化闭环与高频组件**：将 `Pagination`、`Empty`、`Popconfirm`、`Upload`、`Select`、`Form`、`Result`、`Input`、`Spin`、`Tag`、`Alert`、`Button`、`Textarea`、`Radio` 全量接入 `LocaleProvider`（`zhCN` / `enUS`）；新增统一 **`ConfigProvider`**、分段控制器 **`Segmented`** 与数字输入框 **`InputNumber`**。
- **`@aura-react-comp/request` 工业化升级**：新增 `createRequest()` 多实例工厂、异步请求/响应多拦截器链、外部 `AbortSignal` 透传与超时/主动取消语义区分、可选固定/指数退避自动重试（`retry`）及 `FormData`/`Blob` 原生请求体透传。
- **消费侧生态与 E2E 补盲**：新增官方 3D 运营指挥大屏样板 `examples/charts-3d-dashboard` 与静态消费校验脚本 `scripts/check-examples.mjs`（正式纳入 9 步 `pnpm verify` 与 `ci.yml`）；Playwright E2E 扩充至 10 条（补齐 `Radar3D`/`Scene3D`、`Theme Studio`、`ArtifactPanel`、`Editor`）。

---

## 2026-12-02 · P2 Agentic UI、无障碍门禁与 3D 交互

> 已通过 OIDC 发布并签发 Provenance：`@aura-react-comp/x@0.4.0`、`@aura-react-comp/charts-3d@0.4.0`、`@aura-react-comp/business@0.4.0`、`@aura-react-comp/design@0.3.1`、`@aura-react-comp/cli@0.1.1`。

### 新增

- **`@aura-react-comp/x`**：`Sender` 新增 `/` 斜杠命令面板、`@` 上下文引用胶囊与 `onPasteFiles` 剪贴板粘贴；新增零依赖主流 AI SDK 适配器（`createOpenAIAdapter`、`createAnthropicAdapter`、`createVercelAIAdapter`）。
- **`@aura-react-comp/charts-3d`**：新增毛玻璃悬浮提示框原语 **`Tooltip3D`**、`Scene3D` 相机视角预设与平滑复位控件（`showCameraControls` / `cameraPresets`），以及 `Globe3D` 自托管/CDN 贴图配置 `textureBaseUrl`。
- **`@aura-react-comp/business` 减重**：将 `pdfjs-dist` 降级为 `optional peerDependency` 并改为按需动态 `import('pdfjs-dist')`，未使用 `PdfViewer` 的项目不再被迫下载 PDF 引擎。
- **质量与无障碍硬门禁**：启用 `eslint-plugin-jsx-a11y` 25 条静态无障碍规则（补齐 `Input`/`Tag`/`Breadcrumb`/`Upload` 键盘可访问性）；完成全仓历史 Prettier 格式化并登记 `.git-blame-ignore-revs`，将全量 `format:check` 与 `scripts/check-ci-sync.mjs` 纳入 CI 门禁。
- **DX 与社区基建**：文档站新增在线 **Theme Studio**（`/guide/theme`）；新增 AI 工作台样板 `examples/ai-agent-workbench`、`CONTRIBUTING.md`、`SECURITY.md` 与 Issue/PR 模板。

---

## 2026-12-01 ~ 12-02 · P0/P1 核心补齐与 `@aura-react-comp/cli` 首发

> 已发布：`@aura-react-comp/cli@0.1.0`、`@aura-react-comp/design@0.3.0`、`@aura-react-comp/x@0.3.0`、`@aura-react-comp/charts-3d@0.3.1`、`@aura-react-comp/business@0.3.2`。

### 新增

- **`@aura-react-comp/cli@0.1.0` 首次公开发布**：预编译全包 140+ 组件元数据、Tokens、LLMs 与 Skills 离线资产进包产物，零配置支持外部项目执行 `npx @aura-react-comp/cli mcp` / `skill` / `doctor`；全面适配 Claude Code、Codex、Antigravity、WorkBuddy、ZCode、Qoder、Trae、Cursor、Windsurf、`.agents` 10 大 AI 编程工具。
- **`@aura-react-comp/design@0.3.0`**：新增 **`Modal`**、**`Drawer`**、**`Popover`**、**`Skeleton`**、**`Progress`** 5 个高频组件与轻量国际化 **`LocaleProvider`**（`zhCN` / `enUS`）。
- **`@aura-react-comp/x@0.3.0`**：新增 **`ToolCallCard`**（MCP/工具调用五态卡片 + 人工审批）与 **`ArtifactPanel`**（代码/HTML 沙箱/Markdown 分屏预览工作台）。
- **工具链与真浏览器防线**：升级 `pnpm 7.33.7` → **`pnpm 10.34.9`**（`lockfileVersion: 9.0`）；全部 GitHub Actions 升级至 Node 24 原生版本；新增 Playwright 真实浏览器与 WebGL 冒烟工作流（`.github/workflows/e2e.yml`）及 `.github/dependabot.yml`；清零全部存量 ESLint 警告并开启 `--max-warnings=0`。

---

## 2026-11-23 ~ 11-27 · 包名定型、Next.js RSC 与 3D 图表矩阵

> 已发布：`@aura-react-comp/design@0.1.0 → 0.2.1`、`@aura-react-comp/charts-3d@0.1.0 → 0.3.0`、`@aura-react-comp/charts@0.3.1`、`@aura-react-comp/editor@0.3.1`、`@aura-react-comp/motion@0.3.2`。

### 重大变更

- **基础组件包正式定名**：`@aura-react-comp/ui` 更名为 **`@aura-react-comp/design`**，独立版本线从 `0.1.0` 起步。

### 新增

- **Next.js App Router / RSC 开箱即用**：构建后处理脚本 `scripts/add-use-client.mjs` 自动为 8 个客户端组件包的全部 ESM JS 产物注入 `'use client'` 指令；`scripts/postbuild-dts.mjs` 自动补齐 `.d.ts` 相对引用扩展名，全面兼容 TypeScript `node16` / `nodenext` 解析模式。
- **`@aura-react-comp/charts-3d` 全面扩充**：新增 **`Pie3D`**、**`Ribbon3D`**、**`Funnel3D`**、**`Radar3D`**、**`Globe3D`**（地球纹理 + 瑞利大气散射 + 飞线）、**`Network3D`**（三维关系网络）与 **`DandelionField`**（蒲公英风场粒子背景）。
- **`@aura-react-comp/design` `Form` 全面升级**：重构 `FormStore` 引擎，支持 `warningOnly`、`messageVariables`、嵌套字段校验、`FormProvider`、`ErrorList`、`disabled` 级联与 `useForm` 稳定实例。

### 修复

- 修复 `PieChart` 传入 `centerContent` 时叠加内置中心文本、`Badge` 独立模式样式失效与 `Slider` 单值选段宽度为 0 等问题。

---

## 2026-11-04 ~ 11-22 · 四大生态包与双轴主题体系

> 陆续发布：`@aura-react-comp/charts`、`@aura-react-comp/charts-3d`、`@aura-react-comp/editor`、`@aura-react-comp/motion`。

### 新增

- **双轴主题体系**：`ThemeProvider` 升级为 `data-mode`（`light | dark`）× `data-palette`（`violet | ocean | sunset`）双轴驱动，全包组件、图表、3D 场景与文档站壳层实现运行时无缝联动。
- **`@aura-react-comp/charts`**：自研零第三方图表依赖的 SVG / Canvas 双内核 2D 图表库，交付 18 个图表与 `<Chart option>` 配置式入口，支持 LTTB 大数据降采样与 `dataZoom` 缩略轴。
- **`@aura-react-comp/charts-3d`**：新增基于 Three.js + React Three Fiber 的三维可视化包，首批交付 `Scene3D`、`Bar3D`、`Scatter3D`、`Surface3D`、`Voxel3D` 与 `ParticleField`。
- **`@aura-react-comp/editor`**：基于 Tiptap v3 / ProseMirror 封装富文本编辑器与独立工具栏，支持表格框选合并/拆分与单元格垂直对齐。
- **`@aura-react-comp/motion`**：交付 30 个令牌驱动场景化动效组件，过渡默认弹簧化并支持内层滚动容器识别。
- **`@aura-react-comp/icons`**：收编 Purple Icon System v1.2 色彩规范。

---

## 2026-10-08 · 包名迁移与发布链路落成

### 破坏性变更

- **npm 包名全部更换**：`@aura/*` → `@aura-react-comp/*`（例：`@aura/ui` → `@aura-react-comp/ui`，后于 `2026-11-23` 定名为 `@aura-react-comp/design`；`@aura/x` → `@aura-react-comp/x`）。原因是 npm 要求 scope 必须与组织名一致。迁移仅针对包标识符，样式类名、CSS 变量（`--aura-*`）、CLI 命令名与品牌名均未变动。

  ```diff
  - import { Button } from '@aura/ui';
  - import '@aura/ui/style.css';
  + import { Button } from '@aura-react-comp/design';
  + import '@aura-react-comp/design/style.css';
  ```

### 新增

- 首批 6 个包**首次发布到 npm**，版本 `0.1.0`：`shared` / `request` / `icons` / `ui`（现 `design`）/ `business` / `x`
- 引入 **changesets** 管理各包版本与 CHANGELOG，不再手改版本号
- 新增 `.github/workflows/release.yml`：CI 自动发布（main 直发 + changesets + OIDC provenance 供应链声明）
- 新增「[发布流程](/guide/releasing)」指南页与「[工程化工具链](/guide/toolchain)」指南页

### 修复

- 补齐各包缺失的 npm 元数据（`repository` / `homepage` / `bugs` / `publishConfig` / `keywords` / `author`）与 `scripts/sync-license.mjs` 自动同步 `LICENSE`

---

## 2026-09-17 · PdfViewer 与 `@aura-react-comp/x` 起步

### 新增

- 第 9 个业务组件 **`PdfViewer`**：pdf.js 渲染，支持缩放 / 旋转 / 平移 / 翻页 / 错误重试，默认 A4 宽度与自适应宽度
- 新增 **`@aura-react-comp/x`**（AI 对话组件库）：交付 `XProvider`、`useXStream`、`useXChat`、`Bubble` / `Bubble.List`、`Sender`、`MarkdownContent`、`Welcome`、`Prompts`、`Suggestion`、`Think`、`ThoughtChain`、`Actions`、`Conversations`、`Attachments`、`FileCard`、`Folder`、`Sources`、`CodeHighlighter`、`Mermaid`、`XNotification`
- 文档站界面精修与 46 个组件文档全量体检补全

### 修复

- 探测并自动修复 umi/dumi 运行时 `Promise.try` 不转发参数导致的 `PdfViewer` 加载失败；升级 `pdfjs-dist` 至 `6.x`

---

## 2026-09-12 · UI 补全与规范基线

### 新增

- 补齐 6 个未生效 prop（`Menu.collapsible` / `subKey`、`Input.Search.searchButtonText`、`Dragger.children`、`Upload.action` / `headers`）
- 新增「[开发规范与性能指标](/guide/standards)」文档

### 修复

- 各包显式声明构建目标 `chrome: 80`，构建产物体积大幅收窄；选区遮罩的 `color-mix` 收敛为令牌

---

## 2026-09-11 · 业务组件与工程化门禁

### 新增

- 业务组件 **`WeekTimeRange`** / **`YearCalendar`** / **`CascaderPanel`**
- 工程化门禁：ESLint（flat config）+ Prettier + commitlint + husky + `size-limit` + `jest-axe` 无障碍测试基线 + 覆盖率阈值；文档侧边栏改为由 frontmatter 自动生成

### 修复

- 从 `.d.ts` 剥离样式副作用导入，解决消费方 `skipLibCheck: false` 报错；ESLint 存量 172 条告警清零

---

## 2026-09-10 · 业务包起步

### 新增

- 新增 `@aura-react-comp/business` 业务组件包，交付 **`ProTable`** / **`SearchForm`** / **`PageContainer`** / **`ModalForm`**
- GitHub Pages 部署迁移至 GitHub Actions

---

## 2026-05-14 ~ 06-10 · 0.0.1 初始化与早期迭代

### 新增

- 初始化 pnpm workspaces monorepo、Design Token 与 CSS Variables 体系
- 完成首批 34 个基础 UI 组件与 `ThemeProvider` / `useTheme`
- 新增 `@aura-react-comp/icons`、`@aura-react-comp/request`、`@aura-react-comp/shared`、MCP Server 原型与 dumi 2 文档站
