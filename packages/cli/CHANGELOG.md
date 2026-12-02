# @aura-react-comp/cli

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
