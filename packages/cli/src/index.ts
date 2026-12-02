#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { Command } from 'commander';
import { getCliPackageRoot } from './utils/paths.js';
import type { AgentScope, SkillFormat } from './utils/agents.js';

function readCliVersion(): string {
  try {
    const pkgPath = path.join(getCliPackageRoot(), 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      version?: string;
    };
    return pkg.version ?? '0.0.1';
  } catch {
    return '0.0.1';
  }
}

const program = new Command();

program
  .name('aura')
  .description(
    'Aura UI CLI — AI Agent-native toolkit (MCP Server, Skills, Docs, Tokens & Doctor)',
  )
  .version(readCliVersion());

program
  .command('init')
  .description(
    'One-command setup for AI Agent development (Skills + MCP config + AGENTS.md)',
  )
  .option(
    '-t, --tool <tools>',
    'Target AI tools (comma-separated or "all"): agents, claude, codex, antigravity, workbuddy, zcode, qoder, trae (alias: trea), cursor, windsurf',
  )
  .option(
    '-g, --global',
    'Write Skills and MCP config to user global directories',
  )
  .option(
    '--local',
    'Point MCP config to this local CLI dist/index.js instead of npx',
  )
  .option('--no-mcp', 'Skip generating/merging MCP config files')
  .option('--no-agents-md', 'Skip updating project AGENTS.md / CLAUDE.md')
  .option('--claude-md', 'Also inject Aura guidelines into CLAUDE.md')
  .option(
    '--format <format>',
    'Skill file format: skill-dir (default <name>/SKILL.md) | flat | mdc',
  )
  .option('--dry-run', 'Preview planned changes without writing to disk')
  .action(
    async (options: {
      tool?: string;
      global?: boolean;
      local?: boolean;
      mcp?: boolean;
      agentsMd?: boolean;
      claudeMd?: boolean;
      format?: string;
      dryRun?: boolean;
    }) => {
      const { initAgentCommand } = await import('./commands/init.js');
      await initAgentCommand({
        tools: options.tool,
        scope: (options.global ? 'global' : 'project') as AgentScope,
        local: options.local,
        mcp: options.mcp,
        agentsMd: options.agentsMd,
        claudeMd: options.claudeMd,
        format: options.format as SkillFormat | undefined,
        dryRun: options.dryRun,
      });
    },
  );

program
  .command('mcp')
  .description(
    'Start MCP Server (Stdio) with 9 tools, 5 resources, and 2 prompts',
  )
  .action(async () => {
    const { startMcpServer } = await import('./mcp/server.js');
    await startMcpServer();
  });

program
  .command('mcp-config')
  .description(
    'Generate or safely merge MCP config (JSON / Codex TOML) for mainstream AI tools',
  )
  .argument(
    '[tools]',
    'Target tool(s), comma-separated or "all" (claude, codex, antigravity, workbuddy, zcode, qoder, trae/trea, cursor, windsurf, agents)',
    'all',
  )
  .option(
    '-g, --global',
    'Target global user MCP config path instead of project',
  )
  .option(
    '--local',
    'Use local node + absolute dist/index.js path instead of npx',
  )
  .option('-w, --write', 'Safely merge aura-ui into target MCP config file(s)')
  .option('--dry-run', 'Preview merged files when combined with --write')
  .action(
    async (
      tools: string,
      options: {
        global?: boolean;
        local?: boolean;
        write?: boolean;
        dryRun?: boolean;
      },
    ) => {
      const { runMcpConfig } = await import('./commands/mcp-config.js');
      await runMcpConfig(tools, {
        scope: (options.global ? 'global' : 'project') as AgentScope,
        local: options.local,
        write: options.write,
        dryRun: options.dryRun,
      });
    },
  );

