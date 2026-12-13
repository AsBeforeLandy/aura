import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  MISSING_ASSETS_HINT,
  formatComponentList,
  loadManifest,
  readAssetFile,
} from '../../utils/assets.js';

/** 获取全包或指定包的 Aura 组件列表（优先离线资产，完全脱离源码运行）。 */
export function getComponentList(
  packageFilter?: string,
  assetsDir?: string,
): string {
  const manifest = loadManifest(assetsDir);
  if (manifest) {
    return formatComponentList(manifest, packageFilter);
  }
  const llms = readAssetFile('llms.txt', 'public/llms.txt', assetsDir);
  if (llms) return llms;
  return `未找到 Aura 组件索引，${MISSING_ASSETS_HINT}`;
}

export function registerListTool(server: McpServer): void {
  server.tool(
    'aura_list',
    '列出全部 10 个 Aura 发布包的组件索引（支持按包名过滤，如 design / business / x / motion / charts / charts-3d / editor）。',
    {
      package: z
        .string()
        .optional()
        .describe(
          '可选：按包名过滤，例如 design、x、motion、charts、charts-3d',
        ),
    },
    async ({ package: pkg }) => ({
      content: [{ type: 'text' as const, text: getComponentList(pkg) }],
    }),
  );
}
