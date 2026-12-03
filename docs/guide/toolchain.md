---
title: 工程化工具链
description: Aura 组件库的工具链地图：分层职责、版本、门禁矩阵与扩展方式
order: 8
toc: content
---

# 工程化工具链

本页是 Aura 仓库**工具链层面的地图**：每一层用什么工具、守护什么、在哪一道门禁里生效。
编码规范与性能基线的条款本身见 [开发规范与性能指标](/guide/standards)，两页互补不重复。

> 所有版本号取自 `package.json` / `.nvmrc`；「实测」数据标注了测量命令。

## 一、分层总览

| 层           | 工具                                                                | 版本                                                          | 守护什么                                                                                                                                           |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 工作区       | pnpm workspace                                                      | **10.34.9**（`lockfileVersion: 9.0`，`packageManager` 锁定）  | 12 个 workspace 包（11 个公开 npm 包 + 1 个私有技能源 `skill`）的单仓管理与跨包解析（`workspace:*`）                                               |
| 运行时       | Node.js                                                             | `.nvmrc` = **24**；`engines` = `^20.19 \|\| ^22.13 \|\| >=24` | 构建与 CI 的运行时基线                                                                                                                             |
| 类型         | TypeScript                                                          | **^6.0.3**，`strict: true`                                    | 类型正确性、跨包 `paths` 解析、导出协议                                                                                                            |
| 检查         | ESLint                                                              | **^10**（flat config，`--max-warnings=0`）                    | 未使用变量、Hooks 规则、禁止 `any`、25 条 `jsx-a11y`、零警告基线                                                                                   |
| 格式         | Prettier                                                            | **^3.9.6**（printWidth 80）                                   | 全量 `ts/tsx/js/jsx/json/css/less/md/yml/yaml` 已正式纳入 `format:check` 硬门禁（配 `.git-blame-ignore-revs`）                                     |
| 测试         | Vitest + jsdom + Testing Library                                    | **^1.6** / `@testing-library/react` ^16                       | 156+ 测试文件 / 2,000+ 用例行为正确性、语句覆盖率 85%+ 与阈值防回退                                                                                |
| 无障碍       | jest-axe + eslint-plugin-jsx-a11y                                   | **^11 / ^6.10**                                               | 运行期语义 a11y（role/aria/标题层级）+ 静态 25 条 `jsx-a11y` 规则硬门禁                                                                            |
| 构建         | father（bundless）                                                  | **^4.6.19**                                                   | 产出 `esm/` 与 `.d.ts`；目标 `chrome 80`                                                                                                           |
| 产物体积     | size-limit                                                          | **^13**（brotli）                                             | 防止产物膨胀（见 `package.json#size-limit`，**10 个公开库包已全部设预算**）                                                                        |
| 产物交付校验 | `scripts/smoke.mjs` + `check-ci-sync` + `check-examples` + 真包构建 | -                                                             | 入口字段 / exports / 相对路径 / 裸包名依赖 / 令牌发布 / verify 与 CI 同步 / 消费侧 Starter `.tgz` 真实构建（`skipLibCheck: false`）                |
| 构建后处理   | `postbuild-dts.mjs` + `add-use-client.mjs` + `sync-license.mjs`     | -                                                             | 剥离 `.d.ts` 样式副作用导入（避免消费方 TS2882）、补齐 RSC `'use client'` 指令、同步 MIT LICENSE                                                   |
| 提交规范     | husky + lint-staged + commitlint                                    | **^9 / ^17 / ^21**                                            | 暂存代码自动修复、提交信息符合 Conventional Commits                                                                                                |
| CI/CD        | GitHub Actions + Changesets + Dependabot                            | Node 24 原生 Actions（`checkout@v7` / `setup-node@v7` 等）    | 9 步门禁 + 10 条 Playwright 冒烟 + 消费侧 Starter `.tgz` 构建 + React 19 兼容矩阵 + 文档部署 + OIDC 发版 + 依赖周更                                |
| 文档         | dumi                                                                | **^2.4.26**                                                   | 文档站与组件示例；侧栏由 frontmatter 自动生成                                                                                                      |
| AI 资产      | `public/llms*.txt` + `@aura-react-comp/cli`                         | -                                                             | 全 10 库包离线 CLI（9 命令，含 `init`/`doctor`/`search`）、MCP Server（9 工具 + 5 Resources + 2 Prompt）与 10 大 AI Agent 工具标准 `SKILL.md` 适配 |

