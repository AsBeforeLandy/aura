import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { findComponent } from '../../utils/assets.js';

/** 获取指定组件的基础示例代码（支持全部 10 个包，离线可用）。 */
export function getComponentDemo(
  component: string,
  assetsDir?: string,
): string {
  const { match, suggestions } = findComponent(component, assetsDir);
  if (!match) {
    const hint =
      suggestions.length > 0
        ? `\n相近组件：${suggestions.map((s) => `${s.name} (${s.package})`).join('、')}`
        : '';
    return `错误：未找到组件 "${component}" 的示例文件。${hint}`;
  }
  if (!match.demo) {
    return `组件 "${match.name}" (${match.package}) 暂无独立示例文件，请调用 aura_doc 查看完整文档。`;
  }
  return `// ${match.name} (${match.package})\n${match.demo}`;
}

export function registerDemoTool(server: McpServer): void {
  server.tool(
    'aura_demo',
    '获取任意 Aura 组件的基础示例代码（覆盖全 10 包，离线可用）。',
    {
      component: z
        .string()
        .describe(
          '组件名，例如 Button、Sender、LineChart、Globe3D、DandelionField',
        ),
    },
    async ({ component }) => ({
      content: [{ type: 'text' as const, text: getComponentDemo(component) }],
    }),
  );
}