program
  .command('skill')
  .description(
    'Install Aura Agent Skills (<skill-name>/SKILL.md) to mainstream AI Agent tools',
  )
  .option(
    '-t, --tool <tools>',
    'Target AI tools (comma-separated or "all"): agents, claude, codex, antigravity, workbuddy, zcode, qoder, trae (alias: trea), cursor, windsurf',
  )
  .option('--ide <tools>', 'Alias of --tool (backward compatible)')
  .option(
    '-g, --global',
    'Install to user global skills directory instead of project',
  )
  .option(
    '-d, --dir <dir>',
    'Custom target skills directory (overrides --tool and --global)',
  )
  .option(
    '--format <format>',
    'Output format: skill-dir (default <name>/SKILL.md) | flat | mdc',
  )
  .option('--dry-run', 'Preview planned installations without writing files')
  .option(
    '-l, --list',
    'List built-in Aura skills and all 10 supported AI tools',
  )
  .action(
    async (options: {
      tool?: string;
      ide?: string;
      global?: boolean;
      dir?: string;
      format?: string;
      dryRun?: boolean;
      list?: boolean;
    }) => {
      const { formatSkillsListText, installSkill } =
        await import('./commands/skill.js');
      if (options.list) {
        console.log(formatSkillsListText());
        return;
      }
      try {
        await installSkill({
          tools: options.tool,
          ide: options.ide,
          scope: (options.global ? 'global' : 'project') as AgentScope,
          targetDir: options.dir,
          format: options.format as SkillFormat | undefined,
          dryRun: options.dryRun,
        });
      } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    },
  );

program
  .command('search')
  .description(
    'Search Aura components across all 10 packages by intent or keyword',
  )
  .argument(
    '<query>',
    'Keyword in Chinese or English (e.g. 审批, 流式, 地球, Modal)',
  )
  .option(
    '-p, --package <pkg>',
    'Filter within a specific package (e.g. design, x, charts-3d)',
  )
  .option('-n, --limit <n>', 'Max results (default 8)', '8')
  .option('--json', 'Output structured JSON search results')
  .action(
    async (
      query: string,
      options: { package?: string; limit?: string; json?: boolean },
    ) => {
      const { runSearch } = await import('./commands/search.js');
      const parsedLimit = Number.parseInt(options.limit ?? '8', 10);
      await runSearch(query, {
        packageFilter: options.package,
        limit: Number.isFinite(parsedLimit) ? parsedLimit : 8,
        json: options.json,
      });
    },
  );

program
  .command('list')
  .description('List all Aura components across 10 packages')
  .argument(
    '[package]',
    'Optional package filter (e.g. design, business, x, motion, charts, charts-3d, editor)',
  )
  .option('--json', 'Output structured JSON manifest')
  .action(async (pkg: string | undefined, options: { json?: boolean }) => {
    const { listComponents } = await import('./commands/list.js');
    await listComponents({ packageFilter: pkg, json: options.json });
  });

program
  .command('doc')
  .description('Show component documentation, demo, or public TypeScript types')
  .argument(
    '<component>',
    'Component name (e.g. Button, Modal, Bubble, ToolCallCard, DandelionField, or charts-3d/Bar3D)',
  )
  .option('--demo', 'Only print the basic usage demo')
  .option('--types', 'Only print public TypeScript interfaces')
  .option('--json', 'Output structured component metadata JSON')
  .action(
    async (
      component: string,
      options: { demo?: boolean; types?: boolean; json?: boolean },
    ) => {
      const { showDoc } = await import('./commands/doc.js');
      await showDoc(component, {
        demoOnly: options.demo,
        typesOnly: options.types,
        json: options.json,
      });
    },
  );

program
  .command('token')
  .description(
    'Inspect Aura Design Tokens (design, --aura-x-*, --aura-motion-*)',
  )
  .argument(
    '[filter]',
    'Optional keyword filter (e.g. primary, spacing, mask, duration)',
  )
  .option(
    '-s, --scope <scope>',
    'Token scope: all | design | x | motion',
    'all',
  )
  .option('--json', 'Output structured JSON tokens')
  .action(
    async (
      filter: string | undefined,
      options: { scope?: string; json?: boolean },
    ) => {
      const { showTokens } = await import('./commands/token.js');
      await showTokens(filter, { scope: options.scope, json: options.json });
    },
  );

program
  .command('doctor')
  .description('Diagnose Aura + AI Agent environment readiness across 10 tools')
  .option('--json', 'Output structured JSON diagnostics')
  .action(async (options: { json?: boolean }) => {
    const { doctorCommand } = await import('./commands/doctor.js');
    await doctorCommand({ json: options.json });
  });

program.parse();