### 包形态（12 个 workspace 包 = 11 个公开 npm 包 + 1 个私有技能源）

| 形态            | 包                                                                                                          | 构建方式                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 公开库包（10）  | `shared` / `request` / `icons` / `design` / `business` / `x` / `motion` / `charts` / `charts-3d` / `editor` | `father build` → `esm/` + `.d.ts`                  |
| 公开工具包（1） | `cli`                                                                                                       | `tsc && node ../../scripts/gen-ai-assets.mjs`      |
| 私有技能源（1） | `skill`（`private: true`）                                                                                  | 无构建，纯 Markdown 提示词资产（构建期同步进 CLI） |

- `@aura-react-comp/x` 已彻底解耦 `antd` 强依赖（零 `antd` 即可独立使用），与 `@aura-react-comp/business`（基于 `antd v6`，且 `pdfjs-dist` 为 `optional peerDependency`）均在 `father build` 之后额外跑 `scripts/build-styles.mjs`：把 `src/**/*.less` 合并为 `esm/style.css`，并从 `esm/**/*.js` 剥离 `.less` 副作用导入——消费方构建器（如 Next.js / Vite）没有 less 管线，留着会导致安装即构建失败。

### 关键约定：包清单不写死

`postbuild-dts.mjs` 与 `smoke.mjs` 的**包清单是按 `packages/*/package.json` 的
`scripts.build` 是否含 `father build` 自动派生**的，并带「推导结果为空则报错退出」的兜底。

这条约定来自一次真实事故：`@aura-react-comp/x` 加入 workspace 时，三处手写清单（含根
`package.json` 的 `size-limit`）都没同步，导致它的声明文件长期残留样式导入、
9 项产物校验全部空转。**新增包后请确认这三处都已自动覆盖。**

## 二、门禁矩阵

三道关卡，覆盖面逐级增强：

| 检查                                                                       | pre-commit | `pnpm verify` | CI（`ci.yml`） |
| -------------------------------------------------------------------------- | :--------: | :-----------: | :------------: |
| `eslint --fix`（仅暂存的 `*.{ts,tsx}`）                                    |     ✅     |       -       |       -        |
| `prettier --write`（暂存的 `*.{ts,tsx,json,less,md,yml,yaml,css}`）        |     ✅     |       -       |       -        |
| `commitlint`（提交信息）                                                   |     ✅     |       -       |       -        |
| `pnpm check:ci-sync`（本地 `verify` 与 `ci.yml` 步骤强同步）               |     -      |      ✅       |       ✅       |
| `pnpm check:examples`（消费侧样板静态完整性与 `skipLibCheck: false`）      |     -      |      ✅       |       ✅       |
| `pnpm lint`（ESLint 10 + 25 条 `jsx-a11y`，零警告）                        |     -      |      ✅       |       ✅       |
| `pnpm format:check`（全量 Prettier，含 `ts/tsx` 与文档/样式资产）          |     -      |      ✅       |       ✅       |
| `pnpm typecheck`（TypeScript 6 全仓类型检查）                              |     -      |      ✅       |       ✅       |
| `pnpm test:coverage`（单元测试 + **覆盖率阈值**）                          |     -      |      ✅       |       ✅       |
| `pnpm build:lib`（含 `postbuild-dts` / `add-use-client` / `sync-license`） |     -      |      ✅       |       ✅       |
| `pnpm size`（10 个公开库包 brotli 体积预算）                               |     -      |      ✅       |       ✅       |
| `pnpm smoke`（交付态产物冒烟）                                             |     -      |      ✅       |       ✅       |

