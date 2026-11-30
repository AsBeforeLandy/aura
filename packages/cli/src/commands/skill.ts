import path from 'path';
import fs from 'fs';
import { resolveSkillsDir } from '../utils/assets.js';

export interface InstallSkillOptions {
  /** 目标安装目录，默认为 `~/.claude/skills` */
  targetDir?: string;
  /** 可选自定义离线资产目录（用于测试或自定义源） */
  assetsDir?: string;
}

export interface InstallSkillResult {
  installed: string[];
  targetDir: string;
}

/**
 * 将 Aura Skill 文件安装到 IDE 对应目录（默认 `~/.claude/skills/`）。
 * 优先使用 CLI 内嵌的离线 skills 资产，外部项目零依赖即可一键安装。
 */
export async function installSkill(
  options: InstallSkillOptions = {},
): Promise<InstallSkillResult> {
  const skillsDir = resolveSkillsDir(options.assetsDir);
  if (!skillsDir) {
    throw new Error(
      '未找到 Skill 资产目录。请先运行 `pnpm -C packages/cli build` 或重新安装 @aura-react-comp/cli。',
    );
  }

  const homeDir = process.env.HOME || process.env.USERPROFILE || '';
  const targetDir =
    options.targetDir || path.join(homeDir, '.claude', 'skills');

  fs.mkdirSync(targetDir, { recursive: true });

  const files = fs
    .readdirSync(skillsDir)
    .filter((f: string) => f.endsWith('.md'))
    .sort();
  if (files.length === 0) {
    console.warn('未找到任何 skill 文件。');
    return { installed: [], targetDir };
  }

  for (const file of files) {
    const src = path.join(skillsDir, file);
    const dest = path.join(targetDir, file);
    fs.copyFileSync(src, dest);
    console.log(`  已安装: ${file} → ${dest}`);
  }

  console.log(`\n✅ ${files.length} 个 skill 已安装到 ${targetDir}`);
  return { installed: files, targetDir };
}
