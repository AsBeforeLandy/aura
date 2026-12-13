import fs from 'fs';
import path from 'path';
import {
  AGENT_TOOLS,
  resolveHomeDir,
  resolveToolMcpPath,
  resolveToolSkillsDir,
  type AgentToolId,
} from '../utils/agents.js';
import {
  MISSING_ASSETS_HINT,
  loadManifest,
  readAssetFile,
} from '../utils/assets.js';
import { parseDesignTokens } from '../mcp/tools/token.js';
import { listAvailableSkills } from './skill.js';

export interface DoctorToolStatus {
  id: AgentToolId;
  name: string;
  detected: boolean;
  projectSkillsReady: boolean;
  globalSkillsReady: boolean;
  projectMcpConfigured: boolean;
  globalMcpConfigured: boolean;
}

export interface DoctorReport {
  nodeVersion: string;
  nodeSupported: boolean;
  assets: {
    ready: boolean;
    componentsCount: number;
    packagesCount: number;
    skillsCount: number;
    tokensCount: number;
    llmsReady: boolean;
  };
  projectAuraPackages: Record<string, string>;
  instructions: {
    agentsMdReady: boolean;
    claudeMdReady: boolean;
  };
  tools: DoctorToolStatus[];
  recommendedCommand: string;
}

export interface DoctorOptions {
  cwd?: string;
  homeDir?: string;
  assetsDir?: string;
  json?: boolean;
}

/** 检查 Node.js 版本是否满足 ^20.19.0 || ^22.13.0 || >=24。 */
function isNodeVersionSupported(version: string): boolean {
  const match = version.replace(/^v/, '').match(/^(\d+)\.(\d+)/);
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  if (major >= 24) return true;
  if (major === 22 && minor >= 13) return true;
  if (major === 20 && minor >= 19) return true;
  return false;
}

/** 检查指定目录是否已安装至少一份 Aura Skill（兼容 SKILL.md 子目录与旧版平铺 .md）。 */
function hasAuraSkillsInDir(dirPath: string): boolean {
  if (!fs.existsSync(dirPath)) return false;
  if (fs.existsSync(path.join(dirPath, 'aura-component-guide', 'SKILL.md'))) {
    return true;
  }
  if (fs.existsSync(path.join(dirPath, 'component-guide.md'))) {
    return true;
  }
  try {
    return fs
      .readdirSync(dirPath)
      .some(
        (entry) =>
          entry.startsWith('aura-') &&
          fs.existsSync(path.join(dirPath, entry, 'SKILL.md')),
      );
  } catch {
    return false;
  }
}

/** 检查指定配置文件是否包含 `aura-ui` MCP 注册项。 */
function hasAuraMcpInFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return raw.includes('aura-ui') || raw.includes('@aura-react-comp/cli');
  } catch {
    return false;
  }
}

