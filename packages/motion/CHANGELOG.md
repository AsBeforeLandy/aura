# @aura-react-comp/motion

## 1.0.0

### Major Changes

- fc6b172: 🎉 **Aura `v1.0.0` 首个正式稳定版发布！**

  自 `v1.0.0` 起，Aura 全部 **11 个公开包**进入 SemVer 2.0.0 稳定生命周期，公共导出、TypeScript 类型与 `--aura-*` / `--aura-x-*` / `--aura-motion-*` 设计令牌正式冻结：

  - **全 11 包 100% React 18 & React 19 双版本兼容**：含 `@aura-react-comp/charts-3d`（`@react-three/fiber` `^8.17.10 || ^9.0.0` 双版本 peer）在内，全仓通过 React 18 与 React 19 构建及 2,383 条单元测试矩阵验证；
  - **60 个基础组件 + 完整生态**：`@aura-react-comp/design`（60 组件，60/60 `jest-axe` 无障碍零违规 + Node SSR 安全 + 双轴与 `scoped` 局部主题 + 全量中英 i18n）、`x`（24 项独立 Agentic UI 含 `useAgent`）、`charts`（18 个 2D 图表）、`charts-3d`（15 项 3D 场景与图表）、`business`（9 个业务组件）、`motion`（30 个动效组件）、`editor`（Tiptap v3 富文本编辑器）、`icons`（74 图标全量 `forwardRef`）、`request`（零依赖 Fetch 客户端）、`shared` 与 `cli`（164 条离线 AI 元数据 / MCP / Skills）；
  - **1.0 升级指南**：详见 `docs/guide/migration-v1.md`（包含 `@aura-react-comp/charts-3d` 与 `@aura-react-comp/business` 的两项显式 peerDependencies 调整说明）。

## 0.3.3

### Patch Changes

- 8742381: v1.0.0 准入前全仓 11 包深度排雷、元数据标准化与 React 18/19 双版本贯通（0.x 预发验证）：

  - **全 11 包 React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 补齐 `"type": "module"` 与中文 README，将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"` 并开放 `react/react-dom: ">=18.0.0"`；
  - **全包元数据标准化**：全部 11 公开包统一补齐 `"type": "module"`、`"author"`、`"engines"`；`@aura-react-comp/business` 显式声明 `@ant-design/icons` peer 依赖；`@aura-react-comp/icons` 修正 `sideEffects` 防样式误裁剪；`@aura-react-comp/request` 移除冗余依赖兑现零依赖；
  - **31 项 P0 阻断与 40+ 项 P1 问题清零**：涵盖 `x`（流竞态/StrictMode/多工具审批死锁/`Sources` XSS/`XProvider` SSR/`Folder` `directoryTreeWidth` 与键盘导航）、`editor`（`editorProps` 透传/`onReady` 类型/上传守卫/Popover 防裁剪/暗色与国际化）、`charts` & `charts-3d`（`ParticleField` 显存与越界/`Bar3D` >300 柱/`Voxel3D` 更新与空数据/热力图渐变/堆叠面积下沿/隐藏画布膨胀/Infinity 防护）、`business` & `motion`（`PdfViewer` 异步竞态与显存/`CascaderPanel` 受控与右滚/`YearCalendar` 时区/`SearchForm` 折叠保值/`Reveal` 视口触发/`Timeline` 受控与清理/双轴暗色与 10 组件 `useReducedMotion`）、`request`（204/205 空响应与 `ERR_PARSE` 禁重试）、`shared`（`generateCSSVariables` 对齐与 `debounce.cancel()`）、`icons`（全量 74 图标 `forwardRef` 与无障碍）、`design`（`ThemeProvider`/`ConfigProvider` `defaultMode`）与 `cli`（提示词刷新、JSONC/TOML 解析加固与 `doctor` 退出码）。

## 0.3.2

### Patch Changes

- 5104a34: - `@aura-react-comp/x`：新增 `ToolCallCard` 与 `ArtifactPanel` AI 交互组件
  - `@aura-react-comp/design`：新增 `Modal`、`Drawer`、`Popover`、`Skeleton`、`Progress` 与 `LocaleProvider`
  - `@aura-react-comp/business`：修复 `BusinessProvider` 的 `borderRadius` 令牌透传
  - `@aura-react-comp/motion`：修复 `NumberTicker` 的 `delay` 按位错峰生效问题
  - `@aura-react-comp/charts-3d`：将 `peerDependencies` 中的 `react` / `react-dom` 收窄为 `^18.0.0`，精确声明 React 18 兼容边界

