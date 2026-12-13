import fs from 'fs';
import os from 'os';
import path from 'path';
import { getCliPackageRoot } from './paths.js';

/** 支持的 10 个主流 AI Agent 开发工具与开放标准 ID */
export type AgentToolId =
  | 'agents'
  | 'claude'
  | 'codex'
  | 'antigravity'
  | 'workbuddy'
  | 'zcode'
  | 'qoder'
  | 'trae'
  | 'cursor'
  | 'windsurf';

export type AgentScope = 'project' | 'global';
export type SkillFormat = 'skill-dir' | 'flat' | 'mdc';
export type McpConfigFormat = 'json' | 'toml';

export interface AgentToolSpec {
  id: AgentToolId;
  aliases: string[];
  name: string;
  vendor: string;
  /** 项目级 Skills 目录（相对于项目根） */
  projectSkillsDir: string;
  /** 全局级 Skills 目录（相对于用户 HOME） */
  globalSkillsDir: string;
  /** 默认 Skill 落盘格式（主流 Agent 统一采用 <skill-name>/SKILL.md 目录标准） */
  defaultSkillFormat: SkillFormat;
  /** 项目级 MCP 配置文件路径（相对于项目根，null 表示该工具主要为全局 MCP 配置） */
  projectMcpPath: string | null;
  /** 全局级 MCP 配置文件路径（相对于用户 HOME） */
  globalMcpPath: string;
  /** MCP 配置文件语法格式 */
  mcpFormat: McpConfigFormat;
  /** MCP 顶层键名（JSON 一般为 mcpServers，TOML 为 mcp_servers） */
  mcpRootKey: string;
  /** 项目指令文件（如 AGENTS.md / CLAUDE.md） */
  instructionsFile: string;
  /** 若该工具自带 CLI 添加 MCP 命令，生成对应快捷命令 */
  buildCliMcpCommand?: (command: string, args: string[]) => string;
  /** 用于 aura doctor / init 自动探测的相对目录（项目根与 HOME） */
  detectProjectPaths: string[];
  detectGlobalPaths: string[];
  /** 补充说明（如 UI 配置入口或版本注意事项） */
  notes?: string;
}

export interface McpServerEntry {
  command: string;
  args: string[];
}

export interface DetectedAgentTool {
  tool: AgentToolSpec;
  hasProjectDir: boolean;
  hasGlobalDir: boolean;
}

/**
 * 主流 AI Agent 开发工具唯一真源注册表。
 * 覆盖 Agent Skills 开放标准及 Claude Code / Codex / Antigravity / WorkBuddy /
 * ZCode / Qoder / Trae(trea) / Cursor / Windsurf。
 */