> 全量格式门禁已正式收敛闭环：`pnpm format:check` 覆盖 `{packages,tests,docs}/**/*.{ts,tsx,js,jsx,json,css,less,md,yml,yaml}`，
> 历史一次性格式化提交已登记于 `.git-blame-ignore-revs` 保护 `git blame`；新代码由 pre-commit `lint-staged` + CI `format:check` 双重守护。

一键执行：

```bash
pnpm verify       # 9 步完整门禁：check:ci-sync → check:examples → lint → format:check → typecheck → test:coverage → build:lib → size → smoke
pnpm verify:fast  # 省略 format:check 与覆盖率插桩，用于紧凑的内循环
```

> 本地 `verify` 与 `ci.yml` **跑的是完全一致的 9 步链路**，由 `pnpm check:ci-sync` 自动校验步骤集合与顺序，任何一侧漂移都会立刻阻断。
> 需要更快的反馈时用 `verify:fast`，**推送前仍应跑一次完整的 `pnpm verify`**。

CI 的工作流与自动化配置（全部对齐 Node 24 原生 GitHub Actions：`actions/checkout@v7`、`pnpm/action-setup@v6`、`actions/setup-node@v7`）：

- `ci.yml` — push / PR 到 `master` 触发；跑满 **9 步** `verify` 门禁；用 `concurrency.cancel-in-progress` 取消同分支旧运行；安装时统一带 `--ignore-scripts`（跳过 root 的 `prepare: dumi setup`）。
- `e2e.yml` — 改动 `packages/**` / `docs/**` / `e2e/**` 时或手动触发；构建文档站后用 `e2e/serve-dist.mjs` 挂载 `/aura/` 路由，以 Playwright Chromium（SwiftShader WebGL 软件渲染兜底）跑完 **10 条**真浏览器与 3D WebGL 冒烟用例，失败自动上传 `playwright-report`。
- `examples.yml` — 改动 `packages/**` / `examples/**` / `scripts/verify-examples-build.mjs` 时或手动触发；执行 `pnpm build:lib` 后通过 `scripts/verify-examples-build.mjs` 将仓库包打包为 `.tgz` tarball，在独立临时目录真实安装并验证官方消费侧样板 `examples/ai-agent-workbench` 与 `examples/charts-3d-dashboard` 的 `tsc --noEmit`（`skipLibCheck: false`）与 `vite build` 生产构建。
- `compat-react19.yml` — 每周一 03:00 UTC 定时、改动 `packages/*/package.json` 或手动触发；在 CI 临时 workspace 中覆写 `react` / `react-dom` / `@types/react` / `@types/react-dom` 为 `^19.0.0`，验证除 `@aura-react-comp/charts-3d`（其依赖的 `@react-three/fiber` v8 显式锁定 `react: ^18.0.0`，待 R3F v9 升级窗口）之外的全部核心包构建与单测。
- `deploy.yml` — push 到 `master` 或手动触发；`dumi build` 后经 OIDC 部署到 GitHub Pages。
- `release.yml` — Changesets 驱动版本 PR 与 npm Trusted Publishing（OIDC）自动化发版。
- `.github/dependabot.yml` — 每周自动检查 `npm`（`devDependencies` minor/patch 分组降噪，上限 5 个 PR）与 `github-actions` 更新。

## 三、任务编排

**结论：仓库没有引入任何专用任务编排器**——没有 Turbo / Nx / Lage / Rush / Wireit /
concurrently / npm-run-all 的配置与依赖。编排由各层原生机制分担：

