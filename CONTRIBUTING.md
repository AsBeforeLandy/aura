# 参与贡献（Contributing Guide）

感谢你对 **Aura** 组件库的关注与支持！无论是修复一个 Bug、新增组件、改进无障碍体验，还是补充文档与示例，每一份贡献都让 Aura 更加完善。

在提交代码前，请先阅读本指南；更详尽的编码规范与工程门禁说明可参考：

- [开发规范与性能指标](docs/guide/standards.md)
- [工程化工具链](docs/guide/toolchain.md)
- [发布流程](docs/guide/releasing.md)

---

## 一、环境要求

| 工具    | 版本要求                                                           | 说明                                                    |
| ------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| Node.js | **24**（`.nvmrc` 锁定；`engines`: `^20.19 \|\| ^22.13 \|\| >=24`） | 推荐使用 `fnm use 24` 或 `nvm use` 自动对齐             |
| pnpm    | **10.34.9**（`packageManager` 字段锁定）                           | 可通过 `corepack enable` 自动使用锁定版本；请勿混用 npm |
| Git     | 2.30+                                                              | 仓库启用了 Husky + lint-staged + commitlint 提交前钩子  |

---

## 二、本地开发流

```bash
# 1. Fork 并克隆仓库
git clone https://github.com/<你的用户名>/aura.git
cd aura

# 2. 切换至 Node 24
fnm use 24

# 3. 安装依赖（跳过 prepare 中的 dumi setup，避免安装期耗时或卡住）
pnpm install --ignore-scripts

# 4. 启动 dumi 文档站进行本地开发与实时预览
pnpm dev
```

### 常用开发命令

```bash
pnpm test              # 运行全仓 Vitest 单元测试
pnpm test:watch        # 监听模式运行测试
pnpm test:coverage     # 运行测试并校验覆盖率阈值
pnpm typecheck         # 全仓 TypeScript 类型检查（strict: true）
pnpm lint              # ESLint 零警告检查（--max-warnings=0）
pnpm format:check:assets # 校验样式 / 文档 / JSON / YAML Prettier 格式
pnpm build:lib         # 拓扑构建所有库包并执行 dts 清理 / 'use client' 注入
pnpm size              # 产物 brotli 体积预算检查（size-limit）
pnpm smoke             # 交付态 esm/ 产物冒烟校验
pnpm verify:fast       # 开发内循环快捷门禁（不含覆盖率插桩）
pnpm verify            # 推送与提 PR 前必跑的完整 CI 等价门禁
```

> **格式约定**：请勿在业务 PR 中运行全仓 `pnpm format`（避免大面积改动历史文件折断 `git blame`）。仅格式化本次变更文件，或交由 `pre-commit` 的 `lint-staged` 自动处理。

---

## 三、Monorepo 包结构

仓库共包含 **12 个工作区包**（10 个前端库包 + 1 个离线 CLI / MCP 包 + 1 个私有 Skill 资产包）：

| 包目录               | 包名                         | 定位                                        |
| -------------------- | ---------------------------- | ------------------------------------------- |
| `packages/design`    | `@aura-react-comp/design`    | 通用基础 UI 组件库（41+ 组件与双轴令牌）    |
| `packages/business`  | `@aura-react-comp/business`  | 基于 antd 封装的中后台业务组件库            |
| `packages/x`         | `@aura-react-comp/x`         | AI 对话与 Agentic UI 组件库                 |
| `packages/motion`    | `@aura-react-comp/motion`    | 令牌驱动的场景化动效组件库                  |
| `packages/charts`    | `@aura-react-comp/charts`    | 2D SVG/Canvas 自研图表库                    |
| `packages/charts-3d` | `@aura-react-comp/charts-3d` | Three.js / R3F 3D 图表与氛围背景库          |
| `packages/editor`    | `@aura-react-comp/editor`    | 基于 Tiptap v3 的富文本编辑器               |
| `packages/icons`     | `@aura-react-comp/icons`     | SVG 图标库                                  |
| `packages/shared`    | `@aura-react-comp/shared`    | 跨包共享工具与令牌桥接                      |
| `packages/request`   | `@aura-react-comp/request`   | 零依赖轻量 Fetch 请求封装                   |
| `packages/cli`       | `@aura-react-comp/cli`       | 离线 AI Agent CLI 与 Stdio MCP Server       |
| `packages/skill`     | `@aura-react-comp/skill`     | AI 编码技能文档源（私有，构建期同步进 CLI） |

---

## 四、组件目录 5 件套规范

在 `packages/design`、`packages/business`、`packages/x` 新增组件时，目录名采用 `kebab-case`，导出名采用 `PascalCase`，必须包含完整的 **5 件套**：

