import fs from 'fs';
import path from 'path';
import {
  AGENT_TOOLS,
  parseAgentToolsList,
  resolveHomeDir,
  resolveToolSkillsDir,
  type AgentScope,
  type AgentToolSpec,
  type SkillFormat,
} from '../utils/agents.js';
import { resolveSkillsDir } from '../utils/assets.js';

export interface SkillFileInfo {
  file: string;
  name: string;
  description: string;
  content: string;
}

export interface InstallSkillOptions {
  /** 目标 AI Agent 工具（支持单个、逗号多选如 claude,codex,antigravity,workbuddy,zcode,qoder,trae 或 all） */
  tools?: string;
  /** 向后兼容旧版 --ide 参数名 */
  ide?: string;
  /** 安装作用域：project（项目级，默认）| global（用户全局） */
  scope?: AgentScope;
  /** 自定义目标目录（优先级最高，覆盖 tools 与 scope） */
  targetDir?: string;
  /** 落盘格式：skill-dir（默认 <name>/SKILL.md 标准）| flat（平铺 .md）| mdc（Cursor .mdc 规则） */
  format?: SkillFormat;
  /** 仅预览待写入路径，不写入磁盘 */
  dryRun?: boolean;
  /** 解析相对目录时的工作目录（默认 process.cwd()） */
  cwd?: string;
  /** 可选自定义 HOME 目录（用于测试隔离） */
  homeDir?: string;
  /** 可选自定义离线资产目录（用于测试或自定义源） */
  assetsDir?: string;
  /** 静默模式（供 init 聚合输出使用） */
  quiet?: boolean;
}

export interface InstalledSkillTarget {
  toolId: string;
  targetDir: string;
  format: SkillFormat;
  files: string[];
}

export interface InstallSkillResult {
  installed: string[];
  targetDir: string;
  targets: InstalledSkillTarget[];
  dryRun: boolean;
}

/** 读取内置离线 Skill 清单、frontmatter 元信息与正文。 */
export function listAvailableSkills(assetsDir?: string): SkillFileInfo[] {
  const skillsDir = resolveSkillsDir(assetsDir);
  if (!skillsDir) return [];
  const files = fs
    .readdirSync(skillsDir)
    .filter((f: string) => f.endsWith('.md'))
    .sort();

  return files.map((file) => {
    const content = fs.readFileSync(path.join(skillsDir, file), 'utf-8');
    const nameMatch = content.match(/^name:\s*(.+)$/m);
    const descMatch = content.match(/^description:\s*(.+)$/m);
    return {
      file,
      name: nameMatch ? nameMatch[1].trim() : file.replace(/\.md$/, ''),
      description: descMatch ? descMatch[1].trim() : '',
      content,
    };
  });
}

/** 将 Skill Markdown 转换为 Cursor `.mdc` 规则格式（注入 alwaysApply: false）。 */
function convertSkillToMdc(skill: SkillFileInfo): string {
  if (/^---\s*\n[\s\S]*?\n---/.test(skill.content)) {
    return skill.content.replace(
      /^---\s*\n([\s\S]*?)\n---/,
      (_match, frontmatter: string) =>
        `---\n${frontmatter.trim()}\nalwaysApply: false\n---`,
    );
  }
  return `---\ndescription: ${skill.description || skill.name}\nalwaysApply: false\n---\n\n${skill.content}`;
}

/** 解析单个工具或自定义目录对应的目标绝对路径（供单测与上层命令复用）。 */
export function resolveSkillTargetDir(
  options: Pick<
    InstallSkillOptions,
    'tools' | 'ide' | 'scope' | 'targetDir' | 'cwd' | 'homeDir'
  > = {},
): string {
  const cwd = options.cwd ?? process.cwd();
  const homeDir = resolveHomeDir(options.homeDir);
  if (options.targetDir) {
    return path.resolve(cwd, options.targetDir);
  }
  const rawTool = options.tools ?? options.ide ?? 'agents';
  const scope: AgentScope = options.scope ?? 'project';
  const [firstTool] = parseAgentToolsList(rawTool);
  return resolveToolSkillsDir(firstTool, scope, cwd, homeDir);
}

/** 格式化内置 Skill 清单与全部 10 大 AI Agent 工具目录矩阵（供 `aura skill --list` 使用）。 */
export function formatSkillsListText(assetsDir?: string): string {
  const skills = listAvailableSkills(assetsDir);
  if (skills.length === 0) {
    return '未找到 Skill 资产。请先运行 `pnpm -C packages/cli build`。';
  }

  const skillLines = skills.map(
    (s) =>
      `- **${s.name}/SKILL.md**（源: \`${s.file}\`）${s.description ? `：${s.description}` : ''}`,
  );

  const toolLines = AGENT_TOOLS.map((t) => {
    const aliasText =
      t.aliases.length > 0 ? `（别名: ${t.aliases.join(', ')}）` : '';
    return `- \`${t.id}\`${aliasText} — ${t.name} | 项目: \`${t.projectSkillsDir}\` | 全局: \`~/${t.globalSkillsDir}\``;
  });

  return [
    `# Aura 内置 Agent Skills（共 ${skills.length} 份，遵循 <skill-name>/SKILL.md 标准）`,
    '',
    ...skillLines,
    '',
    '## 支持的 AI Agent 开发工具（支持逗号多选与 all）',
    ...toolLines,
    '',
    '## 常用安装示例',
    '- `aura skill` → 安装到当前项目通用标准目录 `./.agents/skills/<name>/SKILL.md`',
    '- `aura skill --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae` → 一次安装到全部项目目录',
    '- `aura skill --tool claude,codex,antigravity -g` → 安装到用户全局目录',
    '- `aura skill --tool cursor --format mdc --dir .cursor/rules` → 生成 Cursor `.mdc` 规则文件',
  ].join('\n');
}

