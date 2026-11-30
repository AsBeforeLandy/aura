import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { buildComponentDocText } from '../../commands/doc.js';
import { readAssetFile } from '../../utils/assets.js';

/** 获取指定组件的完整文档与示例（支持全部 10 个包，离线可用）。 */
export function getComponentDoc(component: string, assetsDir?: string): string {
  const { found, text } = buildComponentDocText(component, assetsDir);
  if (found) return text;

  const llmsFull = readAssetFile(
    'llms-full.txt',
    'public/llms-full.txt',
    assetsDir,
  );
  if (llmsFull) {
    const escaped = component.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = llmsFull.match(
      new RegExp(`(?:^|\\n)(## ${escaped}\\b[\\s\\S]*?)(?=\\n## [A-Z]|$)`, 'i'),
    );
    if (match) return match[1].trim();
  }
  return text;
}

export function registerDocTool(server: McpServer): void {
  server.tool(
    'aura_doc',
    '获取任意 Aura 组件的完整文档、基础示例与公开接口（覆盖全 10 包，离线可用）。',
    {
      component: z
        .string()
        .describe('组件名，例如 Button、Bubble、Bar3D、DandelionField、Editor'),
    },
    async ({ component }) => ({
      content: [{ type: 'text' as const, text: getComponentDoc(component) }],
    }),
  );
}
