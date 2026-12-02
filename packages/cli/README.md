# @aura-react-comp/cli

Aura UI 面向 **AI Agent 开发时代** 的命令行与 MCP Server 工具包：一站式提供 **9 工具 + 5 Resources + 2 Prompts 的离线 MCP Server**、符合 **Agent Skills 开放标准（`<skill-name>/SKILL.md`）** 的多工具技能分发、**JSON / Codex TOML 安全配置合并**、`AGENTS.md` 规范注入以及环境体检。

原生适配 **Claude Code、OpenAI Codex、Google Antigravity、Tencent WorkBuddy、ZCode、Alibaba Qoder、ByteDance Trae（别名 `trea`）、Cursor、Windsurf** 与通用 **`.agents/skills`** 标准。

> 本包内置全 10 个组件库的离线 AI 资产（141 条组件与 Provider 元数据、Design/X/Motion Tokens、LLMs 三件套与 4 份 Skills，打包于 `dist/assets/`），运行期不依赖 Aura 源码，任何外部项目均可通过 `npx -y @aura-react-comp/cli` 零配置使用。

## 快速开始

```bash
# 1. 一键体检当前项目与 10 大 AI Agent 工具就绪状态
npx -y @aura-react-comp/cli doctor

# 2. 一键初始化 AI Agent 开发环境（Skills + MCP 配置 + AGENTS.md）
npx -y @aura-react-comp/cli init --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae --dry-run
npx -y @aura-react-comp/cli init --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 3. 也可全局安装后直接使用 aura 命令
pnpm add -g @aura-react-comp/cli
aura --help
```

> 本地开发 Aura 仓库时，可执行 `pnpm -C packages/cli build` 后通过 `node packages/cli/dist/index.js ... --local` 调试。

构建产物通过 `bin` 暴露为 `aura`（要求 Node `^20.19.0 || ^22.13.0 || >=24`）：

```json
{ "bin": { "aura": "./dist/index.js" } }
```

## 9 大 CLI 命令一览

| 命令                      | 说明                                                       | 关键选项                                                                                                                              |
| :------------------------ | :--------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| `aura init`               | 一键初始化 Skills、MCP 配置与 `AGENTS.md`/`CLAUDE.md`      | `-t, --tool <tools>`、`-g, --global`、`--local`、`--no-mcp`、`--no-agents-md`、`--claude-md`、`--dry-run`                             |
| `aura mcp`                | 启动 Stdio MCP Server（9 工具 + 5 Resources + 2 Prompts）  | —                                                                                                                                     |
| `aura mcp-config [tools]` | 输出或安全合并各主流 AI 工具 MCP 配置（JSON / Codex TOML） | `-g, --global`、`--local`、`-w, --write`、`--dry-run`                                                                                 |
| `aura skill`              | 安装标准 `<skill-name>/SKILL.md` 到指定 AI Agent 工具      | `-t, --tool <tools>`（兼容 `--ide`）、`-g, --global`、`-d, --dir <dir>`、`--format <skill-dir\|flat\|mdc>`、`--dry-run`、`-l, --list` |
| `aura search <query>`     | 按中英文意图跨全 10 包加权检索组件                         | `-p, --package <pkg>`、`-n, --limit <n>`、`--json`                                                                                    |
| `aura list [package]`     | 列出全 10 包或指定包的组件索引                             | `--json`                                                                                                                              |
| `aura doc <component>`    | 查询任意组件文档、示例或公开 TypeScript 类型               | `--demo`、`--types`、`--json`                                                                                                         |
| `aura token [filter]`     | 查询全量 CSS Variables（`design` + `x` + `motion`）        | `-s, --scope <all\|design\|x\|motion>`、`--json`                                                                                      |
| `aura doctor`             | 诊断 Node、离线资产与 10 大 AI Agent 工具的接入状态        | `--json`                                                                                                                              |

## 支持的 10 大 AI Agent 工具（`--tool`）

`agents`（开放标准 `.agents/skills`）、`claude`（Claude Code）、`codex`（OpenAI Codex，TOML MCP）、`antigravity`（别名 `agy` / `gemini`）、`workbuddy`（别名 `codebuddy`）、`zcode`、`qoder`、`trae`（别名 `trea`）、`cursor`、`windsurf`；支持逗号多选与 `all`。

## MCP Server 能力

- **9 个离线 Tools**：`aura_search`、`aura_list`、`aura_info`、`aura_doc`、`aura_demo`、`aura_semantic`、`aura_token`（`scope` / `filter`）、`aura_llms`、`aura_changelog`
- **5 个标准 Resources**：`aura://llms.txt`、`aura://llms-full.txt`、`aura://llms-semantic.md`、`aura://tokens`、`aura://manifest`
- **2 个内置 Prompts**：`aura-expert`、`aura-page-generator`

完整工具矩阵、各 IDE 手动配置片段与实战示例见 [docs/guide/ai.md](../../docs/guide/ai.md)。

## 运行时依赖

| 依赖                        | 用途                                        |
| :-------------------------- | :------------------------------------------ |
| `@modelcontextprotocol/sdk` | MCP 协议（Tools / Resources / Prompts）实现 |
| `commander`                 | 命令行参数解析                              |
| `zod`                       | 工具入参校验                                |

## 许可证

MIT
