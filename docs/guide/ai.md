---
toc: content
---

# AI 智能协同

Aura 是一个`AI Agent 原生（Agent-Native）`的 React 组件库。面向现代 AI Agent 开发范式，Aura 通过 **`@aura-react-comp/cli`** 提供一整套零配置离线工具链：标准 **MCP Server（9 工具 + 5 Resources + 2 Prompts）**、符合 **Agent Skills 开放标准（`<skill-name>/SKILL.md`）** 的技能包、**多工具一键初始化（`aura init`）**、**安全配置合并（`aura mcp-config`）**、**`AGENTS.md` / `CLAUDE.md` 规范注入** 以及 **环境体检（`aura doctor`）**。

原生适配 **Claude Code、OpenAI Codex、Google Antigravity、Tencent WorkBuddy、ZCode、Alibaba Qoder、ByteDance Trae（兼容别名 `trea`）、Cursor、Windsurf** 及通用 **`.agents/skills`** 标准目录。

---

## 一分钟一键接入（`aura init`）

> `@aura-react-comp/cli` 已公开发布至 npm，构建期已将全部 10 个库包（141 条元数据）、Tokens、LLMs 文档与 4 份 Skills 预打包进离线资产，**运行期不依赖 Aura 源码**，任何外部项目均可通过 `npx -y @aura-react-comp/cli` 零配置使用。

```bash
# 1. 自动探测当前环境已安装的 AI Agent 工具并预览变更（--dry-run 不落盘）
npx -y @aura-react-comp/cli init --dry-run

# 2. 一键初始化主流 AI Agent 工具（自动安装 SKILL.md + 安全合并 MCP + 注入 AGENTS.md）
npx -y @aura-react-comp/cli init \
  --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 3. 随时运行环境体检，确认全部 AI Agent 工具的 Skills / MCP / AGENTS.md 就绪状态
npx -y @aura-react-comp/cli doctor
```

> 本地开发 Aura 仓库本身时，可执行 `pnpm -C packages/cli build` 后使用 `node packages/cli/dist/index.js ... --local` 调试未发布改动。

`aura init` 执行三项**幂等、安全、非破坏性**动作：

1. **安装标准 Agent Skills**：按 `<skills-dir>/<skill-name>/SKILL.md` 规范写入 4 份全包技能（共享目录自动去重）。
2. **安全合并 MCP 配置**：读取目标工具现有 JSON 或 Codex TOML 文件，仅写入/更新 `aura-ui` 条目，不破坏已有其他服务器配置。
3. **幂等注入 `AGENTS.md`（及 `CLAUDE.md`）**：在 `<!-- aura:start --> ... <!-- aura:end -->` 标记块内写入精简 Aura 约束，重跑自动原地更新。

---

## 核心设计

Aura 针对 AI Agent 开发做了四项底层工程设计：

1. **API 高度内聚**：采用 Compound Component 复合组件架构（`Card.Header/Title/Body`、`Form.Item`、`Layout.Body`、`Bubble.List`），显著降低 Agent 组装代码时的 Props 幻觉。
2. **语义化 BEM + 双轴令牌**：严格 `.aura-*` BEM 类名与双轴 CSS Variables（`data-mode="light|dark"` × `data-palette="violet|ocean|sunset"`），结合 `aura_token`（含 `--aura-*`、`--aura-x-*`、`--aura-motion-*`），实现零硬编码色值开发。
3. **渐进式上下文披露（省 Token）**：
   - Agent 先用 `aura_search` 按中英文意图检索 Top-N 组件（比全量列表节省约 90% 上下文 Token），再用 `aura_info` / `aura_doc` 精确拉取单一组件签名；
   - 静态知识以 `public/llms.txt`、`public/llms-full.txt`、`public/llms-semantic.md` 维护，并通过标准 MCP Resources（`aura://...`）与 `<skill-name>/SKILL.md` 按需展开。
4. **全 10 包离线资产化**：`scripts/gen-ai-assets.mjs` 在 CLI 构建期采集全部 **10 个发布包（141 条组件与 Provider 元数据）**、Tokens、LLMs 文档与 Skills 到 `packages/cli/dist/assets/`，外部项目离线零依赖运行。