## 0.3.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。

## 0.3.0

### Minor Changes

- d603971: feat: 组件包 ESM 产物内置 'use client' 指令，Next.js App Router 等 SSR/RSC 环境开箱即用——Server Component 可直接渲染组件，无需手动标记。浏览器特有 API 均在 effect/事件回调/命令式方法中访问（带 typeof 守卫与回退值），并以 Node 环境 renderToString 回归测试锁住渲染期安全。shared/request 纯工具包不注入，保持 Server Component 可直接调用。

## 0.2.11

### Patch Changes

- 24ba0a2: **修复 `ScrollDriven` 的进度语义：新增 `mode`，demo 改用"容器滚动位置"**

  - 问题：默认 `offset: ['start end', 'end start']` 算的是**元素可见进度**——容器滚动条
    还在顶部时，元素已大量可见，进度直接显示 92%，与"滚动进度"的心智不符。
  - 新增 `mode`：
    - `'target'`（**默认，保持向后兼容**）：元素在容器内的可见进度，由 `offset` 定义锚点；
    - `'container'`：**滚动容器自身的滚动位置**（顶部 0 → 底部 1），无内层容器时等价于
      页面滚动进度。阅读进度条 / 滚动叙事用这个。
  - 文档 demo 改用 `mode="container"`，进度条现在从 0% 起步。
  - 两组 `useScroll` 都会挂载（hooks 规则），按 `mode` 选取，不产生额外订阅开销。

## 0.2.10

### Patch Changes

- e23cd11: **修复 `ScrollDriven` / `ScrollScaleCard` 在**内层滚动容器**里进度不更新的问题**

  - 根因：`useScroll({ target })` 未指定 `container` 时只监听 window 的滚动。目标位于
    抽屉 / 表格 / 文档 demo 预览框等内层滚动容器时，容器滚动不触发 window scroll，
    进度条永远停在初始值。
  - 新增 `hooks/useScrollContainer`：挂载时向上查找最近的「已溢出且
    `overflow: auto|scroll|overlay`」的祖先作为滚动容器，未命中才回退到页面滚动轴
    （用 isomorphic layout effect，避免首帧闪烁；SSR 安全）。
  - 两个组件新增 `container` 属性可显式覆盖；同时导出 `useScrollContainer` 与
    `findScrollableAncestor` 供业务复用。
  - 判据带溢出校验（`scrollHeight > clientHeight + 1`），不会把「声明了 auto 但
    未溢出」的容器（如 dumi 的 `.markdown`）误判为目标容器。
  - 新增 5 条单元测试覆盖命中 / 跳过 / 未溢出 / 无容器 / null 入参。

## 0.2.9

### Patch Changes

- 2f71288: **手感对齐 Motion 的生产级动画：弹簧优先**

  - **`Slide` / `Fade` / `Zoom` 默认改用弹簧物理**（`motionSprings.spring` = stiffness 320 /
    damping 30），位移与缩放不再匀速滑过，而是有质量感的"快进慢停"。新增 `spring`
    开关（默认 `true`），需要严格时序时设 `false` 退回 `duration + ease`。
    `Collapse` 刻意不接弹簧：高度带超调会"先冲过再回落"，观感是抖动。
  - **`FlipList` 改用分层过渡（per-value transition）**：位置重排走弹簧（跟手、无拖影），
    进出场的透明度/位移/缩放仍走时长——这是 Motion 官方推荐的做法，之前统一用
    duration 会让重排显得"飘"。
  - **`TiltCard` 弹簧 220/24 → 300/30**：更跟手，指针离开后回正更干脆。
  - **`Draggable` 显式惯性参数**：`dragElastic={0.5}`（拖出边界的橡皮筋，Motion 默认值）
    与 `dragTransition={{ power: 0.3, timeConstant: 700 }}`（松手滑行），手感可预期。
  - `TextShimmer` 一轮流光 2.2s → **1.8s**（更轻快）；`TypingDots` 循环 1.1s → **1.2s**
    （与 0.16s 错峰配合，节奏更接近 AI 思考态）。
  - 文档补充「弹簧优先」的设计说明与 `spring` 参数。