| 层次       | 谁在编排            | 机制                                                                                                                                                               |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **包级**   | pnpm 10             | `-r` 递归 + **按工作区依赖图拓扑排序**（`--no-sort` 可关闭）；`--workspace-concurrency` 默认 **4** 并发；`--filter <包名>` 做单包操作；无 `build` 脚本的包自动跳过 |
| **步骤级** | npm scripts         | `&&` 线性链：`verify` **9 步**、`build:lib` **4 步**（`pnpm -r build` + `postbuild-dts` + `add-use-client` + `sync-license`）、`prepare` 2 步                      |
| **测试级** | Vitest              | 按文件并行（线程池）；`--coverage` 时额外断言覆盖率阈值                                                                                                            |
| **钩子级** | husky + lint-staged | 对**暂存**文件执行 `prettier --write` 与 `eslint --fix`；commitlint 校验提交信息                                                                                   |
| **CI 级**  | GitHub Actions      | `ci.yml` 单 job 内 **9 个**串行门禁 step；`e2e.yml` / `examples.yml` / `compat-react19.yml` 按路径或定时分治；`concurrency` 控并发；`cache: 'pnpm'` 复用 store     |

### 包依赖图与拓扑顺序

跨包依赖全部用 `workspace:*` 声明，这张图就是 pnpm 的排序依据：

```text
cli    motion    skill           ← 独立叶子包（skill 无 build 脚本）
icons  ──┐
         ├──→ design ──┬──→ business（基于 antd v6，pdfjs-dist 为可选 peer）
shared ──┤             └──→ x（已彻底解耦 antd，零 antd 可独立使用）
         ├──→ request
         ├──→ editor
         └──→ charts ────→ charts-3d（R3F v8，锁定 React 18）
```

拓扑分层（依赖包先于依赖方执行）：

```text
第 1 层（无 workspace 依赖）：cli  icons  motion  shared  skill
第 2 层（依赖第 1 层）      ：request  charts  editor  design
第 3 层（依赖第 2 层）      ：business  x  charts-3d
```

> 注意：`@aura-react-comp/skill` 没有 `build` 脚本，`pnpm -r build` 会自动跳过它——
> 这也是为什么它作为「纯 Markdown 资产包」不需要排除配置。

### 什么场景才值得上编排器

编排器（Turbo / Nx / Lage）买的是**「消除重复劳动」**。所以只有当
**重复劳动的量 × 触发频次**足够大、而且这份劳动**可缓存**时才回本。

**三个必要条件，缺一不可：**

| 条件                       | 量化信号                                                        | 为什么是前提                                                                                     |
| -------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **有可缓存的昂贵产物**     | 单次全量构建 > 1~2 分钟，且产物可哈希（bundle / 生成物 / 类型） | 缓存是编排器的主要价值来源。纯转译（tsc / babel + bundless）是几十秒级的轻活，缓存省不出多少     |
| **存在真实的跨包产物依赖** | A 的构建需要**读 B 的产物**，而不只是 B 的源码                  | 只有产物依赖才让拓扑排序与「增量跳过」有意义。只共享源码时，构建顺序与正确性无关，缓存命中率也低 |
| **触发频次足够高**         | 本地 + CI 每天几十次全量验证，或多人并行 PR                     | 摊销配置、调试与团队学习成本                                                                     |

**组件库特有的加分场景**（命中两条以上就值得认真评估）：

1. **一套源码出多份产物**——ESM / CJS / UMD / SSR 构建 + 多框架适配（React / Vue / Angular）：
   包数与构建轮次成倍增长，这是缓存收益最大的形态；
2. **monorepo 里混着「重活」**——SSR / Web Components 打包、图标字体或 SVG 生成、
   Storybook、E2E、视觉回归、API 文档生成；
3. **包数量上双**——人工维护任务顺序与依赖关系开始出错，编排器的图能力才真正值钱；
4. **CI 分钟数受限或排队严重**——`affected-only` 能显著削峰；
5. **发布频率高**——需要按改动自动判定「这次该发哪些包」。

**「不值得」的信号**（多数中小型组件库都在这一档）：