export const AGENT_TOOLS: readonly AgentToolSpec[] = [
  {
    id: 'agents',
    aliases: ['standard', 'universal', 'agent-skills'],
    name: 'Agent Skills 开放标准',
    vendor: 'Cross-Agent Standard',
    projectSkillsDir: '.agents/skills',
    globalSkillsDir: '.agents/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.mcp.json',
    globalMcpPath: '.agents/mcp.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.agents'],
    detectGlobalPaths: ['.agents'],
    notes:
      '跨工具通用标准目录，可同时被 Antigravity、WorkBuddy、Codex 等多款 Agent 发现。',
  },
  {
    id: 'claude',
    aliases: ['claude-code', 'claudecode', 'project'],
    name: 'Claude Code',
    vendor: 'Anthropic',
    projectSkillsDir: '.claude/skills',
    globalSkillsDir: '.claude/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.mcp.json',
    globalMcpPath: '.claude.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'CLAUDE.md',
    buildCliMcpCommand: (cmd, args) =>
      `claude mcp add aura-ui -- ${cmd} ${args.join(' ')}`,
    detectProjectPaths: ['.claude', 'CLAUDE.md'],
    detectGlobalPaths: ['.claude'],
    notes: '支持项目级 `.mcp.json` 与 `claude mcp add` 命令接入。',
  },
  {
    id: 'codex',
    aliases: ['openai-codex'],
    name: 'OpenAI Codex',
    vendor: 'OpenAI',
    projectSkillsDir: '.codex/skills',
    globalSkillsDir: '.codex/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.codex/config.toml',
    globalMcpPath: '.codex/config.toml',
    mcpFormat: 'toml',
    mcpRootKey: 'mcp_servers',
    instructionsFile: 'AGENTS.md',
    buildCliMcpCommand: (cmd, args) =>
      `codex mcp add aura-ui -- ${cmd} ${args.join(' ')}`,
    detectProjectPaths: ['.codex'],
    detectGlobalPaths: ['.codex'],
    notes:
      '使用 TOML 格式（`[mcp_servers.aura-ui]`）配置 MCP，需开启 `[features] skills = true`。',
  },
  {
    id: 'antigravity',
    aliases: ['agy', 'gemini', 'gemini-cli'],
    name: 'Google Antigravity',
    vendor: 'Google',
    projectSkillsDir: '.agents/skills',
    globalSkillsDir: '.gemini/config/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.agents/mcp_config.json',
    globalMcpPath: '.gemini/config/mcp_config.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.agents', 'GEMINI.md'],
    detectGlobalPaths: ['.gemini/config', '.gemini'],
    notes:
      '项目级自动发现 `.agents/skills/*/SKILL.md` 与 `AGENTS.md` / `GEMINI.md`；全局配置位于 `~/.gemini/config/`。',
  },
  {
    id: 'workbuddy',
    aliases: ['codebuddy', 'tencent-workbuddy'],
    name: 'Tencent WorkBuddy',
    vendor: 'Tencent',
    projectSkillsDir: '.workbuddy/skills',
    globalSkillsDir: '.workbuddy/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.mcp.json',
    globalMcpPath: '.workbuddy/mcp.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.workbuddy', '.codebuddy'],
    detectGlobalPaths: ['.workbuddy', '.codebuddy'],
    notes:
      '遵循 Agent Skills 子目录规范（`<skill-name>/SKILL.md`），兼容项目根 `.mcp.json` 与 `~/.workbuddy/mcp.json`。',
  },
  {
    id: 'zcode',
    aliases: ['zai', 'z-code'],
    name: 'ZCode',
    vendor: 'Z.ai',
    projectSkillsDir: '.zcode/skills',
    globalSkillsDir: '.zcode/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.zcode/mcp.json',
    globalMcpPath: '.zcode/mcp.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.zcode', '.zcodeignore'],
    detectGlobalPaths: ['.zcode'],
    notes:
      '支持工作区 `.zcode/skills/<name>/SKILL.md` 与 UI「Settings → MCP Servers」JSON 导入（本地可执行路径建议使用绝对路径）。',
  },
  {
    id: 'qoder',
    aliases: ['alibaba-qoder'],
    name: 'Alibaba Qoder',
    vendor: 'Alibaba',
    projectSkillsDir: '.qoder/skills',
    globalSkillsDir: '.qoder/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.qoder/settings.json',
    globalMcpPath: '.qoder/settings.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.qoder'],
    detectGlobalPaths: ['.qoder'],
    notes:
      'MCP 服务器声明在 `.qoder/settings.json`（项目级）或 `~/.qoder/settings.json`（用户级）的 `mcpServers` 字段中。',
  },
  {
    id: 'trae',
    aliases: ['trea', 'trae-cn', 'bytedance-trae'],
    name: 'ByteDance Trae',
    vendor: 'ByteDance',
    projectSkillsDir: '.trae/skills',
    globalSkillsDir: '.trae/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.trae/mcp.json',
    globalMcpPath: '.trae/mcp.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.trae', '.trae-cn'],
    detectGlobalPaths: ['.trae', '.trae-cn'],
    notes:
      '同时兼容别名 `trea`；项目级 MCP 需在 Trae 设置中开启 Project MCP（国内版全局目录亦可指定 `--dir ~/.trae-cn/skills`）。',
  },
  {
    id: 'cursor',
    aliases: [],
    name: 'Cursor',
    vendor: 'Anysphere',
    projectSkillsDir: '.cursor/skills',
    globalSkillsDir: '.cursor/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: '.cursor/mcp.json',
    globalMcpPath: '.cursor/mcp.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.cursor'],
    detectGlobalPaths: ['.cursor'],
    notes:
      '默认安装标准 `SKILL.md`；若需旧版 Cursor Rules 可传 `--format mdc --dir .cursor/rules`。',
  },
  {
    id: 'windsurf',
    aliases: ['codeium'],
    name: 'Windsurf',
    vendor: 'Codeium',
    projectSkillsDir: '.windsurf/skills',
    globalSkillsDir: '.codeium/windsurf/skills',
    defaultSkillFormat: 'skill-dir',
    projectMcpPath: null,
    globalMcpPath: '.codeium/windsurf/mcp_config.json',
    mcpFormat: 'json',
    mcpRootKey: 'mcpServers',
    instructionsFile: 'AGENTS.md',
    detectProjectPaths: ['.windsurf'],
    detectGlobalPaths: ['.codeium/windsurf'],
    notes:
      'MCP 配置主要位于全局 `~/.codeium/windsurf/mcp_config.json`；项目规则亦可安装到 `.windsurf/rules`。',
  },
] as const;