## 0.2.8

### Patch Changes

- aac8592: - **亮色主题下 `TiltCard` 的光泽改为紫色**（`--aura-motion-sheen` 亮色由
  `rgba(255,255,255,.9)` 改为 `rgba(124,58,237,.12)`）——浅色卡片上白色光泽几乎不可见，
  换成低饱和紫光后既保留"掠过"的质感又不刺眼；暗色仍为白色光泽。

## 0.2.7

### Patch Changes

- 9691272: **配色全面升级：新增颜色令牌层，组件不再硬编码色值**

  - **新增 `--aura-motion-*` 颜色令牌**（`tokens.css`，亮/暗各一套）：`accent` /
    `accent-strong` / `accent-soft` / `accent-glow` / `cyan` / `blue` / `fuchsia` /
    `card-bg` / `skeleton` / `skeleton-highlight` / `shimmer` / `sheen` / `focus-color`。
    业务方覆盖变量即可整体换肤，暗色模式自动切换。
  - **统一主色**：`GradientBorder` / `Cursor` / `FocusRing` / `ScrollDriven` 此前用的是
    旧灰紫 `#534ab7`，统一为品牌紫 `#7c3aed`（暗色 `#a855f7`）。
  - **`Confetti` 默认色板换成霓虹系**（原为赭橙 `#ba7517` / 砖红 `#d85a30` 等旧 AntD 色板）；
    色板移到 JS 侧 `motionConfettiColors`（canvas 无法解析 CSS 变量）。
  - **`Aurora` / `GradientBorder` 默认渐变**改为紫 → 青 → 品红霓虹序列。
  - `SkeletonShimmer` / `TextShimmer` / `TiltCard` 的表面、高光、光泽改为令牌，
    亮暗主题下对比度都成立。
  - 全部 30 个组件的文档 demo 同步换成新色板（旧色已全仓清零）。
  - 文档新增「颜色令牌」表，说明覆盖方式与 `Confetti` 的例外。

## 0.2.6

### Patch Changes

- 017584a: - **修复 Marquee 回绕时的「闪回」**：此前两份内容之间的间距由外层 flex 的 `gap` 提供，
  元素总宽为 `2c + g`，`x: -50%` 实际位移 `c + g/2`，比一个完整周期少 `g/2`——
  每次循环都会往回跳一下。现改为把间距放在每份内容的尾部（`paddingRight`），
  总宽变为 `2(c + g)`，`-50%` 正好等于一个周期，回绕完全无感。
  - 同时把内容副本标记为 `aria-hidden`，避免读屏重复播报。

## 0.2.5

### Patch Changes

- eb05c38: - 补齐 `LottiePlayer` 测试（5 条）：role=img 容器与尺寸、loadAnimation 参数透传、
  reduced-motion 下 loop/autoplay 强制关闭（单独文件规避引擎的模块级缓存）、
  卸载销毁实例、lottie-web 未安装时渲染占位不抛错；
  - motion 测试总数 62 → **67**，30 个组件全部具备意图断言覆盖。

## 0.2.4

### Patch Changes

- 11f6255: - 补齐 primitive 剩余组件测试（新增 12 条）：Reveal（四 variant）、InViewport、
  Magnetic、SkeletonShimmer、FocusRing（焦点环出现/消失）、LayoutGroup；
  - `tests/setup.ts` 新增 IntersectionObserver polyfill（observe 即进入视口），
    使 whileInView 类组件（Reveal / InViewport / motion 引擎）在 jsdom 中可测；
  - motion 测试总数 50 → **62**，全仓回归 1023 条通过。

## 0.2.3

### Patch Changes

- 88ca74a: - **修复**：`Timeline` 在无 `IntersectionObserver` 的环境（jsdom、老旧浏览器、
  SSR 水合前）直接抛 ReferenceError（并导致内容停在 opacity 0）——现降级为
  立即播放；
  - 补齐 composed 组件的意图断言测试（新增 19 条）：Draggable / ReorderGroup /
    Cursor / FlipList / Timeline / PageTransition / ViewTransition / ScrollDriven /
    Parallax / PathDraw / Confetti / Aurora；
  - composed 覆盖率：语句 46.46% → **79.61%**，函数 8.33% → **55.17%**。

