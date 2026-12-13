import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  AGENT_TOOLS,
  detectInstalledAgentTools,
  mergeMcpConfigFile,
  parseAgentToolsList,
  parseJsonLenient,
  resolveAgentTool,
  upsertAgentsInstructions,
  upsertTomlMcpSection,
} from '../utils/agents.js';
import { findWorkspaceRoot, getCliPackageRoot } from '../utils/paths.js';
import { AURA_RESOURCE_URIS } from '../mcp/resources.js';
import { formatSearchResults, searchComponents } from '../mcp/tools/search.js';
import { doctorCommand, formatDoctorReport, runDoctor } from './doctor.js';
import { runInitAgent } from './init.js';
import { buildMcpConfigResult } from './mcp-config.js';
import { buildSearchOutput } from './search.js';
import { installSkill } from './skill.js';

describe('@aura-react-comp/cli AI Agent 多工具适配与编排命令', () => {
  let assetsDir: string;
  let tempDir: string;
  let fakeHome: string;

  beforeAll(() => {
    assetsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-agent-assets-'));
    const wsRoot = findWorkspaceRoot(getCliPackageRoot());
    const scriptPath = path.join(wsRoot, 'scripts', 'gen-ai-assets.mjs');
    execFileSync(process.execPath, [scriptPath, assetsDir], {
      cwd: wsRoot,
      stdio: 'pipe',
    });
  });

  afterAll(() => {
    fs.rmSync(assetsDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-agent-proj-'));
    fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-agent-home-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    fs.rmSync(fakeHome, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('AGENT_TOOLS：完整覆盖 10 大主流 AI Agent 工具并支持别名解析（含 trea / agy / codebuddy）', () => {
    expect(AGENT_TOOLS.length).toBe(10);
    expect(resolveAgentTool('claude')?.id).toBe('claude');
    expect(resolveAgentTool('codex')?.id).toBe('codex');
    expect(resolveAgentTool('agy')?.id).toBe('antigravity');
    expect(resolveAgentTool('codebuddy')?.id).toBe('workbuddy');
    expect(resolveAgentTool('zcode')?.id).toBe('zcode');
    expect(resolveAgentTool('qoder')?.id).toBe('qoder');
    expect(resolveAgentTool('trea')?.id).toBe('trae');
    expect(resolveAgentTool('trae')?.id).toBe('trae');
    expect(resolveAgentTool('cursor')?.id).toBe('cursor');
    expect(resolveAgentTool('windsurf')?.id).toBe('windsurf');
    expect(resolveAgentTool('standard')?.id).toBe('agents');

    const parsed = parseAgentToolsList(
      'claude,codex,antigravity,workbuddy,zcode,qoder,trea,trae',
    );
    // trae 与 trea 自动去重，共 7 个工具
    expect(parsed.map((t) => t.id)).toEqual([
      'claude',
      'codex',
      'antigravity',
      'workbuddy',
      'zcode',
      'qoder',
      'trae',
    ]);
    expect(parseAgentToolsList('all').length).toBe(10);
    expect(() => parseAgentToolsList('unknown-agent')).toThrow(
      /不支持的 AI Agent 工具/,
    );
  });

  it('aura_search & aura search：支持中英文功能意图加权检索与包过滤', () => {
    const approvalHits = searchComponents('审批', { assetsDir });
    expect(approvalHits.length).toBeGreaterThan(0);
    expect(approvalHits[0].component.name).toBe('ToolCallCard');

    const globeHits = searchComponents('地球', {
      packageFilter: 'charts-3d',
      assetsDir,
    });
    expect(globeHits.some((h) => h.component.name === 'Globe3D')).toBe(true);

    const skeletonHits = searchComponents('骨架屏', { assetsDir });
    expect(skeletonHits.some((h) => h.component.name === 'Skeleton')).toBe(
      true,
    );

    const text = formatSearchResults('审批', { assetsDir });
    expect(text).toContain('ToolCallCard');
    expect(text).toContain('@aura-react-comp/x');

    const jsonOut = buildSearchOutput('流式', { json: true, assetsDir });
    expect(jsonOut.ok).toBe(true);
    const parsed = JSON.parse(jsonOut.text) as { count: number };
    expect(parsed.count).toBeGreaterThan(0);

    const miss = buildSearchOutput('完全不存在的神秘组件xyz', { assetsDir });
    expect(miss.ok).toBe(false);
    expect(miss.text).toContain('未搜索到');
  });

  it('mcp-config：安全幂等合并 JSON（含 JSONC）与 Codex TOML，不破坏已有配置', () => {
    // 1. Qoder settings.json（保留原有字段与其他 MCP）
    const qoderFile = path.join(tempDir, '.qoder', 'settings.json');
    fs.mkdirSync(path.dirname(qoderFile), { recursive: true });
    fs.writeFileSync(
      qoderFile,
      `{\n  // 已有配置\n  "theme": "dark",\n  "mcpServers": {\n    "existing": { "command": "echo", "args": ["ok"] },\n  }\n}\n`,
      'utf-8',
    );
    const qoderTool = resolveAgentTool('qoder')!;
    const mergedJson = mergeMcpConfigFile(qoderFile, qoderTool, {
      command: 'npx',
      args: ['-y', '@aura-react-comp/cli', 'mcp'],
    });
    expect(mergedJson.created).toBe(false);
    const savedQoder = JSON.parse(fs.readFileSync(qoderFile, 'utf-8')) as {
      theme: string;
      mcpServers: Record<string, { command: string; args: string[] }>;
    };
    expect(savedQoder.theme).toBe('dark');
    expect(savedQoder.mcpServers.existing.command).toBe('echo');
    expect(savedQoder.mcpServers['aura-ui'].command).toBe('npx');

    // 2. Codex config.toml（保留其他节并支持幂等原地更新）
    const existingToml = `[features]\nskills = true\n\n[mcp_servers.other]\ncommand = "echo"\nargs = ["1"]\n`;
    const firstToml = upsertTomlMcpSection(
      existingToml,
      `[mcp_servers.aura-ui]\ncommand = "npx"\nargs = ["-y", "@aura-react-comp/cli", "mcp"]`,
    );
    expect(firstToml).toContain('[features]');
    expect(firstToml).toContain('[mcp_servers.other]');
    expect(firstToml).toContain('[mcp_servers.aura-ui]');

    const secondToml = upsertTomlMcpSection(
      firstToml,
      `[mcp_servers.aura-ui]\ncommand = "node"\nargs = ["/abs/dist/index.js", "mcp"]`,
    );
    expect(secondToml.match(/\[mcp_servers\.aura-ui\]/g)?.length).toBe(1);
    expect(secondToml).toContain('command = "node"');
    expect(secondToml).toContain('[mcp_servers.other]');

    // 3. dry-run 不写入磁盘
    const dryRes = buildMcpConfigResult({
      tools: 'trae,antigravity',
      write: true,
      dryRun: true,
      local: true,
      cliEntryPath: '/abs/cli/dist/index.js',
      cwd: tempDir,
      homeDir: fakeHome,
    });
    expect(dryRes.text).toContain('/abs/cli/dist/index.js');
    expect(fs.existsSync(path.join(tempDir, '.trae', 'mcp.json'))).toBe(false);
    expect(
      fs.existsSync(path.join(tempDir, '.agents', 'mcp_config.json')),
    ).toBe(false);
  });

  it('skill：支持标准 <name>/SKILL.md、flat 与 Cursor .mdc 格式，支持多工具目录去重与 dry-run', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    // dry-run 不落盘
    const dry = await installSkill({
      tools: 'antigravity,agents,trea',
      cwd: tempDir,
      homeDir: fakeHome,
      assetsDir,
      dryRun: true,
    });
    // antigravity 与 agents 项目级共用 .agents/skills，去重后只有 2 个目录
    expect(dry.targets.length).toBe(2);
    expect(fs.existsSync(path.join(tempDir, '.agents', 'skills'))).toBe(false);

    // Cursor .mdc 规则格式
    const mdcDir = path.join(tempDir, '.cursor', 'rules');
    const mdc = await installSkill({
      targetDir: mdcDir,
      format: 'mdc',
      cwd: tempDir,
      assetsDir,
    });
    expect(mdc.installed[0]).toMatch(/\.mdc$/);
    const mdcContent = fs.readFileSync(
      path.join(mdcDir, mdc.installed[0]),
      'utf-8',
    );
    expect(mdcContent).toContain('alwaysApply: false');

    // flat 平铺格式
    const flatDir = path.join(tempDir, 'flat-skills');
    const flat = await installSkill({
      targetDir: flatDir,
      format: 'flat',
      cwd: tempDir,
      assetsDir,
    });
    expect(flat.installed).toContain('component-guide.md');
    expect(fs.existsSync(path.join(flatDir, 'component-guide.md'))).toBe(true);
  });

  it('init + doctor + AGENTS.md：自动探测多工具、一键初始化全套配置且重复执行完全幂等', async () => {
    // 模拟宿主与项目已安装主流 AI Agent 工具目录
    fs.mkdirSync(path.join(fakeHome, '.claude'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.codex'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.workbuddy'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.zcode'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.qoder'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.trae'), { recursive: true });
    fs.writeFileSync(
      path.join(tempDir, 'package.json'),
      JSON.stringify({
        name: 'demo-app',
        dependencies: { '@aura-react-comp/design': '^0.3.0' },
      }),
      'utf-8',
    );

    const detected = detectInstalledAgentTools(tempDir, fakeHome).map(
      (d) => d.tool.id,
    );
    expect(detected).toEqual(
      expect.arrayContaining([
        'claude',
        'codex',
        'antigravity',
        'workbuddy',
        'zcode',
        'qoder',
        'trae',
      ]),
    );

    // 初始化前体检：未配置 Skills / MCP / AGENTS.md
    const beforeDoc = runDoctor({
      cwd: tempDir,
      homeDir: fakeHome,
      assetsDir,
    });
    expect(beforeDoc.assets.ready).toBe(true);
    expect(beforeDoc.instructions.agentsMdReady).toBe(false);
    expect(beforeDoc.projectAuraPackages['@aura-react-comp/design']).toBe(
      '^0.3.0',
    );
    expect(
      beforeDoc.tools.find((t) => t.id === 'codex')?.projectSkillsReady,
    ).toBe(false);

    // 一键初始化（自动探测全部 7 工具）
    const initRes = await runInitAgent({
      local: true,
      cliEntryPath: '/opt/aura/packages/cli/dist/index.js',
      cwd: tempDir,
      homeDir: fakeHome,
      assetsDir,
    });
    expect(initRes.detectedAutomatically).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          tempDir,
          '.codex',
          'skills',
          'aura-component-guide',
          'SKILL.md',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          tempDir,
          '.workbuddy',
          'skills',
          'aura-best-practices',
          'SKILL.md',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          tempDir,
          '.zcode',
          'skills',
          'aura-page-generator',
          'SKILL.md',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          tempDir,
          '.qoder',
          'skills',
          'aura-theme-customize',
          'SKILL.md',
        ),
      ),
    ).toBe(true);
    expect(
      fs.existsSync(
        path.join(
          tempDir,
          '.trae',
          'skills',
          'aura-component-guide',
          'SKILL.md',
        ),
      ),
    ).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.codex', 'config.toml'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(tempDir, '.qoder', 'settings.json'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(tempDir, '.trae', 'mcp.json'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'AGENTS.md'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'CLAUDE.md'))).toBe(true);

    // 重复注入 AGENTS.md 验证幂等（不重复追加标记块）
    const agentsMdPath = path.join(tempDir, 'AGENTS.md');
    const secondUpsert = upsertAgentsInstructions(agentsMdPath);
    expect(secondUpsert.action).toBe('updated');
    const agentsMdText = fs.readFileSync(agentsMdPath, 'utf-8');
    expect(agentsMdText.match(/<!-- aura:start -->/g)?.length).toBe(1);

    // 初始化后再次体检：全部 7 工具 Skills + MCP + 指令块全部就绪
    const afterDoc = runDoctor({
      cwd: tempDir,
      homeDir: fakeHome,
      assetsDir,
    });
    expect(afterDoc.instructions.agentsMdReady).toBe(true);
    expect(afterDoc.instructions.claudeMdReady).toBe(true);
    for (const id of [
      'claude',
      'codex',
      'antigravity',
      'workbuddy',
      'zcode',
      'qoder',
      'trae',
    ] as const) {
      const status = afterDoc.tools.find((t) => t.id === id);
      expect(status?.projectSkillsReady, `${id} skills`).toBe(true);
      expect(status?.projectMcpConfigured, `${id} mcp`).toBe(true);
    }
    const reportText = formatDoctorReport(afterDoc);
    expect(reportText).toContain('Aura AI Agent 环境体检报告');
    expect(AURA_RESOURCE_URIS.length).toBe(5);
  });

  it('parseJsonLenient：字符串感知移除 //、/* */ 注释与尾逗号，不误伤 URL 与字符串内容', () => {
    const raw = `{
      // 顶层行注释（包含 "引号" 不影响状态）
      "endpoint": "https://example.com/a/*keep*/?x=1", /* 行尾块注释 */
      "note": "保留, ] 和, } 以及转义引号 \\" // 不截断",
      /* 多行
         块注释 */
      "list": [
        "item-1",
        "item-2", /* 数组尾逗号前块注释 */
      ],
    }`;
    const parsed = parseJsonLenient(raw) as {
      endpoint: string;
      note: string;
      list: string[];
    };
    expect(parsed.endpoint).toBe('https://example.com/a/*keep*/?x=1');
    expect(parsed.note).toBe('保留, ] 和, } 以及转义引号 " // 不截断');
    expect(parsed.list).toEqual(['item-1', 'item-2']);
  });

  it('upsertTomlMcpSection：安全处理多行 args 数组与嵌套括号，不截断后续 TOML 节', () => {
    const existing = [
      '[features]',
      'skills = true',
      '',
      '[mcp_servers.aura-ui]',
      'command = "npx"',
      'args = [',
      '  "-y",',
      '  ["nested-like-header"],',
      '  "@aura-react-comp/cli",',
      '  "mcp",',
      ']',
      '',
      '[mcp_servers.other]',
      'command = "echo"',
      'args = ["keep"]',
      '',
    ].join('\n');

    const updated = upsertTomlMcpSection(
      existing,
      '[mcp_servers.aura-ui]\ncommand = "node"\nargs = ["/abs/index.js", "mcp"]',
    );

    expect(updated.match(/\[mcp_servers\.aura-ui\]/g)?.length).toBe(1);
    expect(updated).toContain('command = "node"');
    expect(updated).not.toContain('nested-like-header');
    expect(updated).toContain('[features]\nskills = true');
    expect(updated).toContain(
      '[mcp_servers.other]\ncommand = "echo"\nargs = ["keep"]',
    );
  });

  it('doctorCommand：离线资产缺失时输出外部用户升级提示并设置 process.exitCode = 1', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const prevExitCode = process.exitCode;
    process.exitCode = undefined;

    try {
      // 传入空临时目录模拟离线资产缺失
      await doctorCommand({
        cwd: tempDir,
        homeDir: fakeHome,
        assetsDir: tempDir,
      });
      expect(process.exitCode).toBe(1);
      const output = String(logSpy.mock.calls[0]?.[0] ?? '');
      expect(output).toContain('@aura-react-comp/cli');
      expect(output).toContain('pnpm -C packages/cli build');

      // 资产完整时不应置为失败
      process.exitCode = undefined;
      logSpy.mockClear();
      await doctorCommand({
        cwd: tempDir,
        homeDir: fakeHome,
        assetsDir,
        json: true,
      });
      expect(process.exitCode).toBeUndefined();
    } finally {
      process.exitCode = prevExitCode;
    }
  });
});