/** 校验落盘格式选项。 */
function normalizeSkillFormat(format?: string): SkillFormat {
  const normalized = (format ?? 'skill-dir').trim().toLowerCase();
  if (
    normalized === 'skill-dir' ||
    normalized === 'flat' ||
    normalized === 'mdc'
  ) {
    return normalized;
  }
  throw new Error(
    `不支持的 Skill 格式 "${format}"。可选值：skill-dir（默认 <name>/SKILL.md）、flat、mdc。`,
  );
}

/** 将 Skills 写入单个目标目录。 */
function writeSkillsToDir(
  skills: SkillFileInfo[],
  targetDir: string,
  format: SkillFormat,
  dryRun: boolean,
): string[] {
  const writtenPaths: string[] = [];
  if (!dryRun) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const skill of skills) {
    let dest: string;
    let payload: string;
    if (format === 'skill-dir') {
      dest = path.join(targetDir, skill.name, 'SKILL.md');
      payload = skill.content;
    } else if (format === 'mdc') {
      dest = path.join(targetDir, `${skill.name}.mdc`);
      payload = convertSkillToMdc(skill);
    } else {
      dest = path.join(targetDir, skill.file);
      payload = skill.content;
    }

    if (!dryRun) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, payload, 'utf-8');
    }
    writtenPaths.push(dest);
  }

  return writtenPaths;
}

/**
 * 将 Aura Agent Skills 安装到一个或多个 AI 工具目录。
 * 默认遵循 Agent Skills 开放标准（`<target>/<skill-name>/SKILL.md`），
 * 外部项目零依赖即可一键安装。
 */
export async function installSkill(
  options: InstallSkillOptions = {},
): Promise<InstallSkillResult> {
  const skills = listAvailableSkills(options.assetsDir);
  if (skills.length === 0) {
    throw new Error(
      '未找到 Skill 资产目录。请先运行 `pnpm -C packages/cli build` 或重新安装 @aura-react-comp/cli。',
    );
  }

  const cwd = options.cwd ?? process.cwd();
  const homeDir = resolveHomeDir(options.homeDir);
  const dryRun = options.dryRun ?? false;
  const format = normalizeSkillFormat(options.format);
  const scope: AgentScope = options.scope ?? 'project';

  const targetsToInstall: {
    toolId: string;
    targetDir: string;
    format: SkillFormat;
  }[] = [];

  if (options.targetDir) {
    targetsToInstall.push({
      toolId: 'custom',
      targetDir: path.resolve(cwd, options.targetDir),
      format,
    });
  } else {
    const rawTools = options.tools ?? options.ide ?? 'agents';
    const tools: AgentToolSpec[] = parseAgentToolsList(rawTools);
    const seenDirs = new Set<string>();
    for (const tool of tools) {
      const dir = resolveToolSkillsDir(tool, scope, cwd, homeDir);
      // 多个工具共用同一目录时（如 agents 与 antigravity 项目级同为 .agents/skills）自动去重
      if (seenDirs.has(dir)) continue;
      seenDirs.add(dir);
      targetsToInstall.push({
        toolId: tool.id,
        targetDir: dir,
        format: options.format ? format : tool.defaultSkillFormat,
      });
    }
  }

  const targets: InstalledSkillTarget[] = [];
  for (const entry of targetsToInstall) {
    const written = writeSkillsToDir(
      skills,
      entry.targetDir,
      entry.format,
      dryRun,
    );
    targets.push({
      toolId: entry.toolId,
      targetDir: entry.targetDir,
      format: entry.format,
      files: written,
    });
    if (!options.quiet) {
      const prefix = dryRun ? '[dry-run] 将安装' : '已安装';
      console.log(
        `\n📦 [${entry.toolId}] ${entry.targetDir} (${entry.format})`,
      );
      for (const filePath of written) {
        console.log(`  ${prefix}: ${filePath}`);
      }
    }
  }

  const firstTarget = targets[0];
  if (!options.quiet) {
    const verb = dryRun ? '预览完成（未写入磁盘）' : '安装完成';
    console.log(
      `\n✅ ${verb}：共 ${skills.length} 份 Aura Skills → ${targets.length} 个目标目录`,
    );
  }

  return {
    installed: skills.map((s) =>
      firstTarget.format === 'skill-dir'
        ? `${s.name}/SKILL.md`
        : firstTarget.format === 'mdc'
          ? `${s.name}.mdc`
          : s.file,
    ),
    targetDir: firstTarget.targetDir,
    targets,
    dryRun,
  };
}