---

## 主流 AI Agent 工具适配矩阵

所有 10 套主流 AI 开发工具均收口于同一份配置注册表，支持 `--tool` 逗号多选、`all` 全选及常见别名（如 `trea` → `trae`、`agy` → `antigravity`、`codebuddy` → `workbuddy`）：

| 工具 ID（及别名）               | 工具名称                  | 项目级 / 全局级 Skills 目录（`<name>/SKILL.md`）    | 项目级 / 全局级 MCP 配置                                         |   格式   | 指令文件    |
| :------------------------------ | :------------------------ | :-------------------------------------------------- | :--------------------------------------------------------------- | :------: | :---------- |
| `agents` (`standard`)           | **Agent Skills 开放标准** | `./.agents/skills` / `~/.agents/skills`             | `./.mcp.json` / `~/.agents/mcp.json`                             |   JSON   | `AGENTS.md` |
| `claude` (`claude-code`)        | **Claude Code**           | `./.claude/skills` / `~/.claude/skills`             | `./.mcp.json` / `~/.claude.json`                                 |   JSON   | `CLAUDE.md` |
| `codex` (`openai-codex`)        | **OpenAI Codex**          | `./.codex/skills` / `~/.codex/skills`               | `./.codex/config.toml` / `~/.codex/config.toml`                  | **TOML** | `AGENTS.md` |
| `antigravity` (`agy`, `gemini`) | **Google Antigravity**    | `./.agents/skills` / `~/.gemini/config/skills`      | `./.agents/mcp_config.json` / `~/.gemini/config/mcp_config.json` |   JSON   | `AGENTS.md` |
| `workbuddy` (`codebuddy`)       | **Tencent WorkBuddy**     | `./.workbuddy/skills` / `~/.workbuddy/skills`       | `./.mcp.json` / `~/.workbuddy/mcp.json`                          |   JSON   | `AGENTS.md` |
| `zcode` (`zai`)                 | **ZCode**                 | `./.zcode/skills` / `~/.zcode/skills`               | `./.zcode/mcp.json` / `~/.zcode/mcp.json`                        |   JSON   | `AGENTS.md` |
| `qoder`                         | **Alibaba Qoder**         | `./.qoder/skills` / `~/.qoder/skills`               | `./.qoder/settings.json` / `~/.qoder/settings.json`              |   JSON   | `AGENTS.md` |
| `trae` (`trea`)                 | **ByteDance Trae**        | `./.trae/skills` / `~/.trae/skills`                 | `./.trae/mcp.json` / `~/.trae/mcp.json`                          |   JSON   | `AGENTS.md` |
| `cursor`                        | **Cursor**                | `./.cursor/skills` / `~/.cursor/skills`             | `./.cursor/mcp.json` / `~/.cursor/mcp.json`                      |   JSON   | `AGENTS.md` |
| `windsurf`                      | **Windsurf**              | `./.windsurf/skills` / `~/.codeium/windsurf/skills` | `~/.codeium/windsurf/mcp_config.json`                            |   JSON   | `AGENTS.md` |

---

## MCP Server

Aura 内置标准 **Model Context Protocol (MCP)** 服务（Stdio 协议），无需人工抄写各工具配置文件，可直接用 `aura mcp-config` 一键生成或安全合并：

```bash
# 查看指定工具（或全部工具）的 MCP 配置片段
npx -y @aura-react-comp/cli mcp-config claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 安全合并写入项目级或全局（-g）MCP 配置文件（先用 --dry-run 预览）
npx -y @aura-react-comp/cli mcp-config codex,antigravity,qoder,trae --write --dry-run
npx -y @aura-react-comp/cli mcp-config codex,antigravity,qoder,trae --write
```

### 1. 各主流 AI 工具手动配置示例

