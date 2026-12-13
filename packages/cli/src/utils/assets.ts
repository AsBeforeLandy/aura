import fs from 'fs';
import path from 'path';
import { getBundledAssetsDir, getWorkspacePathOrNull } from './paths.js';

/** 统一的离线资产缺失修复指引（面向外部用户优先重装/升级，同时保留仓内构建提示）。 */
export const MISSING_ASSETS_HINT =
  '请尝试重新安装或升级 `@aura-react-comp/cli`（如 `npx -y @aura-react-comp/cli@latest`）；若在 Aura 源码仓库内开发，请先执行 `pnpm -C packages/cli build`。';

/** 单个组件/模块的离线元数据条目（由 scripts/gen-ai-assets.mjs 生成）。 */
export interface ComponentAsset {
  name: string;
  slug: string;
  aliases: string[];
  package: string;
  category: string;
  summary: string;
  doc: string;
  demo: string;
  interfaces: string;
  classes: string[];
}

/** 全 10 包组件清单结构。 */
export interface ComponentsManifest {
  generatedAt: string;
  packages: Record<string, string>;
  count: number;
  components: ComponentAsset[];
}

/** 读取 CLI 内嵌离线资产文件，缺失时可回退至 monorepo 相对路径。 */
export function readAssetFile(
  filename: string,
  fallbackWorkspaceRel?: string,
  assetsDir = getBundledAssetsDir(),
): string | null {
  const bundled = path.join(assetsDir, filename);
  if (fs.existsSync(bundled)) {
    return fs.readFileSync(bundled, 'utf-8');
  }
  if (fallbackWorkspaceRel) {
    const wsPath = getWorkspacePathOrNull(fallbackWorkspaceRel);
    if (wsPath && fs.existsSync(wsPath)) {
      return fs.readFileSync(wsPath, 'utf-8');
    }
  }
  return null;
}

/** 加载全包离线组件清单（components.json）。 */
export function loadManifest(
  assetsDir = getBundledAssetsDir(),
): ComponentsManifest | null {
  const raw = readAssetFile('components.json', undefined, assetsDir);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ComponentsManifest;
  } catch {
    return null;
  }
}

/** 规范化组件查询关键字（忽略大小写、空格与连字符）。 */
function normalizeKey(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/^@aura-react-comp\/[a-z0-9-]+\//, '')
    .replace(/[-_\s]/g, '');
}

/**
 * 在全包离线清单中按名称/slug/别名精准匹配组件；
 * 若包含包前缀（如 `charts-3d/Bar3D`），优先按对应包过滤。
 */
export function findComponent(
  query: string,
  assetsDir = getBundledAssetsDir(),
): { match: ComponentAsset | null; suggestions: ComponentAsset[] } {
  const manifest = loadManifest(assetsDir);
  if (!manifest) return { match: null, suggestions: [] };

  const trimmed = query.trim();
  const slashIdx = trimmed.lastIndexOf('/');
  const pkgHint =
    slashIdx > 0
      ? trimmed
          .slice(0, slashIdx)
          .replace(/^@aura-react-comp\//, '')
          .toLowerCase()
      : '';
  const rawName = slashIdx > 0 ? trimmed.slice(slashIdx + 1) : trimmed;
  const target = normalizeKey(rawName);
  const pool = pkgHint
    ? manifest.components.filter(
        (c) =>
          c.category.toLowerCase() === pkgHint ||
          c.package.toLowerCase().endsWith(`/${pkgHint}`),
      )
    : manifest.components;
  const searchPool = pool.length > 0 ? pool : manifest.components;

  // 1. 精确匹配 name / slug / aliases
  const exact = searchPool.find(
    (c) =>
      normalizeKey(c.name) === target ||
      normalizeKey(c.slug) === target ||
      c.aliases.some((a) => normalizeKey(a) === target),
  );
  if (exact) return { match: exact, suggestions: [] };

  // 2. 模糊候选（供未命中时提示）
  const suggestions = manifest.components
    .filter(
      (c) =>
        normalizeKey(c.name).includes(target) ||
        normalizeKey(c.slug).includes(target) ||
        c.summary.toLowerCase().includes(trimmed.toLowerCase()),
    )
    .slice(0, 6);

  return { match: null, suggestions };
}

/** 格式化全包或指定包的组件目录清单。 */
export function formatComponentList(
  manifest: ComponentsManifest,
  packageFilter?: string,
): string {
  const filter = packageFilter
    ?.trim()
    .toLowerCase()
    .replace(/^@aura-react-comp\//, '');
  const filtered =
    filter && filter !== 'all'
      ? manifest.components.filter(
          (c) =>
            c.category.toLowerCase() === filter ||
            c.package.toLowerCase() === filter,
        )
      : manifest.components;

  if (filtered.length === 0) {
    const categories = [...new Set(manifest.components.map((c) => c.category))];
    return `未找到包 "${packageFilter}" 下的组件。可用包名：${categories.join(', ')}`;
  }

  const grouped = new Map<string, ComponentAsset[]>();
  for (const item of filtered) {
    const list = grouped.get(item.package) ?? [];
    list.push(item);
    grouped.set(item.package, list);
  }

  const sections: string[] = [
    `# Aura 组件索引（共 ${filtered.length} 个组件 / ${grouped.size} 个包）`,
  ];
  for (const [pkg, items] of grouped.entries()) {
    const ver = manifest.packages[pkg] ? ` (v${manifest.packages[pkg]})` : '';
    const lines = items.map((item) => `- **${item.name}**: ${item.summary}`);
    sections.push(`## ${pkg}${ver}\n${lines.join('\n')}`);
  }
  return sections.join('\n\n');
}

/** 定位离线 Skill 目录，优先读取 CLI 内嵌资产，回退 monorepo 的 packages/skill/skills。 */
export function resolveSkillsDir(
  assetsDir = getBundledAssetsDir(),
): string | null {
  const bundled = path.join(assetsDir, 'skills');
  if (fs.existsSync(bundled)) return bundled;
  const wsSkills = getWorkspacePathOrNull('packages/skill/skills');
  if (wsSkills && fs.existsSync(wsSkills)) return wsSkills;
  return null;
}
