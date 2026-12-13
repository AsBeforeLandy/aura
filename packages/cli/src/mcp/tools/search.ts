import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  MISSING_ASSETS_HINT,
  loadManifest,
  type ComponentAsset,
} from '../../utils/assets.js';

export interface SearchComponentsOptions {
  /** 可选包名过滤（如 design / business / x / charts-3d） */
  packageFilter?: string;
  /** 返回结果上限，默认 8 */
  limit?: number;
  /** 可选自定义离线资产目录 */
  assetsDir?: string;
}

export interface SearchComponentHit {
  component: ComponentAsset;
  score: number;
  matchedIn: string[];
}

/** 统计子串在文本中的出现次数（封顶 6 次，避免超长文档刷分）。 */
function countOccurrences(text: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while (count < 6) {
    const idx = text.indexOf(needle, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + needle.length;
  }
  return count;
}

/**
 * 跨全 10 包按中英文意图关键词加权检索组件（比全量 aura_list 节省约 90% 上下文 Token）。
 */
export function searchComponents(
  query: string,
  options: SearchComponentsOptions = {},
): SearchComponentHit[] {
  const manifest = loadManifest(options.assetsDir);
  if (!manifest) return [];

  const raw = query.trim().toLowerCase();
  if (!raw) return [];

  const tokens = raw.split(/[\s,/]+/).filter(Boolean);
  const compactQuery = raw.replace(/[-_\s]/g, '');
  const pkgFilter = options.packageFilter
    ?.trim()
    .toLowerCase()
    .replace(/^@aura-react-comp\//, '');

  const pool =
    pkgFilter && pkgFilter !== 'all'
      ? manifest.components.filter(
          (c) =>
            c.category.toLowerCase() === pkgFilter ||
            c.package.toLowerCase() === pkgFilter,
        )
      : manifest.components;

  const hits: SearchComponentHit[] = [];

  for (const item of pool) {
    let score = 0;
    const matchedIn = new Set<string>();
    const nameLower = item.name.toLowerCase();
    const slugLower = item.slug.toLowerCase();
    const summaryLower = item.summary.toLowerCase();
    const docLower = item.doc.toLowerCase();
    const ifaceLower = item.interfaces.toLowerCase();

    if (
      nameLower === raw ||
      nameLower === compactQuery ||
      slugLower === raw ||
      item.aliases.includes(raw) ||
      item.aliases.includes(compactQuery)
    ) {
      score += 100;
      matchedIn.add('name');
    }

    for (const token of tokens) {
      const compactToken = token.replace(/[-_]/g, '');
      if (nameLower.startsWith(token) || slugLower.startsWith(token)) {
        score += 55;
        matchedIn.add('name');
      } else if (
        nameLower.includes(token) ||
        nameLower.includes(compactToken) ||
        slugLower.includes(token)
      ) {
        score += 40;
        matchedIn.add('name');
      }

      if (item.aliases.some((a) => a.includes(compactToken))) {
        score += 30;
        matchedIn.add('alias');
      }

      if (summaryLower.includes(token)) {
        score += 28;
        matchedIn.add('summary');
      }

      if (
        item.category.toLowerCase() === token ||
        item.package.toLowerCase().includes(token)
      ) {
        score += 18;
        matchedIn.add('package');
      }

      const ifaceHits = countOccurrences(ifaceLower, token);
      if (ifaceHits > 0) {
        score += 12 + Math.min(ifaceHits - 1, 4) * 5;
        matchedIn.add('types');
      }

      const docHits = countOccurrences(docLower, token);
      if (docHits > 0) {
        score += 8 + Math.min(docHits - 1, 5) * 4;
        matchedIn.add('doc');
      }
    }

    if (score > 0) {
      hits.push({
        component: item,
        score,
        matchedIn: [...matchedIn],
      });
    }
  }

  hits.sort(
    (a, b) =>
      b.score - a.score || a.component.name.localeCompare(b.component.name),
  );

  const limit = Math.max(1, Math.min(options.limit ?? 8, 30));
  return hits.slice(0, limit);
}

/** 格式化搜索结果为高信噪比 Markdown 摘要（供 MCP 工具与 CLI 命令共用）。 */
export function formatSearchResults(
  query: string,
  options: SearchComponentsOptions = {},
): string {
  const manifest = loadManifest(options.assetsDir);
  if (!manifest) {
    return `未找到离线组件清单，${MISSING_ASSETS_HINT}`;
  }

  const hits = searchComponents(query, options);
  if (hits.length === 0) {
    const scopeHint = options.packageFilter
      ? `（范围：${options.packageFilter}）`
      : '';
    return `未搜索到与 "${query}" 匹配的 Aura 组件${scopeHint}。可尝试更通用的关键词（如 弹窗、审批、图表、地球、骨架屏、表单）或调用 aura_list 查看全量目录。`;
  }

  const lines = hits.map((hit, idx) => {
    const c = hit.component;
    return `${idx + 1}. **${c.name}**（\`${c.package}\`，命中: ${hit.matchedIn.join('/')}）\n   ${c.summary}`;
  });

  return [
    `# Aura 搜索结果："${query}"（共命中 ${hits.length} 项）`,
    '',
    ...lines,
    '',
    '> 提示：调用 `aura_info` / `aura_doc` / `aura_demo` 查看对应组件的精确 Props 与示例代码。',
  ].join('\n');
}

export function registerSearchTool(server: McpServer): void {
  server.tool(
    'aura_search',
    '按中英文功能意图关键词跨全 10 包快速检索组件（如“审批”、“流式”、“骨架屏”、“地球”、“表单”），大幅节省上下文 Token。',
    {
      query: z
        .string()
        .min(1)
        .describe(
          '搜索关键词，支持中英文与空格多词，例如：审批、流式对话、地球、骨架屏、Modal',
        ),
      package: z
        .string()
        .optional()
        .describe(
          '可选：限定在某个包内检索，例如 design、business、x、motion、charts、charts-3d',
        ),
      limit: z
        .number()
        .int()
        .min(1)
        .max(30)
        .default(8)
        .describe('返回结果条数上限（默认 8，最大 30）'),
    },
    async ({ query, package: pkg, limit }) => ({
      content: [
        {
          type: 'text' as const,
          text: formatSearchResults(query, { packageFilter: pkg, limit }),
        },
      ],
    }),
  );
}
