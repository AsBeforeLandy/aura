import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { MISSING_ASSETS_HINT, loadManifest } from '../utils/assets.js';
import { getLlmsDoc } from './tools/llms.js';
import { getDesignTokens } from './tools/token.js';

/** 已暴露的标准 MCP Resource URI 清单（供测试与文档复用）。 */
export const AURA_RESOURCE_URIS = [
  'aura://llms.txt',
  'aura://llms-full.txt',
  'aura://llms-semantic.md',
  'aura://tokens',
  'aura://manifest',
] as const;

/**
 * 注册 5 个标准 MCP Resources，供支持 `@resource` 引用的 AI Agent（Claude Code、
 * Antigravity、Cursor、Trae、WorkBuddy 等）直接按 URI 读取离线知识资产。
 */
export function registerAuraResources(
  server: McpServer,
  assetsDir?: string,
): void {
  server.resource(
    'aura-llms-compact',
    'aura://llms.txt',
    {
      description: 'Aura 全 10 包精炼组件与生态概览（llms.txt）',
      mimeType: 'text/plain',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/plain',
          text: getLlmsDoc('compact', assetsDir),
        },
      ],
    }),
  );

  server.resource(
    'aura-llms-full',
    'aura://llms-full.txt',
    {
      description: 'Aura 基础组件完整 Props API 与示例文档（llms-full.txt）',
      mimeType: 'text/plain',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/plain',
          text: getLlmsDoc('full', assetsDir),
        },
      ],
    }),
  );

  server.resource(
    'aura-llms-semantic',
    'aura://llms-semantic.md',
    {
      description: 'Aura 组件 DOM 结构与 .aura-* CSS 语义类名文档',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: getLlmsDoc('semantic', assetsDir),
        },
      ],
    }),
  );

  server.resource(
    'aura-tokens',
    'aura://tokens',
    {
      description:
        'Aura 全量 Design Tokens（design 中性基座与默认色板 + --aura-x-* + --aura-motion-*）',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: getDesignTokens({ scope: 'all', assetsDir }),
        },
      ],
    }),
  );

  server.resource(
    'aura-manifest',
    'aura://manifest',
    {
      description: 'Aura 全 10 包组件元数据离线清单（JSON）',
      mimeType: 'application/json',
    },
    async (uri) => {
      const manifest = loadManifest(assetsDir);
      const summary = manifest
        ? {
            generatedAt: manifest.generatedAt,
            count: manifest.count,
            packages: manifest.packages,
            components: manifest.components.map((c) => ({
              name: c.name,
              slug: c.slug,
              package: c.package,
              category: c.category,
              summary: c.summary,
            })),
          }
        : { error: `未找到离线组件清单，${MISSING_ASSETS_HINT}` };
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(summary, null, 2),
          },
        ],
      };
    },
  );
}
