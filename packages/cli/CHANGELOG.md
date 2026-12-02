# @aura-react-comp/cli

## 0.1.0

### Minor Changes

- 首次公开发布 `@aura-react-comp/cli`（bin 命令 `aura`），面向 AI Agent 开发提供全 10 包（141 条元数据）零配置离线能力：
  - **MCP Server（`aura mcp`）**：9 个离线工具（含省 Token 意图检索 `aura_search` 与分域令牌查询 `aura_token`）、5 个标准 MCP Resources（`aura://llms.txt`、`aura://llms-full.txt`、`aura://llms-semantic.md`、`aura://tokens`、`aura://manifest`）与 2 个 Prompts（`aura-expert`、`aura-page-generator`）。
  - **10 大 AI Agent 工具一键适配（`aura init` / `aura skill` / `aura mcp-config` / `aura doctor`）**：原生支持 Agent Skills 开放标准（`<skill-name>/SKILL.md`）与 JSON / Codex TOML 安全合并，覆盖 Claude Code、OpenAI Codex、Google Antigravity、Tencent WorkBuddy、ZCode、Alibaba Qoder、ByteDance Trae（别名 `trea`）、Cursor、Windsurf 与 `.agents/skills`。
  - **全包离线终端查询（`aura search` / `list` / `doc` / `token`）**：构建期预打包全 10 个组件库文档、示例、公开类型、Design/X/Motion Tokens、LLMs 三件套与 4 份 Skills 到 `dist/assets/`，外部项目开箱离线可用。
