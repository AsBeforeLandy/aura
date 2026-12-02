import {
  buildMcpServerEntry,
  formatMcpConfigSnippet,
  mergeMcpConfigFile,
  parseAgentToolsList,
  resolveHomeDir,
  resolveToolMcpPath,
  type AgentScope,
  type MergeMcpResult,
} from '../utils/agents.js';

export interface McpConfigCommandOptions {
  /** 目标 AI 工具（支持单个、逗号多选或 all，默认 all） */
  tools?: string;
  /** 作用域：project（项目级，默认）| global（用户全局） */
  scope?: AgentScope;
  /** 使用当前本机 CLI 绝对路径而非 npx（适合本地未发布阶段） */
  local?: boolean;
  /** 可选自定义 CLI 入口路径（用于测试） */
  cliEntryPath?: string;
  /** 是否直接合并写入目标配置文件 */
  write?: boolean;
  /** 预览合并结果，不触碰磁盘 */
  dryRun?: boolean;
  /** 工作目录（默认 process.cwd()） */
  cwd?: string;
  /** 可选自定义 HOME 目录（用于测试隔离） */
  homeDir?: string;
}

export interface McpConfigCommandResult {
  text: string;
  writtenFiles: MergeMcpResult[];
}

/**
 * 生成指定 AI Agent 工具的 MCP 配置片段，或安全幂等合并写入其配置文件。
 */
export function buildMcpConfigResult(
  options: McpConfigCommandOptions = {},
): McpConfigCommandResult {
  const cwd = options.cwd ?? process.cwd();
  const homeDir = resolveHomeDir(options.homeDir);
  const scope: AgentScope = options.scope ?? 'project';
  const tools = parseAgentToolsList(options.tools ?? 'all');
  const entry = buildMcpServerEntry({
    local: options.local,
    cliEntryPath: options.cliEntryPath,
  });

  const sections: string[] = [];
  const writtenFiles: MergeMcpResult[] = [];
  const seenPaths = new Set<string>();

  for (const tool of tools) {
    const filePath = resolveToolMcpPath(tool, scope, cwd, homeDir);
    const snippet = formatMcpConfigSnippet(tool, entry);
    const cliCmd = tool.buildCliMcpCommand?.(entry.command, entry.args);

    const lines: string[] = [
      `## ${tool.name} (\`${tool.id}\`)`,
      `- 配置文件（${scope === 'global' || !tool.projectMcpPath ? '全局' : '项目级'}）：\`${filePath}\``,
      `- 配置格式：\`${tool.mcpFormat.toUpperCase()}\``,
    ];
    if (cliCmd) {
      lines.push(`- 快捷命令：\`${cliCmd}\``);
    }
    if (tool.notes) {
      lines.push(`- 说明：${tool.notes}`);
    }

    if (options.write) {
      if (!seenPaths.has(filePath)) {
        seenPaths.add(filePath);
        const merged = mergeMcpConfigFile(
          filePath,
          tool,
          entry,
          options.dryRun ?? false,
        );
        writtenFiles.push(merged);
        const status = options.dryRun
          ? '（dry-run 预览，未写入）'
          : merged.created
            ? '（已创建）'
            : '（已安全合并更新）';
        lines.push(`- 执行状态：✅ \`${filePath}\` ${status}`);
      } else {
        lines.push(
          `- 执行状态：ℹ️ 与前置工具共享 \`${filePath}\`，已合并跳过重复写入`,
        );
      }
    }

    lines.push('', `\`\`\`${tool.mcpFormat}`, snippet, '```');
    sections.push(lines.join('\n'));
  }

  return {
    text: [
      `# Aura MCP 配置（模式：${options.local ? '本地绝对路径' : 'npx 发布版'} | 作用域：${scope}）`,
      '',
      sections.join('\n\n'),
    ].join('\n'),
    writtenFiles,
  };
}

/** 终端入口：打印或写入 AI Agent 工具的 MCP 配置。 */
export async function runMcpConfig(
  tools?: string,
  options: Omit<McpConfigCommandOptions, 'tools'> = {},
): Promise<void> {
  try {
    const { text } = buildMcpConfigResult({ ...options, tools });
    console.log(text);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
