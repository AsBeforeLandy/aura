import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { MISSING_ASSETS_HINT, readAssetFile } from '../../utils/assets.js';

export type LlmsLevel = 'compact' | 'full' | 'semantic';

const FILE_MAP: Record<LlmsLevel, string> = {
  compact: 'llms.txt',
  full: 'llms-full.txt',
  semantic: 'llms-semantic.md',
};

/** 读取指定级别的 Aura LLMs 文档（优先离线资产，回退 public/）。 */
export function getLlmsDoc(
  level: LlmsLevel = 'compact',
  assetsDir?: string,
): string {
  const filename = FILE_MAP[level];
  const content = readAssetFile(filename, `public/${filename}`, assetsDir);
  if (!content) {
    return `错误：未找到 ${filename} 文件。${MISSING_ASSETS_HINT}`;
  }
  return content;
}

export function registerLlmsTool(server: McpServer): void {
  server.tool(
    'aura_llms',
    '获取 Aura 的 LLMs 文档。level=compact 返回全 10 包概览，full 返回基础组件完整 API，semantic 返回 DOM 与类名结构。',
    {
      level: z
        .enum(['compact', 'full', 'semantic'])
        .default('compact')
        .describe(
          '文档级别：compact（全包概览）、full（完整 API）、semantic（DOM 结构）',
        ),
    },
    async ({ level }) => ({
      content: [{ type: 'text' as const, text: getLlmsDoc(level) }],
    }),
  );
}
