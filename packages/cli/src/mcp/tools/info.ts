import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { findComponent, readAssetFile } from '../../utils/assets.js';

function extractFromLlmsFull(
  componentName: string,
  assetsDir?: string,
): string | null {
  const content = readAssetFile(
    'llms-full.txt',
    'public/llms-full.txt',
    assetsDir,
  );
  if (!content) return null;
  const escaped = componentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(
    `(?:^|\\n)(## ${escaped}\\b[\\s\\S]*?)(?=\\n## [A-Z]|$)`,
    'i',
  );
  const match = content.match(regex);
  return match ? match[1].trim() : null;
}

/** 获取指定组件的公开 API 定义与包信息（支持全部 10 个包，离线可用）。 */
export function getComponentInfo(
  component: string,
  assetsDir?: string,
): string {
  const { match, suggestions } = findComponent(component, assetsDir);
  if (match) {
    const parts: string[] = [
      `# ${match.name}`,
      `- **所属包**: \`${match.package}\``,
      `- **简介**: ${match.summary}`,
    ];
    if (match.interfaces) {
      parts.push(
        '',
        '## Props / 公开类型',
        '',
        '```typescript',
        match.interfaces,
        '```',
      );
    } else if (match.doc) {
      parts.push('', match.doc);
    }
    return parts.join('\n');
  }

  const fromLlms = extractFromLlmsFull(component.trim(), assetsDir);
  if (fromLlms) return fromLlms;

  if (suggestions.length > 0) {
    return `未找到组件 "${component}"。相近组件：${suggestions.map((s) => `${s.name} (${s.package})`).join('、')}`;
  }
  return `错误：未找到组件 "${component}" 的 API 定义。可先调用 aura_list 查看全部组件。`;
}

export function registerInfoTool(server: McpServer): void {
  server.tool(
    'aura_info',
    '获取单个组件的所属包名与公开 TypeScript API 定义（支持全部 10 个包，离线可用）。',
    {
      component: z
        .string()
        .describe(
          '组件名，例如 Button、ProTable、Bubble、LineChart、DandelionField',
        ),
    },
    async ({ component }) => ({
      content: [{ type: 'text' as const, text: getComponentInfo(component) }],
    }),
  );
}