/** 获取用户主目录（支持环境变量覆盖以便单测隔离）。 */
export function resolveHomeDir(homeDir?: string): string {
  return homeDir || process.env.HOME || process.env.USERPROFILE || os.homedir();
}

/** 按主 ID 或别名解析单个 AI Agent 工具规格。 */
export function resolveAgentTool(input: string): AgentToolSpec | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  return (
    AGENT_TOOLS.find(
      (t) => t.id === normalized || t.aliases.includes(normalized),
    ) ?? null
  );
}

/**
 * 解析逗号分隔的工具列表或 `all` 关键字（自动去重，遇到无效工具名抛可读错误）。
 */
export function parseAgentToolsList(input: string): AgentToolSpec[] {
  const raw = input.trim().toLowerCase();
  if (!raw || raw === 'all') {
    return [...AGENT_TOOLS];
  }
  const seen = new Set<AgentToolId>();
  const resolved: AgentToolSpec[] = [];
  for (const part of raw.split(',')) {
    const token = part.trim();
    if (!token) continue;
    const spec = resolveAgentTool(token);
    if (!spec) {
      const valid = AGENT_TOOLS.map((t) => t.id).join(', ');
      throw new Error(
        `不支持的 AI Agent 工具 "${token}"。可选值：${valid}（支持逗号多选、all 或别名 trea / agy / codebuddy）。`,
      );
    }
    if (!seen.has(spec.id)) {
      seen.add(spec.id);
      resolved.push(spec);
    }
  }
  if (resolved.length === 0) {
    throw new Error('未指定有效的 AI Agent 工具。');
  }
  return resolved;
}

/** 自动探测当前工作区与宿主机已存在的 AI Agent 工具目录。 */
export function detectInstalledAgentTools(
  cwd = process.cwd(),
  homeDir = resolveHomeDir(),
): DetectedAgentTool[] {
  const results: DetectedAgentTool[] = [];
  for (const tool of AGENT_TOOLS) {
    const hasProjectDir = tool.detectProjectPaths.some((rel) =>
      fs.existsSync(path.join(cwd, rel)),
    );
    const hasGlobalDir = tool.detectGlobalPaths.some((rel) =>
      fs.existsSync(path.join(homeDir, rel)),
    );
    if (hasProjectDir || hasGlobalDir) {
      results.push({ tool, hasProjectDir, hasGlobalDir });
    }
  }
  return results;
}