> 以下配置均直接使用已发布的 `npx -y @aura-react-comp/cli mcp`；如需在 Aura 仓库本地调试未发布源码，可追加 `--local` 运行 `node packages/cli/dist/index.js mcp-config <tool> --local` 生成本地绝对路径配置。

#### Claude Code

```bash
# CLI 一键注册（注意 -- 位于启动命令之前）
claude mcp add aura-ui -- npx -y @aura-react-comp/cli mcp
```

#### OpenAI Codex（TOML）

在 `.codex/config.toml`（项目级）或 `~/.codex/config.toml`（全局）中添加，或使用 `codex mcp add`：

```bash
codex mcp add aura-ui -- npx -y @aura-react-comp/cli mcp
```

```toml
[mcp_servers.aura-ui]
command = "npx"
args = ["-y", "@aura-react-comp/cli", "mcp"]
```

#### Google Antigravity

在 `.agents/mcp_config.json`（项目级）或 `~/.gemini/config/mcp_config.json`（全局）中添加：

```json
{
  "mcpServers": {
    "aura-ui": {
      "command": "npx",
      "args": ["-y", "@aura-react-comp/cli", "mcp"]
    }
  }
}
```

#### Tencent WorkBuddy / ZCode / ByteDance Trae / Cursor / Windsurf

- **WorkBuddy**：项目根 `.mcp.json` 或全局 `~/.workbuddy/mcp.json`
- **ZCode**：工作区 `.zcode/mcp.json` 或在 UI **Settings → MCP Servers** 导入 JSON（本地路径建议使用绝对路径）
- **Trae**：项目根 `.trae/mcp.json`（需在设置中开启 Project MCP）或全局 `~/.trae/mcp.json`
- **Cursor**：`.cursor/mcp.json` 或 `~/.cursor/mcp.json`
- **Windsurf**：`~/.codeium/windsurf/mcp_config.json`

以上工具均使用标准 `mcpServers` JSON 结构：

```json
{
  "mcpServers": {
    "aura-ui": {
      "command": "npx",
      "args": ["-y", "@aura-react-comp/cli", "mcp"]
    }
  }
}
```

#### Alibaba Qoder

在 `.qoder/settings.json`（项目级）或 `~/.qoder/settings.json`（全局）中合并 `mcpServers` 字段：

```json
{
  "mcpServers": {
    "aura-ui": {
      "command": "npx",
      "args": ["-y", "@aura-react-comp/cli", "mcp"]
    }
  }
}
```

### 2. MCP 工具、Resources 与提示词清单

#### 9 个离线工具（Tools）

| 工具名称         | 功能描述                                                                       | 参数                                                                                         |
| :--------------- | :----------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| `aura_search`    | **推荐首选**：按中英文功能意图跨全 10 包加权检索组件（节省约 90% Token）       | `query`（如 `审批`、`流式`、`地球`、`骨架屏`）、`package?`、`limit?`                         |
| `aura_list`      | 列出全部 10 个发布包（141 项）的组件索引，支持按包名过滤                       | `package?`（`design` / `business` / `x` / `motion` / `charts` / `charts-3d` / `editor` 等）  |
| `aura_info`      | 获取任意组件的所属包名与公开 TypeScript API 定义                               | `component`（如 `Button`、`Modal`、`ThemeProvider`、`ToolCallCard`、`DandelionField`）       |
| `aura_doc`       | 获取任意组件的完整开发文档、基础示例与公开类型定义                             | `component`（支持别名与 `包名/组件名` 消歧，如 `charts-3d/Bar3D`）                           |
| `aura_demo`      | 获取任意组件的基础示例代码                                                     | `component`（组件名或别名）                                                                  |
| `aura_semantic`  | 查询组件的 DOM 结构与 `.aura-*` CSS 类名语义                                   | `component`（组件名）                                                                        |
| `aura_token`     | 获取全量 Design Token（`design` 基座/色板 + `--aura-x-*` + `--aura-motion-*`） | `scope?`（`all` / `design` / `x` / `motion`）、`filter?`（如 `primary`、`mask`、`duration`） |
| `aura_llms`      | 按级别获取 LLMs 专用文档（全 10 包概览 / 基础组件完整 API / 语义结构）         | `level`（`compact` / `full` / `semantic`）                                                   |
| `aura_changelog` | 获取各发布包当前版本与最近变更记录（外部项目离线可用）                         | 无                                                                                           |

