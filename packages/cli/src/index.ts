#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { Command } from 'commander';
import { getCliPackageRoot } from './utils/paths.js';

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
  .description('Aura UI CLI — AI-friendly component library tools')
  .version(readCliVersion());

program
  .command('mcp')
  .description('Start MCP Server for AI IDE integration')
  .action(async () => {
    const { startMcpServer } = await import('./mcp/server.js');
    await startMcpServer();
  });

program
  .command('skill')
  .description('Install Aura skills to current IDE')
  .option(
    '-d, --dir <dir>',
    'Target skills directory (default: ~/.claude/skills)',
  )
  .action(async (options: { dir?: string }) => {
    const { installSkill } = await import('./commands/skill.js');
    await installSkill({ targetDir: options.dir });
  });

program
  .command('doc')
  .description('Show component documentation across all Aura packages')
  .argument(
    '<component>',
    'Component name (e.g. Button, Bubble, BarChart, DandelionField)',
  )
  .action(async (component: string) => {
    const { showDoc } = await import('./commands/doc.js');
    await showDoc(component);
  });

program.parse();