```text
packages/<pkg>/src/<kebab-case-name>/
├── index.tsx        # 组件实现（forwardRef + displayName + JSDoc Props）
├── index.less       # 样式文件（仅消费 var(--aura-*) 令牌，禁止硬编码色值）
├── index.md         # 组件文档（frontmatter 驱动侧边栏自动生成 + API 表格）
├── index.test.tsx   # 单元测试（覆盖正常 / 边界 / 异常三类场景）
└── demo/            # 可运行示例代码（至少包含 basic.tsx）
```

### 核心开发红线

1. **设计令牌优先**：所有颜色、圆角、间距、字号与过渡时长统一消费 `var(--aura-*)`（来源 `packages/design/src/theme/tokens.css`），禁止硬编码 hex/rgb/rgba、`!important` 与 `color-mix()`。
2. **严格 TypeScript**：禁止使用 `any`（宽类型请用 `unknown` 并收窄）；在对应包的 `src/index.ts` 中同时 barrel 导出组件本体与全部公开 Props 类型。
3. **无障碍（a11y）**：可交互元素必须具备语义角色、可访问名称（`aria-label` / `aria-labelledby`）与键盘可操作性；`@aura-react-comp/design` 新增视觉组件须同步在 `packages/design/src/a11y.test.tsx` 追加 `jest-axe` 基线用例。
4. **测试与覆盖率**：覆盖率门禁为全仓硬阈值（语句 ≥ 80% / 分支 ≥ 84% / 函数 ≥ 65% / 行 ≥ 80%），测试应断言用户可见的 DOM 行为而非内部实现细节。
5. **文档与示例**：`index.md` 必须填写完整 frontmatter（`title` / `subtitle` / `description` / `group` / `order` / `toc: content`），侧边栏会由 `.dumirc.ts` 自动扫描生成。

---

## 五、提交规范（Conventional Commits）

本仓库通过 `commitlint`（配置见 `commitlint.config.mjs`）强约束提交信息格式：

```text
<type>(<scope>): <subject>
```

- **允许的 `type`**：
  - `feat`：新增功能或组件
  - `fix`：缺陷修复
  - `perf`：性能优化
  - `refactor`：代码重构（不改变外部行为）
  - `docs`：文档或示例更新
  - `test`：补充或修改测试
  - `build`：构建系统或依赖调整
  - `ci`：CI/CD 工作流配置变更
  - `chore`：杂项维护
  - `style`：纯格式调整（不影响逻辑）
  - `revert`：回滚历史提交
- **常用 `scope`**：`design` / `ui`、`business`、`x`、`motion`、`charts`、`charts-3d`、`editor`、`icons`、`shared`、`request`、`cli`、`docs`、`deps`、`ci`。
- **主题行**：支持中文，总长度不超过 **100** 个字符。

示例：

```bash
feat(design): 为 Progress 组件新增 dashboard 仪表盘形态
fix(x): 修复 ToolCallCard 展开态切换时的键盘焦点丢失
docs(theme): 新增在线交互式主题定制器（Theme Studio）
```

---

## 六、Changeset 与版本管理

如果本次 PR 修改了任何已发布包（`packages/*` 下非 `private` 包）的对外行为、API 或修复了缺陷，请运行以下命令补充 changeset：

```bash
pnpm changeset
```

按提示选择受影响的包与语义化版本级别（`patch` / `minor` / `major`），填写面向使用者的中文变更摘要，并将生成的 `.changeset/*.md` 文件一并提交。仅修改文档、测试或内部脚本的 PR 无需添加 changeset。

---

## 七、`pnpm verify` 与 PR 提交清单

发起 Pull Request 前，请确保在 Node 24 环境下运行并全绿通过：

```bash
pnpm verify
```

该命令等价于 CI 的完整质量门禁，依次执行：
`lint` → `format:check:assets` → `typecheck` → `test:coverage` → `build:lib` → `size` → `smoke`。

### PR 自查清单

- [ ] 分支基于最新 `master` 拉出，且已解决冲突
- [ ] 提交信息符合 Conventional Commits 规范
- [ ] `pnpm verify` 全链路门禁本地通过（无 ESLint 警告、覆盖率达标、产物冒烟通过）
- [ ] 涉及公开包变更时已执行 `pnpm changeset` 补充变更说明
- [ ] 新增/修改组件已补齐 5 件套与可访问性（a11y）检查
- [ ] 样式全部使用 `var(--aura-*)` 设计令牌，在亮暗模式及三套色板下表现正常
- [ ] 如有 UI 交互变更，已在 PR 描述中附上截图或录屏