- 包数 < 10，全量构建 + 测试 < 1 分钟；
- 包之间**只共享源码、不共享产物**（bundless 转译 + 各自产出 `.d.ts`）；
- 没有重活：只有转译与单元测试；
- 单人维护、一天几次 push；
- 编排器的配置与调试面 > 它省下的时间。

**上编排器之前，先做这五件更便宜的事**（按性价比排序）：

1. **量化瓶颈**：给 `verify` 的各步骤分别计时。组件库的耗时大头**通常是测试与文档站构建，
   而不是包构建**——若瓶颈不在构建，Turbo 帮不上忙；
2. **选择性执行**：用 pnpm 原生的 `--filter '...[origin/master]'` 只跑「改动包 + 依赖它的包」，
   零额外依赖；
3. **用例级增量**：Vitest 的 `--changed` 与分片（`--shard`）；
4. **CI 路径过滤**：给 E2E / 视觉回归这类慢任务加 `paths:` 触发条件，无关改动不跑；
5. **缓存安装**：pnpm store + CI cache（本仓已有 `cache: 'pnpm'`）。

**别混淆两类编排**：Turbo / Nx 解决的是**构建编排**（任务图 + 缓存）；而组件库更常缺的
是**发布编排**——版本提升、CHANGELOG、tag、多包联动发版，那是 **changesets** 的领域
（本仓已引入，见[发布流程](/guide/releasing)）。把两件事分开看，可避免
「上了 Turbo 就能自动发版」这类误判。

### 为什么目前仍优先 pnpm 原生编排

本仓目前的量级是 **12 个 workspace 包**（11 个有 `build` 脚本：10 个公开库包 + 1 个 CLI；另 1 个私有资产包 `skill` 无构建）、**156+ 测试文件 / 2,000+ 用例**。
对照上一节的三个必要条件，仍可通过 pnpm 10 原生拓扑并发 + CI 路径分治保持轻量：

- **产物不昂贵**：father 是 bundless 转译，10 个库包全量构建属于几十秒级的轻活；
- **没有跨包产物依赖**：各包 `tsconfig.json` 的 `paths` 全部指向
  `../<包名>/src/index.ts`（**源码**），而 father bundless 又把裸包名保持为外部导入、
  不打包跨包代码——也就是说构建 `business` / `x` 时**根本不会去读 `design/esm`**。
  所以拓扑顺序主要保证 CLI 资产生成与观感一致，本地缓存的命中收益仍有限；
- **慢任务已通过独立工作流路径过滤分流**：Playwright E2E（`e2e.yml`）、消费侧真包构建（`examples.yml`）、React 19 矩阵（`compat-react19.yml`）按 `paths` / `schedule` 隔离，不阻塞主链路。

反过来，仓库**已经具备引入编排器的前提**：跨包依赖用 `workspace:*` 声明得很干净
（见上方依赖图），未来多人高并发 PR 阶段若需远程缓存，可直接接入 Turbo 消费这份图，无需改造。

**选型**：Turbo 配置最少、直接读 pnpm workspace 图、且支持远程缓存；
或利用本仓已升级的 pnpm 10 内建任务图能力。

### 换编排器时别丢掉的两处设计

1. **`build:lib` 里的串行栅栏**：`pnpm -r build && node scripts/postbuild-dts.mjs && node scripts/add-use-client.mjs && node scripts/sync-license.mjs`——
   声明清理、`use client` 注入与许可证同步必须在**全部构建完成之后**统一执行，不能按包并行，否则会与 father 的产物流水线竞争。同理 `@aura-react-comp/x` 与 `@aura-react-comp/business` 的 `build-styles.mjs` 必须跟在各自 `father build` 之后。
2. **包清单的自动派生**：`postbuild-dts.mjs` / `smoke.mjs` 按 `scripts.build` 是否含
   `father build` 推导要处理的包，而不是写字面量数组。换成 Turbo 的 `pipeline`
   （按任务名声明、天然覆盖所有包）时，这份派生思路仍然值得保留。

