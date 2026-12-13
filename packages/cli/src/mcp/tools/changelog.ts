import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execSync } from 'child_process';
import { MISSING_ASSETS_HINT, readAssetFile } from '../../utils/assets.js';
import { workspaceRoot } from '../../utils/paths.js';

/**
 * 获取 Aura 最近版本与变更记录。
 * 外部无 git 仓库环境直接返回离线打包的 changelog.md，绝不抛错。
 */
export function getRecentChangelog(assetsDir?: string): string {
  const bundled = readAssetFile('changelog.md', 'docs/changelog.md', assetsDir);

  if (workspaceRoot) {
    try {
      const output = execSync('git log --oneline -20', {
        cwd: workspaceRoot,
        encoding: 'utf-8',
        timeout: 5000,
      }).trim();
      if (output) {
        return bundled
          ? `${bundled}\n\n## 最近 20 条 Git 提交\n\n${output}`
          : `# Aura 最近变更记录\n\n${output}`;
      }
    } catch {
      // 外部目录或浅克隆环境自动降级到离线 changelog
    }
  }

  return bundled ?? `暂无离线变更日志，${MISSING_ASSETS_HINT}`;
}

export function registerChangelogTool(server: McpServer): void {
  server.tool(
    'aura_changelog',
    '获取 Aura 各发布包当前版本与最近变更记录（外部项目离线可用）。',
    {},
    async () => ({
      content: [{ type: 'text' as const, text: getRecentChangelog() }],
    }),
  );
}