/** 解析指定工具在对应作用域下的 Skills 目标目录绝对路径。 */
export function resolveToolSkillsDir(
  tool: AgentToolSpec,
  scope: AgentScope,
  cwd = process.cwd(),
  homeDir = resolveHomeDir(),
): string {
  return scope === 'global'
    ? path.join(homeDir, tool.globalSkillsDir)
    : path.join(cwd, tool.projectSkillsDir);
}

/** 解析指定工具在对应作用域下的 MCP 配置文件绝对路径。 */
export function resolveToolMcpPath(
  tool: AgentToolSpec,
  scope: AgentScope,
  cwd = process.cwd(),
  homeDir = resolveHomeDir(),
): string {
  if (scope === 'project' && tool.projectMcpPath) {
    return path.join(cwd, tool.projectMcpPath);
  }
  return path.join(homeDir, tool.globalMcpPath);
}

/** 构造 Aura MCP Server 启动条目（默认 npx 发布版；传 local=true 时使用当前 CLI 绝对路径）。 */
export function buildMcpServerEntry(
  options: { local?: boolean; cliEntryPath?: string } = {},
): McpServerEntry {
  if (options.local) {
    const entry =
      options.cliEntryPath ??
      path.join(getCliPackageRoot(), 'dist', 'index.js');
    return {
      command: 'node',
      args: [entry, 'mcp'],
    };
  }
  return {
    command: 'npx',
    args: ['-y', '@aura-react-comp/cli', 'mcp'],
  };
}

/** 序列化单个工具的 MCP 配置片段（JSON 或 Codex TOML）。 */
export function formatMcpConfigSnippet(
  tool: AgentToolSpec,
  entry: McpServerEntry,
): string {
  if (tool.mcpFormat === 'toml') {
    const argsList = entry.args.map((a) => JSON.stringify(a)).join(', ');
    return [
      `[${tool.mcpRootKey}.aura-ui]`,
      `command = ${JSON.stringify(entry.command)}`,
      `args = [${argsList}]`,
    ].join('\n');
  }
  return JSON.stringify(
    {
      [tool.mcpRootKey]: {
        'aura-ui': {
          command: entry.command,
          args: entry.args,
        },
      },
    },
    null,
    2,
  );
}

/** 字符串感知移除 JSONC 注释（//、/* *\/）与尾逗号，避免误伤字符串内容（如 URL 或含逗号的文本）。 */
function stripJsonCommentsAndTrailingCommas(raw: string): string {
  // 第一遍：字符串感知移除单行与块级注释
  let noComments = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inString) {
      noComments += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      noComments += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      i += 1;
      while (i + 1 < raw.length && raw[i + 1] !== '\n') {
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 1;
      while (i + 1 < raw.length) {
        i += 1;
        if (raw[i] === '*' && raw[i + 1] === '/') {
          i += 1;
          break;
        }
      }
      continue;
    }
    noComments += ch;
  }

  // 第二遍：字符串感知移除对象或数组末尾的尾逗号
  let cleaned = '';
  inString = false;
  escaped = false;
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (inString) {
      cleaned += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < noComments.length && /\s/.test(noComments[j])) {
        j += 1;
      }
      if (noComments[j] === '}' || noComments[j] === ']') {
        continue;
      }
    }
    cleaned += ch;
  }

  return cleaned.trim();
}

/** 安全移除 JSONC 注释与尾逗号后解析 JSON 对象，便于兼容 WorkBuddy / VS Code 等配置。 */
export function parseJsonLenient(raw: string): Record<string, unknown> {
  const stripped = stripJsonCommentsAndTrailingCommas(raw);
  if (!stripped) return {};
  const parsed: unknown = JSON.parse(stripped);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('现有配置文件根节点不是有效的 JSON 对象');
  }
  return parsed as Record<string, unknown>;
}