/** 读取当前项目 package.json 中安装的 `@aura-react-comp/*` 依赖。 */
function readProjectAuraDeps(cwd: string): Record<string, string> {
  const pkgPath = path.join(cwd, 'package.json');
  if (!fs.existsSync(pkgPath)) return {};
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const merged = {
      ...(pkg.dependencies ?? {}),
      ...(pkg.devDependencies ?? {}),
    };
    const result: Record<string, string> = {};
    for (const [name, ver] of Object.entries(merged)) {
      if (name.startsWith('@aura-react-comp/')) {
        result[name] = ver;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/** 检查项目指令文件是否已注入 Aura 协作约定块。 */
function hasAuraInstructionsBlock(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  try {
    return fs.readFileSync(filePath, 'utf-8').includes('<!-- aura:start -->');
  } catch {
    return false;
  }
}

/** 生成完整的 Aura + AI Agent 环境诊断报告（纯函数，便于单测）。 */
export function runDoctor(options: DoctorOptions = {}): DoctorReport {
  const cwd = options.cwd ?? process.cwd();
  const homeDir = resolveHomeDir(options.homeDir);

  const manifest = loadManifest(options.assetsDir);
  const skills = listAvailableSkills(options.assetsDir);
  const tokens = parseDesignTokens({
    scope: 'all',
    assetsDir: options.assetsDir,
  });
  const llmsReady =
    readAssetFile('llms.txt', 'public/llms.txt', options.assetsDir) !== null &&
    readAssetFile(
      'llms-full.txt',
      'public/llms-full.txt',
      options.assetsDir,
    ) !== null &&
    readAssetFile(
      'llms-semantic.md',
      'public/llms-semantic.md',
      options.assetsDir,
    ) !== null;

  const tools: DoctorToolStatus[] = AGENT_TOOLS.map((tool) => {
    const detected =
      tool.detectProjectPaths.some((p) => fs.existsSync(path.join(cwd, p))) ||
      tool.detectGlobalPaths.some((p) => fs.existsSync(path.join(homeDir, p)));
    const projectSkillsDir = resolveToolSkillsDir(
      tool,
      'project',
      cwd,
      homeDir,
    );
    const globalSkillsDir = resolveToolSkillsDir(tool, 'global', cwd, homeDir);
    const projectMcpPath = tool.projectMcpPath
      ? resolveToolMcpPath(tool, 'project', cwd, homeDir)
      : null;
    const globalMcpPath = resolveToolMcpPath(tool, 'global', cwd, homeDir);

    return {
      id: tool.id,
      name: tool.name,
      detected,
      projectSkillsReady: hasAuraSkillsInDir(projectSkillsDir),
      globalSkillsReady: hasAuraSkillsInDir(globalSkillsDir),
      projectMcpConfigured: projectMcpPath
        ? hasAuraMcpInFile(projectMcpPath)
        : false,
      globalMcpConfigured: hasAuraMcpInFile(globalMcpPath),
    };
  });

  const detectedIds = tools.filter((t) => t.detected).map((t) => t.id);
  const recommendedTargets =
    detectedIds.length > 0 ? detectedIds.join(',') : 'agents';

  return {
    nodeVersion: process.version,
    nodeSupported: isNodeVersionSupported(process.version),
    assets: {
      ready: Boolean(manifest && skills.length >= 4 && tokens && llmsReady),
      componentsCount: manifest?.count ?? 0,
      packagesCount: manifest ? Object.keys(manifest.packages).length : 0,
      skillsCount: skills.length,
      tokensCount: tokens?.length ?? 0,
      llmsReady,
    },
    projectAuraPackages: readProjectAuraDeps(cwd),
    instructions: {
      agentsMdReady: hasAuraInstructionsBlock(path.join(cwd, 'AGENTS.md')),
      claudeMdReady: hasAuraInstructionsBlock(path.join(cwd, 'CLAUDE.md')),
    },
    tools,
    recommendedCommand: `aura init --tool ${recommendedTargets}`,
  };
}

/** 格式化人类可读的体检报告文本。 */
export function formatDoctorReport(report: DoctorReport): string {
  const pkgEntries = Object.entries(report.projectAuraPackages);
  const toolLines = report.tools.map((t) => {
    const envFlag = t.detected ? '已探测' : '未探测';
    const skillFlag = t.projectSkillsReady || t.globalSkillsReady ? '✅' : '—';
    const mcpFlag =
      t.projectMcpConfigured || t.globalMcpConfigured ? '✅' : '—';
    return `| \`${t.id}\` | ${t.name} | ${envFlag} | ${skillFlag} | ${mcpFlag} |`;
  });

  return [
    '# Aura AI Agent 环境体检报告',
    '',
    '## 1. 运行时与离线资产',
    `- Node.js：\`${report.nodeVersion}\` ${report.nodeSupported ? '✅' : '⚠️ 建议升级至 ^20.19 || ^22.13 || >=24'}`,
    `- 离线资产：${report.assets.ready ? '✅ 完备' : `❌ 缺失（${MISSING_ASSETS_HINT}）`}（${report.assets.packagesCount} 包 / ${report.assets.componentsCount} 组件、${report.assets.skillsCount} 份 Skills、${report.assets.tokensCount} 个 Tokens、LLMs 三件套 ${report.assets.llmsReady ? '✅' : '❌'}）`,
    `- 当前项目 Aura 依赖：${pkgEntries.length > 0 ? pkgEntries.map(([k, v]) => `\`${k}@${v}\``).join('、') : '未在当前目录 package.json 检测到 @aura-react-comp/* 依赖'}`,
    `- 项目指令块：AGENTS.md ${report.instructions.agentsMdReady ? '✅' : '—'} | CLAUDE.md ${report.instructions.claudeMdReady ? '✅' : '—'}`,
    '',
    '## 2. 主流 AI Agent 工具适配状态',
    '| ID | 工具 | 环境探测 | Skills | MCP |',
    '| :--- | :--- | :---: | :---: | :---: |',
    ...toolLines,
    '',
    '## 3. 推荐一键补齐命令',
    `\`\`\`bash\n${report.recommendedCommand}\n\`\`\``,
  ].join('\n');
}

/** 终端入口：执行 `aura doctor`。运行时版本不兼容或离线资产缺失时设置非零退出码。 */
export async function doctorCommand(
  options: DoctorOptions = {},
): Promise<void> {
  const report = runDoctor(options);
  if (!report.nodeSupported || !report.assets.ready) {
    process.exitCode = 1;
  }
  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  console.log(formatDoctorReport(report));
}
