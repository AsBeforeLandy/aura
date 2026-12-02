import path from 'path';
import {
  buildMcpServerEntry,
  detectInstalledAgentTools,
  mergeMcpConfigFile,
  parseAgentToolsList,
  resolveHomeDir,
  resolveToolMcpPath,
  upsertAgentsInstructions,
  type AgentScope,
  type AgentToolSpec,
  type MergeMcpResult,
  type SkillFormat,
  type UpsertInstructionsResult,
} from '../utils/agents.js';
import { installSkill, type InstallSkillResult } from './skill.js';

export interface InitAgentOptions {
  /** 目标 AI Agent 工具（逗号多选或 all）；缺省时自动探测本机/项目工具，均未命中时回退为开放标准 agents */
  tools?: string;
  /** 安装作用域：project（默认）| global */
  scope?: AgentScope;
  /** 使用当前本机 CLI 绝对路径配置 MCP（适合本地未发布阶段） */
  local?: boolean;
  /** 可选自定义 CLI 入口路径（用于测试） */
  cliEntryPath?: string;
  /** 是否写入 MCP 配置文件，默认 true */
  mcp?: boolean;
  /** 是否注入/更新项目指令文件（AGENTS.md / CLAUDE.md），默认 true */
  agentsMd?: boolean;
  /** 显式同时注入 CLAUDE.md */
  claudeMd?: boolean;
  /** Skill 落盘格式（默认遵循各工具标准 <name>/SKILL.md） */
  format?: SkillFormat;
  /** 仅预览操作计划，不写入磁盘 */
  dryRun?: boolean;
  /** 项目根目录（默认 process.cwd()） */
  cwd?: string;
  /** 可选自定义 HOME 目录（用于测试隔离） */
  homeDir?: string;
  /** 可选自定义离线资产目录（用于测试） */
  assetsDir?: string;
}

export interface InitAgentResult {
  detectedAutomatically: boolean;
  tools: AgentToolSpec[];
  skillResult: InstallSkillResult;
  mcpResults: MergeMcpResult[];
  instructionResults: UpsertInstructionsResult[];
  dryRun: boolean;
  summaryText: string;
}

/**
 * 一键初始化当前项目的 Aura AI Agent 开发环境：
 * 1. 自动探测或按 --tool 解析目标 AI 工具；
 * 2. 按 Agent Skills 标准（<skill-name>/SKILL.md）安装全套 Skills；
 * 3. 安全幂等合并写入对应工具的 MCP 配置（JSON / Codex TOML）；
 * 4. 向项目 AGENTS.md（及 Claude 场景下的 CLAUDE.md）幂等注入 Aura 协作约定。
 */
export async function runInitAgent(
  options: InitAgentOptions = {},
): Promise<InitAgentResult> {
  const cwd = options.cwd ?? process.cwd();
  const homeDir = resolveHomeDir(options.homeDir);
  const scope: AgentScope = options.scope ?? 'project';
  const dryRun = options.dryRun ?? false;
  const shouldWriteMcp = options.mcp !== false;
  const shouldWriteAgentsMd = options.agentsMd !== false;

  let detectedAutomatically = false;
  let tools: AgentToolSpec[];

  if (options.tools) {
    tools = parseAgentToolsList(options.tools);
  } else {
    detectedAutomatically = true;
    const detected = detectInstalledAgentTools(cwd, homeDir).map((d) => d.tool);
    tools = detected.length > 0 ? detected : parseAgentToolsList('agents');
  }

  // 1. 安装 Skills
  const skillResult = await installSkill({
    tools: tools.map((t) => t.id).join(','),
    scope,
    format: options.format,
    dryRun,
    cwd,
    homeDir,
    assetsDir: options.assetsDir,
    quiet: true,
  });

  // 2. 合并写入 MCP 配置（共享文件自动去重，只合并一次）
  const mcpResults: MergeMcpResult[] = [];
  if (shouldWriteMcp) {
    const entry = buildMcpServerEntry({
      local: options.local,
      cliEntryPath: options.cliEntryPath,
    });
    const seenMcpPaths = new Set<string>();
    for (const tool of tools) {
      const mcpPath = resolveToolMcpPath(tool, scope, cwd, homeDir);
      if (seenMcpPaths.has(mcpPath)) continue;
      seenMcpPaths.add(mcpPath);
      mcpResults.push(mergeMcpConfigFile(mcpPath, tool, entry, dryRun));
    }
  }

  // 3. 幂等注入项目指令文件（AGENTS.md，如选中 claude 或指定 --claude-md 同步注入 CLAUDE.md）
  const instructionResults: UpsertInstructionsResult[] = [];
  if (shouldWriteAgentsMd) {
    const instructionFiles = new Set<string>(['AGENTS.md']);
    if (options.claudeMd || tools.some((t) => t.id === 'claude')) {
      instructionFiles.add('CLAUDE.md');
    }
    for (const filename of instructionFiles) {
      instructionResults.push(
        upsertAgentsInstructions(path.join(cwd, filename), dryRun),
      );
    }
  }

  const lines: string[] = [
    `# Aura AI Agent 环境初始化${dryRun ? '（dry-run 预览，未修改磁盘）' : '完成'}`,
    '',
    `- 目标工具（${detectedAutomatically ? '自动探测' : '显式指定'}）：${tools.map((t) => `${t.name} (\`${t.id}\`)`).join('、')}`,
    `- 作用域：\`${scope}\` | MCP 模式：\`${options.local ? 'local-node' : 'npx'}\``,
    '',
    `## 1. Agent Skills（${skillResult.targets.length} 个目录 × ${skillResult.installed.length} 份）`,
    ...skillResult.targets.map(
      (t) => `- [${t.toolId}] \`${t.targetDir}\` (${t.format})`,
    ),
  ];

  if (shouldWriteMcp) {
    lines.push(
      '',
      `## 2. MCP 配置文件（${mcpResults.length} 份）`,
      ...mcpResults.map(
        (m) =>
          `- \`${m.filePath}\` (${m.format.toUpperCase()}) — ${dryRun ? '待写入' : m.created ? '已创建' : '已安全合并'}`,
      ),
    );
  }

  if (shouldWriteAgentsMd) {
    lines.push(
      '',
      `## 3. 项目指令文件（${instructionResults.length} 份）`,
      ...instructionResults.map(
        (r) =>
          `- \`${r.filePath}\` — ${dryRun ? `将执行 ${r.action}` : r.action}`,
      ),
    );
  }

  const summaryText = lines.join('\n');
  return {
    detectedAutomatically,
    tools,
    skillResult,
    mcpResults,
    instructionResults,
    dryRun,
    summaryText,
  };
}

/** 终端入口：执行 `aura init`。 */
export async function initAgentCommand(
  options: InitAgentOptions = {},
): Promise<void> {
  try {
    const result = await runInitAgent(options);
    console.log(result.summaryText);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
