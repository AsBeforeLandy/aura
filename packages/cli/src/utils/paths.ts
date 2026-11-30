import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 向上查找包含 pnpm-workspace.yaml 的 Aura monorepo 根目录。
 * 在外部消费项目运行 npx @aura-react-comp/cli 时返回 null，而不是启动崩溃。
 */
export function findWorkspaceRootOrNull(startDir: string): string | null {
  let dir = path.resolve(startDir);
  while (dir !== path.parse(dir).root) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return null;
}

/**
 * 查找工作区根目录（仅在确认处于 monorepo 内时使用）。
 */
export function findWorkspaceRoot(startDir: string): string {
  const root = findWorkspaceRootOrNull(startDir);
  if (!root) {
    throw new Error('未找到 Aura 工作区根目录 (未检测到 pnpm-workspace.yaml)');
  }
  return root;
}

/**
 * 定位 @aura-react-comp/cli 包根目录（兼容 src/utils 与 dist/utils 两种运行路径）。
 */
export function getCliPackageRoot(startDir = __dirname): string {
  let dir = path.resolve(startDir);
  while (dir !== path.parse(dir).root) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
          name?: string;
        };
        if (pkg.name === '@aura-react-comp/cli') return dir;
      } catch {
        // 忽略无效 JSON，继续向上查找
      }
    }
    dir = path.dirname(dir);
  }
  return path.resolve(startDir, '../..');
}

/** 获取 CLI 包内预编译的离线资产目录（packages/cli/dist/assets）。 */
export function getBundledAssetsDir(startDir = __dirname): string {
  return path.join(getCliPackageRoot(startDir), 'dist', 'assets');
}

// 缓存探测结果（外部项目运行时为 null，不抛出异常）
export const workspaceRoot = findWorkspaceRootOrNull(__dirname);

/**
 * 若当前位于 Aura 工作区内，解析相对路径；外部运行时返回 null。
 */
export function getWorkspacePathOrNull(...paths: string[]): string | null {
  if (!workspaceRoot) return null;
  return path.resolve(workspaceRoot, ...paths);
}

/**
 * 兼容旧签名：返回工作区路径，外部环境无工作区时回退到离线资产目录。
 */
export function getWorkspacePath(...paths: string[]): string {
  if (workspaceRoot) {
    return path.resolve(workspaceRoot, ...paths);
  }
  return path.resolve(getBundledAssetsDir(), ...paths);
}