## 四、测试与覆盖率口径

| 项         | 现状                                                                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 测试文件   | **156+** 个（`packages/*/src/**/*.{test,spec}.{ts,tsx}`，全部 11 个源码包均有单测覆盖）                                                        |
| 用例总数   | **2,000+**（`pnpm test`）                                                                                                                      |
| E2E 冒烟   | **10 条** Playwright 真浏览器与 WebGL 冒烟用例（`e2e/smoke.spec.mjs`，覆盖首页、暗色/双轴主题、design/x/charts/charts-3d/editor 等核心路径）   |
| 环境       | `jsdom` + `tests/setup.ts` 统一补齐 `matchMedia` / `ResizeObserver` / `getComputedStyle`                                                       |
| 断言扩展   | `jest-axe` 的 `toHaveNoViolations` 在此注册                                                                                                    |
| 覆盖率口径 | **正向白名单**：只统计 `packages/*/src/**/*.{ts,tsx}`，排除 `demo/`、测试、`global.d.ts` 与顶层 barrel（re-export 语句覆盖恒为 0，无统计意义） |
| 覆盖率实测 | 语句覆盖率 **85%+**；防回退阈值：语句 80 / 分支 84 / 函数 65 / 行 80                                                                           |

组件目录约定：`index.tsx` + `index.less` + `index.md` + `index.test.tsx` + `demo/`，
测试覆盖**正常 / 边界 / 异常**三类，视觉组件另带 axe 基线。

## 五、已知缺口与已落地项

按优先级排列。**P0（「看起来有、实际没有」的假门禁）与 P1（发布与消费侧交付防线）均已清空**：
11 个公开 npm 包（10 库包 + 1 CLI）均已纳入 Changesets + npm Trusted Publishing（OIDC）发版链路（见[发布流程](/guide/releasing)）；消费侧 Starter `.tgz` 真实构建与 React 19 兼容性矩阵亦已落地。以下为当前跟踪清单：

| 状态 / 优先级 | 项目                                | 现状与证据                                                                                                                                                                                                                                                | 后续建议                                                               |
| ------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| P2            | 无构建缓存、无「只跑受影响的包」    | `pnpm -r build` 每次全量重建 11 个有 `build` 脚本的包；单包调试可用 `--filter @aura-react-comp/<pkg> build`（见「三、任务编排」）                                                                                                                         | 团队并行 PR 增多后再评估 Turbo 远程缓存                                |
| P2            | 像素级视觉回归（E2E 冒烟已扩至 10） | ✅ 已在 `e2e/` 与 `.github/workflows/e2e.yml` 覆盖 **10 条**真浏览器与 WebGL 冒烟用例；像素级截图 diff 基线尚未接入                                                                                                                                       | 后续按需补充关键页面的视觉快照 diff 基线                               |
| P2            | 版本组合偏前沿                      | TypeScript **6**、ESLint **10**、`@typescript-eslint` **8**、pnpm **10.34.9**（`lockfileVersion: 9.0`）+ Node **24**                                                                                                                                      | 现状全绿，大版本升级窗口集中评估一次                                   |
| 已落地        | 消费侧 `skipLibCheck: false` 防线   | ✅ 已落地 `examples/ai-agent-workbench` 与 `examples/charts-3d-dashboard`（强制 `skipLibCheck: false`），配合 `pnpm check:examples` + `scripts/verify-examples-build.mjs` + `.github/workflows/examples.yml` 在真实 `.tgz` 安装态下全量验证类型与生产构建 | 新增公开包或跨包导出变更时确保示例同步覆盖                             |
| 已落地        | React 19 兼容性矩阵 CI              | ✅ 已新增 `.github/workflows/compat-react19.yml`，每周定时与依赖变动触发，在 React 19 下验证除 `charts-3d`（R3F v8 锁定 React 18）外的全部核心包构建与单测                                                                                                | 待 `@react-three/fiber` v9 升级窗口后将 `charts-3d` 纳入 React 19 矩阵 |
| 已落地        | a11y 静态 + 运行期双检              | ✅ 已接入 `eslint-plugin-jsx-a11y` 25 条高信噪比静态无障碍规则至 `eslint.config.mjs`，与 `jest-axe` 互补并纳入 `--max-warnings=0` 硬门禁                                                                                                                  | 后续新组件需同时通过静态 `jsx-a11y` 与运行期 `jest-axe` 双检           |
| 已落地        | 全量 Prettier 格式门禁              | ✅ 已通过独立纯格式化提交（登记于 `.git-blame-ignore-revs` 保护 `git blame`）清零全部历史债务，并将全量 `pnpm format:check` 正式纳入 9 步 `verify` 与 `ci.yml`                                                                                            | 由 pre-commit `lint-staged` + CI `format:check` 双重守护               |
| 已落地        | 门禁链路一致性守护                  | ✅ 已落地 `scripts/check-ci-sync.mjs`（`pnpm check:ci-sync`），同时纳入 `package.json#verify` 与 `ci.yml`，强校验 9 步门禁集合与顺序完全一致                                                                                                              | 新增门禁项时同步更新 `verify` 与 `ci.yml`，漂移即报错阻断              |
| 已落地        | 依赖更新自动化                      | ✅ 已落地 `.github/dependabot.yml`（`npm` 的 `devDependencies` minor/patch 按周分组更新，上限 5 个 PR；`github-actions` 按周更新）                                                                                                                        | 定期合并 Dependabot PR，major 升级独立评审                             |

