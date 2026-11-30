import fs from 'fs';
import path from 'path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { getCliPackageRoot } from '../utils/paths.js';

import { registerListTool } from './tools/list.js';
import { registerInfoTool } from './tools/info.js';
import { registerDocTool } from './tools/doc.js';
import { registerDemoTool } from './tools/demo.js';
import { registerTokenTool } from './tools/token.js';
import { registerSemanticTool } from './tools/semantic.js';
import { registerChangelogTool } from './tools/changelog.js';
import { registerLlmsTool } from './tools/llms.js';
import { registerExpertPrompt } from './prompts/expert.js';
import { registerGeneratorPrompt } from './prompts/generator.js';

function readServerVersion(): string {
  try {
    const pkgPath = path.join(getCliPackageRoot(), 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      version?: string;
    };
    return pkg.version ?? '0.0.1';
  } catch {
    return '0.0.1';
  }
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'aura-ui',
    version: readServerVersion(),
  });

  // 全 10 包文档与元数据工具（优先离线打包资产，外部项目零配置可用）
  registerLlmsTool(server);
  registerListTool(server);
  registerInfoTool(server);
  registerDocTool(server);
  registerDemoTool(server);
  registerSemanticTool(server);
  registerTokenTool(server);
  registerChangelogTool(server);

  // Prompts
  registerExpertPrompt(server);
  registerGeneratorPrompt(server);

  return server;
}

export async function startMcpServer(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