#### 5 个标准 MCP Resources（支持 `@resource` 直接挂载）

| Resource URI              | MIME 类型          | 内容说明                                                    |
| :------------------------ | :----------------- | :---------------------------------------------------------- |
| `aura://llms.txt`         | `text/plain`       | 全 10 包组件与生态精炼概览                                  |
| `aura://llms-full.txt`    | `text/plain`       | `@aura-react-comp/design` 基础组件与 Provider 完整 API 文档 |
| `aura://llms-semantic.md` | `text/markdown`    | 组件 DOM 结构与 `.aura-*` CSS 语义类名                      |
| `aura://tokens`           | `text/markdown`    | 全量 Design + X + Motion CSS Variables                      |
| `aura://manifest`         | `application/json` | 全 10 包 141 项组件结构化元数据清单                         |

#### 2 个内置提示词（Prompts）

| 提示词（Prompt）      | 适用场景                                                                 |
| :-------------------- | :----------------------------------------------------------------------- |
| `aura-expert`         | 让 AI Agent 化身 Aura 全栈专家，掌握全 10 包矩阵、双轴主题与选型原则。   |
| `aura-page-generator` | 引导 AI Agent 严格核对真实 Props 与 Design Token，零幻觉生成生产级页面。 |

---

## CLI 命令行工具

`@aura-react-comp/cli`（bin 命令名 `aura`）面向 AI Agent 编排脚本与人类开发者共提供 **9 个离线子命令**：

| 命令                      | 说明                                                      | 常用选项                                                                                                              |
| :------------------------ | :-------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| `aura init`               | 一键初始化 AI Agent 环境（Skills + MCP + `AGENTS.md`）    | `-t, --tool <tools>`、`-g, --global`、`--local`、`--claude-md`、`--dry-run`                                           |
| `aura mcp`                | 启动 Stdio MCP Server（9 工具 + 5 Resources + 2 Prompts） | —                                                                                                                     |
| `aura mcp-config [tools]` | 生成或安全合并各主流 AI 工具的 MCP 配置（JSON / TOML）    | `-g, --global`、`--local`、`-w, --write`、`--dry-run`                                                                 |
| `aura skill`              | 按 `<skill-name>/SKILL.md` 标准安装 4 份 Aura Skills      | `-t, --tool <tools>`、`-g, --global`、`-d, --dir <dir>`、`--format <skill-dir\|flat\|mdc>`、`--dry-run`、`-l, --list` |
| `aura search <query>`     | 跨全 10 包按中英文意图检索组件                            | `-p, --package <pkg>`、`-n, --limit <n>`、`--json`                                                                    |
| `aura list [package]`     | 列出全 10 包或指定包的组件索引                            | `--json`                                                                                                              |
| `aura doc <component>`    | 查询任意组件文档、基础示例或公开 TypeScript 类型          | `--demo`、`--types`、`--json`                                                                                         |
| `aura token [filter]`     | 查询全量 CSS Variables（`design` / `x` / `motion`）       | `-s, --scope <all\|design\|x\|motion>`、`--json`                                                                      |
| `aura doctor`             | 体检 Node、离线资产与 10 大 AI Agent 工具的接入就绪度     | `--json`                                                                                                              |

```bash
# 按中英文意图快速检索组件
npx -y @aura-react-comp/cli search 审批
npx -y @aura-react-comp/cli search 骨架屏 --json

# 查询组件文档、示例或公开 TypeScript 接口
npx -y @aura-react-comp/cli doc ToolCallCard --types
npx -y @aura-react-comp/cli doc charts-3d/Bar3D --demo

# 按作用域查询 Design Tokens
npx -y @aura-react-comp/cli token duration --scope motion
npx -y @aura-react-comp/cli token --scope x --json
```

---

## Agent Skills（开放标准）