### 格式治理复盘：从「增量收敛」到全量硬门禁

仓库在早期存在 360+ 个不符合 Prettier 输出的存量文件（`packages/design` 单包曾有 245 个），为了不破坏 `git blame`，团队采用**两阶段迁移策略**：

1. **阶段一（增量收敛）**：先由 `lint-staged` 守护暂存区增量代码，并让 `.json/.less/.md/.yml/.yaml` 资产率先通过 `format:check:assets` 进入门禁；
2. **阶段二（全量归零 + `.git-blame-ignore-revs`）**：在结构稳定后通过独立纯格式化提交一次性清零剩余 `ts/tsx` 存量，并将该提交哈希写入 `.git-blame-ignore-revs`，随后把全量 `pnpm format:check` 正式升级为 9 步 `pnpm verify` 与 `ci.yml` 的硬门禁。

## 六、如何扩展

| 场景       | 要做的事                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 新增组件   | 按「组件目录约定」建 5 件套；`index.md` 写好 `title` / `group` / `order`，侧栏会自动出现                                                                                                                                                                                                                            |
| 新增包     | 确认 `scripts.build` 含 `father build`（这样 `postbuild-dts` / `add-use-client` / `smoke` 会自动纳入）；再补三处：`size-limit` 预算、**根 `tsconfig.json` 的 `paths`**、**依赖方包的 `tsconfig.json` `paths`**（`design` / `business` / `x` 等各自声明了指向 `../<包名>/src` 的映射，只改根配置按包构建会解析失败） |
| 新增门禁   | 同步加入 `package.json#verify` **和** `.github/workflows/ci.yml` 的对应 step——否则 `pnpm check:ci-sync` 会立刻拦截                                                                                                                                                                                                  |
| 改样式令牌 | 令牌只在 `packages/design/src/theme/tokens.css` 定义（亮 / 暗两套）；组件 `.less` 只用 `var(--aura-*)`，改完可跑「提取 less 中全部 `var(--aura-*)` × 对比定义」的审计                                                                                                                                               |

---

> 本页与当前仓库 1.0 准入基线保持同步，工具版本与实测数字会随迭代持续更新；
> 调整门禁后请同步更新「门禁矩阵」与「已知缺口与已落地项」两张表。
