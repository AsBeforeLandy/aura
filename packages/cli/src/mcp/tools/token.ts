import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readAssetFile } from '../../utils/assets.js';

/** 解析 Aura Design Tokens（优先读离线 assets/tokens.css，亮暗双模式通用变量名）。 */
export function getDesignTokens(assetsDir?: string): string {
  const content = readAssetFile(
    'tokens.css',
    'packages/design/src/theme/tokens.css',
    assetsDir,
  );
  if (!content) {
    return '错误：未找到 tokens.css 文件，请先运行 `pnpm -C packages/cli build`。';
  }

  // 合并全部顶层 :root { ... } 块（中性基座 + 默认 Light × Violet 色板，不含 [data-*] 覆盖块）
  const rootBlocks = [...content.matchAll(/(?:^|\n):root\s*\{([\s\S]*?)\}/g)]
    .map((m) => m[1])
    .join('\n');
  if (!rootBlocks) {
    return '错误：tokens.css 中未找到 :root 块。';
  }

  const tokens: { name: string; value: string; comment?: string }[] = [];
  const lines = rootBlocks.split('\n');
  let currentComment = '';

  for (const line of lines) {
    const trimmed = line.trim();
    const commentMatch = trimmed.match(/\/\*\s*(.+?)\s*\*\//);
    if (commentMatch && !trimmed.includes('--')) {
      currentComment = commentMatch[1];
      continue;
    }

    const varMatch = trimmed.match(/(--aura-[a-zA-Z0-9-]+)\s*:\s*(.+?)\s*;/);
    if (varMatch) {
      tokens.push({
        name: varMatch[1],
        value: varMatch[2],
        comment: currentComment || undefined,
      });
      currentComment = '';
    }
  }

  const groups: Record<string, { name: string; value: string }[]> = {};
  let currentGroup = 'General';
  for (const token of tokens) {
    if (token.comment) currentGroup = token.comment;
    if (!groups[currentGroup]) groups[currentGroup] = [];
    groups[currentGroup].push({ name: token.name, value: token.value });
  }

  const output = Object.entries(groups)
    .map(([group, vars]) => {
      const varLines = vars.map((v) => `  ${v.name}: ${v.value}`).join('\n');
      return `### ${group}\n${varLines}`;
    })
    .join('\n\n');

  return `# Aura Design Tokens（亮色默认值，暗色模式由 data-theme="dark" / data-mode="dark" 自动切换）\n\n共 ${tokens.length} 个变量\n\n${output}`;
}

export function registerTokenTool(server: McpServer): void {
  server.tool(
    'aura_token',
    '获取 Aura Design Token 列表（CSS Variables，完全离线可用）。',
    {},
    async () => ({
      content: [{ type: 'text' as const, text: getDesignTokens() }],
    }),
  );
}