Aura 内置 **4 份高内聚 Skill 规范**，安装时默认严格按照 **Agent Skills 开放标准**输出为 `<target>/<skill-name>/SKILL.md` 子目录结构，便于 Claude Code、Codex、Antigravity、WorkBuddy、ZCode、Qoder、Trae 等主流 Agent 通过渐进式披露自动发现：

```text
<target-skills-dir>/
├── aura-best-practices/SKILL.md
├── aura-component-guide/SKILL.md
├── aura-page-generator/SKILL.md
└── aura-theme-customize/SKILL.md
```

### 1. 按工具安装

```bash
# 预览内置 Skills 与全部 10 大 AI 工具目录映射
npx -y @aura-react-comp/cli skill --list

# 默认安装到当前项目通用标准目录 (./.agents/skills/<name>/SKILL.md)
npx -y @aura-react-comp/cli skill

# 一次安装到多个主流 AI Agent 工具的项目目录（支持别名 trea / agy / codebuddy）
npx -y @aura-react-comp/cli skill --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 安装到用户全局目录（加 -g）
npx -y @aura-react-comp/cli skill --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae -g

# 如需兼容 Cursor 旧版 .mdc 规则格式
npx -y @aura-react-comp/cli skill --tool cursor --format mdc --dir .cursor/rules
```

### 2. 技能内容简介

- **`aura-component-guide`**：全 10 包（141 项）选型矩阵、复合组件避坑约束、双轴 `ThemeProvider` / `LocaleProvider` 用法与经源码校验的高频 Props 速查。
- **`aura-best-practices`**：跨包场景选型对照（`Popconfirm` / `Popover` / `Modal` / `Drawer` / `ProTable` / `ToolCallCard` / `Scene3D` 等）、a11y、性能与 MCP 协同准则。
- **`aura-page-generator`**：5 类零假 Props 的生产级页面模板（登录页、仪表盘、基础列表页、中后台 CRUD 与 AI Agent 审批工作台）。
- **`aura-theme-customize`**：双轴主题（`data-mode` × `data-palette`：`violet` / `ocean` / `sunset`）、全量 Token（`--aura-*` / `--aura-x-*` / `--aura-motion-*`）、`BusinessProvider` / `XProvider` 桥接与 `LocaleProvider` 国际化指南。

---

## AI Agent 实战示例

完成 `aura init` 后，在 Claude Code、Codex、Antigravity、WorkBuddy、ZCode、Qoder、Trae 或 Cursor 中可直接发出自然语言任务：

> 💡 **示例 1（意图检索 + 交互组件）**
>
> _“给列表项加上删除二次确认，点击编辑打开右侧抽屉修改详情，支持中英文切换。”_
>
> _（Agent 会先用 `aura_search("抽屉 确认")` 精准命中 `Popconfirm`、`Drawer` 与 `LocaleProvider`，再经 `aura_info` 校验 `open` / `onClose` / `placement` 等真实 Props 生成无障碍代码。）_

> 💡 **示例 2（生产级管理页面）**
>
> _“生成一个带顶部搜索、卡片列表、新增弹窗和底部分页的用户中心页，严禁硬编码色值。”_
>
> _（Agent 激活 `aura-page-generator` 技能并读取 `aura://tokens`，使用 `Layout.Body`、`Flex`（`justify="between"`）、`Card.Header/Title/Body`、`Input.Search`、`Tag`（`variant="success"`）、`Modal` 与 `Pagination`，样式全部消费 `var(--aura-*)`。）_

> 💡 **示例 3（AI Agent 工具审批工作台）**
>
> _“基于 `@aura-react-comp/x` 搭建带流式输出、MCP 工具人工审批卡片与 HTML 沙箱产物预览的 Agent 控制台。”_
>
> _（Agent 通过 `aura_doc("ToolCallCard")`、`aura_doc("ArtifactPanel")` 与 `aura_token(scope="x")` 核对签名与 `--aura-x-*` 令牌，完整产出含 `XProvider` 与 `import '@aura-react-comp/x/style.css'` 的实现。）_