/** 严格匹配 TOML 顶层段头（[table] 或 [[array_of_tables]]），避免误判多行数组字面量。 */
const TOML_SECTION_HEADER_RE =
  /^[ \t]*(\[\[[ \t]*(?:[A-Za-z0-9_-]+|"[^"\r\n]*"|'[^'\r\n]*')(?:[ \t]*\.[ \t]*(?:[A-Za-z0-9_-]+|"[^"\r\n]*"|'[^'\r\n]*'))*[ \t]*\]\]|\[[ \t]*(?:[A-Za-z0-9_-]+|"[^"\r\n]*"|'[^'\r\n]*')(?:[ \t]*\.[ \t]*(?:[A-Za-z0-9_-]+|"[^"\r\n]*"|'[^'\r\n]*'))*[ \t]*\])[ \t]*(?:#.*)?$/;

/** 统计单行 TOML 在字符串与注释外的方括号净深度，用于跳过多行数组内部行。 */
function countTomlBracketDelta(line: string): number {
  let delta = 0;
  let quote: '"' | "'" | null = null;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (quote === '"' && escaped) {
        escaped = false;
      } else if (quote === '"' && ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '#') break;
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '[') {
      delta += 1;
    } else if (ch === ']') {
      delta -= 1;
    }
  }
  return delta;
}

/** 安全幂等合并 Codex `config.toml` 中的 `[mcp_servers.aura-ui]` 节，不破坏其他节与多行数组。 */
export function upsertTomlMcpSection(
  existingContent: string,
  sectionText: string,
): string {
  const sectionHeader = /^[ \t]*\[mcp_servers\.aura-ui\][ \t]*(?:#.*)?$/m;
  const match = existingContent.match(sectionHeader);
  if (!match || match.index === undefined) {
    const trimmed = existingContent.trimEnd();
    return trimmed ? `${trimmed}\n\n${sectionText}\n` : `${sectionText}\n`;
  }
  const start = match.index;
  const afterHeader = start + match[0].length;
  let end = existingContent.length;

  // 逐行扫描后续内容：仅在多行数组括号深度归零时匹配行首段头
  let offset = afterHeader;
  let bracketDepth = 0;
  while (offset < existingContent.length) {
    const nl = existingContent.indexOf('\n', offset);
    const lineEnd = nl === -1 ? existingContent.length : nl;
    const rawLine = existingContent.slice(offset, lineEnd).replace(/\r$/, '');
    if (
      offset > afterHeader &&
      bracketDepth === 0 &&
      TOML_SECTION_HEADER_RE.test(rawLine)
    ) {
      end = offset;
      break;
    }
    if (offset > afterHeader) {
      bracketDepth = Math.max(0, bracketDepth + countTomlBracketDelta(rawLine));
    }
    if (nl === -1) break;
    offset = nl + 1;
  }

  const before = existingContent.slice(0, start).trimEnd();
  const after = existingContent.slice(end).trimStart();
  const pieces = [before, sectionText, after].filter(Boolean);
  return `${pieces.join('\n\n')}\n`;
}

export interface MergeMcpResult {
  filePath: string;
  format: McpConfigFormat;
  created: boolean;
  written: boolean;
  preview: string;
}

/**
 * 将 `aura-ui` MCP 服务器安全合并写入目标配置文件（JSON 或 TOML）。
 * `dryRun=true` 时只计算合并后文本，不触碰磁盘。
 */
export function mergeMcpConfigFile(
  filePath: string,
  tool: AgentToolSpec,
  entry: McpServerEntry,
  dryRun = false,
): MergeMcpResult {
  const existed = fs.existsSync(filePath);
  const existingContent = existed ? fs.readFileSync(filePath, 'utf-8') : '';

  let nextContent: string;
  if (tool.mcpFormat === 'toml') {
    const section = formatMcpConfigSnippet(tool, entry);
    nextContent = upsertTomlMcpSection(existingContent, section);
  } else {
    const doc = existed ? parseJsonLenient(existingContent) : {};
    const existingServers =
      doc[tool.mcpRootKey] &&
      typeof doc[tool.mcpRootKey] === 'object' &&
      !Array.isArray(doc[tool.mcpRootKey])
        ? ({ ...(doc[tool.mcpRootKey] as Record<string, unknown>) } as Record<
            string,
            unknown
          >)
        : {};
    existingServers['aura-ui'] = {
      command: entry.command,
      args: entry.args,
    };
    doc[tool.mcpRootKey] = existingServers;
    nextContent = `${JSON.stringify(doc, null, 2)}\n`;
  }

  if (!dryRun) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, nextContent, 'utf-8');
  }

  return {
    filePath,
    format: tool.mcpFormat,
    created: !existed,
    written: !dryRun,
    preview: nextContent,
  };
}

const AURA_BLOCK_START = '<!-- aura:start -->';
const AURA_BLOCK_END = '<!-- aura:end -->';

/** 生成注入到 `AGENTS.md` / `CLAUDE.md` 的精简 Aura AI Agent 协作指令块。 */
export function buildAuraAgentsBlock(): string {
  return [
    AURA_BLOCK_START,
    '## Aura 组件库 AI Agent 协作约定',
    '',
    '本项目使用 **Aura UI**（React 18 + TypeScript + 双轴 CSS Variables）。生成或修改界面代码前请遵循以下规则：',
    '',
    '1. **先查后写（零 Props 幻觉）**：优先通过 MCP 工具 `aura_search` / `aura_info` / `aura_doc`（或 CLI `aura search` / `aura doc`）核对组件真实包名与 Props，禁止臆造属性。',
    '2. **选对所属包**：基础原语用 `@aura-react-comp/design`（含 `Modal` / `Drawer` / `Popover` / `Skeleton` / `Progress` / `ThemeProvider` / `LocaleProvider`）；中后台列表/表单弹窗用 `@aura-react-comp/business`（`ProTable` / `ModalForm`）；AI 对话与 Agent 审批用 `@aura-react-comp/x`（`Bubble` / `ToolCallCard` / `ArtifactPanel` / `useXChat`）；动效用 `@aura-react-comp/motion`；2D/3D 可视化用 `@aura-react-comp/charts` 与 `@aura-react-comp/charts-3d`。',
    '3. **零硬编码颜色**：统一消费 `var(--aura-*)` / `var(--aura-x-*)` / `var(--aura-motion-*)`（可用 `aura_token` 查询）；暗色与色板通过 `ThemeProvider` 双轴切换（`data-mode` × `data-palette`）。',
    '4. **高频避坑**：`Flex` 使用 `justify="between"`（不是 `space-between`）；`Card` 使用复合 `Card.Header/Title/Body` 且 `variant="outlined"`（无 `title`/`bordered`）；`Tag` 与 `Badge` 使用 `variant`（`Tag` 无 `color`，`Badge` 无 `primary`）。',
    AURA_BLOCK_END,
  ].join('\n');
}

export interface UpsertInstructionsResult {
  filePath: string;
  action: 'created' | 'updated' | 'appended';
  written: boolean;
}

/**
 * 幂等注入或原地更新目标指令文件（如 `AGENTS.md` / `CLAUDE.md`）中的 Aura 规范块。
 */
export function upsertAgentsInstructions(
  filePath: string,
  dryRun = false,
): UpsertInstructionsResult {
  const block = buildAuraAgentsBlock();
  const existed = fs.existsSync(filePath);
  let action: 'created' | 'updated' | 'appended' = 'created';
  let nextContent: string;

  if (!existed) {
    nextContent = `# AI Agent Guidelines\n\n${block}\n`;
  } else {
    const existing = fs.readFileSync(filePath, 'utf-8');
    const startIdx = existing.indexOf(AURA_BLOCK_START);
    const endIdx = existing.indexOf(AURA_BLOCK_END);
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      action = 'updated';
      const before = existing.slice(0, startIdx);
      const after = existing.slice(endIdx + AURA_BLOCK_END.length);
      nextContent = `${before}${block}${after}`;
    } else {
      action = 'appended';
      const trimmed = existing.trimEnd();
      nextContent = trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
    }
  }

  if (!dryRun) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, nextContent, 'utf-8');
  }

  return { filePath, action, written: !dryRun };
}