## 0.2.2

### Patch Changes

- 1db6639: 完善对外检索面：

  - 包 README 补齐 30 个组件清单（分类表）、与 x 的 AI 对话组合示例与文档站链接；
  - `package.json` 补 keywords（text-shimmer / typing / tilt / parallax / aurora /
    confetti / reveal / split-text / scroll-animation）与首页指向 motion 文档路由；
  - `llms.txt` 新增动效组件段（供 AI 检索），根 README 包结构树补全
    icons / x / motion 三个长期缺位的包。

## 0.2.1

### Patch Changes

- 62149b6: - 新增 `AnimatePresence` 与 `motion` 源语导出（条件渲染进出场与自定义编排的
  刚需，业务代码仍优先使用组件；需要高级编排时不必再直接依赖 `motion/react`）；
  - 文档站总览页新增「动效演示墙」：8 个场景自动轮播（悬停暂停、指示器切换），
    组件索引补齐至 30 个。

## 0.2.0

### Minor Changes

- e79d80c: 新增 6 个高感知动效组件（全部令牌驱动、reduced-motion 降级、可测）：

  - **TextShimmer** 文字流光（AI 生成中质感，深浅底色双方案）；
  - **TypingDots** 思考三点脉冲（role=status + 意图状态机）；
  - **GradientBorder** 流光渐变边框（旋转 conic 光带，合成器友好）；
  - **Marquee** 无缝滚动横幅（双向、内容复制回绕）；
  - **TiltCard** 3D 倾斜卡片（指针驱动 rotateX/Y 弹簧 + 光泽跟随）；
  - **ScrollScaleCard** 滚动缩放揭示（0.9→1 + 淡入，landing 揭示形态）。

  同步补齐 6 个文档页与交互 demo（/motion-components 路由 + 「动效」侧栏分组）。

## 0.1.4

### Patch Changes

- d72f192: 继续精修两组件：

  - **SkeletonShimmer**：光带改 55% 宽度的柔和渐变（原全宽扫掠生硬），
    新增 `index` 支持相邻骨架块错峰出光（0.12s/位）；
  - **PageTransition**：改为「快退慢进」节奏——退场 0.6 倍时长 + accelerate，
    进场交给内层 decelerate 慢进，外层不再重复进场动画。

## 0.1.3

### Patch Changes

- 2cad6b1: 五组件动效精修（全部向后兼容，新增可选 props）：

  - **Reveal** 新增 `variant`：`blur`（8px→0 对焦揭示）/ `mask`（overflow 遮罩升起）/
    `scale`（0.96 卡片揭示），错峰改递增步进（0.08+0.04i 累加）；
  - **SplitText** 新增 `variant`：`rise`（逐字遮罩升起）/ `flip`（rotateX 翻牌+透视），
    默认 stagger 0.04→0.03；
  - **NumberTicker** 重写为逐位独立弹簧：位间错峰 40ms、千分位静态占位、
    容器 tabular-nums 消除数字宽度抖动，新增 `stagger`/`fromZero`；
  - **Confetti** 物理精修：纸条形态（1:2.6 + scaleY 正弦翻面）、上抛扇形初速、
    空气阻力 0.985、翻转速度与下落耦合、末段飘摆；
  - **Aurora** 质感精修：色块 480px/blur 120/透明度 0.32、椭圆形态 60s 慢自转、
    三色块互质轨道周期（14s/17s/21s）避免同步循环感。

## 0.1.2

### Patch Changes

- b722f15: 新增扁平命名导出 `ReorderGroup` / `ReorderItem` / `TimelineStep`（与
  `Reorder.Group` / `Reorder.Item` / `Timeline.Step` 等价），组件文档 demo 改用
  简单标识符 JSX——规避 dumi demo 编译器对「本包导入 + JSX 成员表达式」组合
  丢失绑定的问题（运行时 ReferenceError）。

## 0.1.1

### Patch Changes

- fb6a5b9: 补全全部 24 个动画组件的文档站 demo（每个组件一页 `index.md` + 交互式演示，
  含 API 表），并接入 `/motion-components` 路由与「动效」侧栏分组。
