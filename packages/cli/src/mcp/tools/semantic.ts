import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { findComponent, readAssetFile } from '../../utils/assets.js';

const CLASS_SEMANTIC_MAP: Record<string, string> = {
  '-disabled': '禁用状态',
  '-loading': '加载状态',
  '-active': '激活状态',
  '-checked': '选中状态',
  '-selected': '选中状态',
  '-visible': '可见状态',
  '-sm': '小尺寸',
  '-md': '中尺寸',
  '-lg': '大尺寸',
  '-primary': '主要样式',
  '-default': '默认样式',
  '-dashed': '虚线样式',
  '-error': '错误状态',
  '-warning': '警告状态',
  '-success': '成功状态',
};

function extractFromLlmsSemantic(
  componentName: string,
  assetsDir?: string,
): string | null {
  const content = readAssetFile(
    'llms-semantic.md',
    'public/llms-semantic.md',
    assetsDir,
  );
  if (!content) return null;
  const escaped = componentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = content.match(
    new RegExp(`(?:^|\\n)(## ${escaped}\\b[\\s\\S]*?)(?=\\n## [A-Z]|$)`, 'i'),
  );
  return match ? match[1].trim() : null;
}

/** 获取指定组件的 DOM / `.aura-*` CSS 类名语义结构（离线可用）。 */
export function getComponentSemantic(
  component: string,
  assetsDir?: string,
): string {
  const fromLlms = extractFromLlmsSemantic(component.trim(), assetsDir);
  if (fromLlms) return fromLlms;

  const { match } = findComponent(component, assetsDir);
  if (!match) {
    return `错误：未找到组件 "${component}" 的语义样式信息。`;
  }
  if (match.classes.length === 0) {
    return `组件 "${match.name}" (${match.package}) 为 Canvas / WebGL / 令牌驱动组件，无静态 .aura-* Less 类名清单。`;
  }

  const lines = match.classes.map((cls) => {
    const suffixDesc = Object.entries(CLASS_SEMANTIC_MAP).find(([suffix]) =>
      cls.endsWith(suffix),
    )?.[1];
    return suffixDesc ? `  ${cls} — ${suffixDesc}` : `  ${cls}`;
  });

  return `# ${match.name} (${match.package}) CSS 类名结构\n\n共 ${match.classes.length} 个类名\n\n${lines.join('\n')}`;
}

export function registerSemanticTool(server: McpServer): void {
  server.tool(
    'aura_semantic',
    '获取组件的 DOM 结构与 .aura-* CSS 类名语义（优先离线 llms-semantic.md，回退离线清单）。',
    {
      component: z
        .string()
        .describe('组件名，例如 Button、Input、Bubble、ProTable'),
    },
    async ({ component }) => ({
      content: [
        { type: 'text' as const, text: getComponentSemantic(component) },
      ],
    }),
  );
}
