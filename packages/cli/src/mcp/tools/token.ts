import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MISSING_ASSETS_HINT, readAssetFile } from '../../utils/assets.js';

export type TokenScope = 'all' | 'design' | 'x' | 'motion';

export interface DesignTokenEntry {
  name: string;
  value: string;
  group: string;
  scope: 'design' | 'x' | 'motion';
}

export interface GetDesignTokensOptions {
  /** 令牌域过滤：all（默认全量）| design | x | motion */
  scope?: TokenScope;
  /** 可选关键字过滤（匹配变量名、值或分组名称，大小写不敏感） */
  filter?: string;
  /** 可选自定义离线资产目录（用于测试或自定义源） */
  assetsDir?: string;
}

/** 提取 CSS/Less 中全部顶层 `:root` 块（支持 `:root, [data-mode="light"]` 等组合选择器，跳过 `@media` 内缩进覆写块）。 */
function extractTopLevelRootBlocks(content: string): string {
  return [
    ...content.matchAll(/(?:^|\n):root(?:\s*,\s*[^\n{]+)*\s*\{([\s\S]*?)\n\}/g),
  ]
    .map((m) => m[1])
    .join('\n');
}

/** 从一段 `:root` 声明体中按注释分组解析 `--aura-*` 变量。 */
function parseRootVariables(
  rootBody: string,
  defaultGroup: string,
  classifyScope: (varName: string) => 'design' | 'x' | 'motion',
): DesignTokenEntry[] {
  const entries: DesignTokenEntry[] = [];
  const lines = rootBody.split('\n');
  let currentGroup = defaultGroup;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 识别独立行块注释作为分组标题（去除装饰性 ==== 符号）
    const commentMatch = trimmed.match(/^\/\*\s*([\s\S]+?)\s*\*\/$/);
    if (commentMatch && !trimmed.includes('--')) {
      const cleaned = commentMatch[1].replace(/^=+\s*|\s*=+$/g, '').trim();
      if (cleaned) currentGroup = cleaned;
      continue;
    }

    const varMatch = trimmed.match(/^(--aura-[a-zA-Z0-9-]+)\s*:\s*(.+?)\s*;$/);
    if (varMatch) {
      const [, name, value] = varMatch;
      entries.push({
        name,
        value,
        group: currentGroup,
        scope: classifyScope(name),
      });
    }
  }

  return entries;
}

/**
 * 解析全量离线 Design Tokens（覆盖 design 中性基座/默认色板、`--aura-x-*` 与 `--aura-motion-*`）。
 */
export function parseDesignTokens(
  options: GetDesignTokensOptions = {},
): DesignTokenEntry[] | null {
  const { scope = 'all', filter, assetsDir } = options;
  const designCss = readAssetFile(
    'tokens.css',
    'packages/design/src/theme/tokens.css',
    assetsDir,
  );
  const motionCss = readAssetFile(
    'motion-tokens.css',
    'packages/motion/src/tokens.css',
    assetsDir,
  );

  if (!designCss && !motionCss) {
    return null;
  }

  const allTokens: DesignTokenEntry[] = [];

  if (designCss) {
    const rootBlocks = extractTopLevelRootBlocks(designCss);
    if (rootBlocks) {
      allTokens.push(
        ...parseRootVariables(rootBlocks, 'Design Base', (name) =>
          name.startsWith('--aura-x-') ? 'x' : 'design',
        ),
      );
    }
  }

  if (motionCss) {
    const rootBlocks = extractTopLevelRootBlocks(motionCss);
    if (rootBlocks) {
      allTokens.push(
        ...parseRootVariables(
          rootBlocks,
          'Motion（@aura-react-comp/motion）',
          () => 'motion',
        ),
      );
    }
  }

  const normalizedFilter = filter?.trim().toLowerCase();

  return allTokens.filter((token) => {
    if (scope !== 'all' && token.scope !== scope) return false;
    if (!normalizedFilter) return true;
    return (
      token.name.toLowerCase().includes(normalizedFilter) ||
      token.value.toLowerCase().includes(normalizedFilter) ||
      token.group.toLowerCase().includes(normalizedFilter)
    );
  });
}

/**
 * 获取格式化后的 Aura Design Tokens 文本（支持向后兼容单参 `assetsDir` 与选项对象）。
 */
export function getDesignTokens(
  assetsDirOrOptions?: string | GetDesignTokensOptions,
): string {
  const options: GetDesignTokensOptions =
    typeof assetsDirOrOptions === 'string'
      ? { assetsDir: assetsDirOrOptions }
      : (assetsDirOrOptions ?? {});

  const tokens = parseDesignTokens(options);
  if (tokens === null) {
    return `错误：未找到 tokens.css 文件，${MISSING_ASSETS_HINT}`;
  }

  const { scope = 'all', filter } = options;
  if (tokens.length === 0) {
    const hint = filter ? `（关键字 "${filter}"，范围 ${scope}）` : '';
    return `未匹配到符合条件的 Design Token${hint}。可尝试清空 filter 或切换 scope（all / design / x / motion）。`;
  }

  const groups = new Map<string, DesignTokenEntry[]>();
  for (const token of tokens) {
    const list = groups.get(token.group) ?? [];
    list.push(token);
    groups.set(token.group, list);
  }

  const output = [...groups.entries()]
    .map(([group, vars]) => {
      const varLines = vars.map((v) => `  ${v.name}: ${v.value}`).join('\n');
      return `### ${group}\n${varLines}`;
    })
    .join('\n\n');

  const scopeLabel =
    scope === 'all'
      ? '全量（design + x + motion）'
      : scope === 'design'
        ? '基础设计令牌（@aura-react-comp/design）'
        : scope === 'x'
          ? 'AI 组件令牌（@aura-react-comp/x）'
          : '动效令牌（@aura-react-comp/motion）';

  const filterNote = filter ? ` | 过滤: "${filter}"` : '';

  return [
    '# Aura Design Tokens（默认 Light × Violet；双轴切换 data-mode="light|dark" × data-palette="violet|ocean|sunset"，兼容 data-theme="dark"）',
    '',
    `范围: ${scopeLabel}${filterNote} | 共 ${tokens.length} 个变量`,
    '',
    output,
  ].join('\n');
}

export function registerTokenTool(server: McpServer): void {
  server.tool(
    'aura_token',
    '获取 Aura 全量 Design Token（覆盖 design 中性基座/主题色板、--aura-x-* AI 令牌与 --aura-motion-* 动效令牌），支持按域与关键字过滤。',
    {
      scope: z
        .enum(['all', 'design', 'x', 'motion'])
        .default('all')
        .describe(
          '可选令牌范围：all（全量，默认）、design（基础色板与间距圆角）、x（--aura-x-* AI 组件令牌）、motion（--aura-motion-* 动效令牌）',
        ),
      filter: z
        .string()
        .optional()
        .describe(
          '可选关键字过滤，例如 primary、spacing、mask、bubble、duration',
        ),
    },
    async ({ scope, filter }) => ({
      content: [
        { type: 'text' as const, text: getDesignTokens({ scope, filter }) },
      ],
    }),
  );
}
