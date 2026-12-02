#!/usr/bin/env node
/**
 * 消费侧样板工程（examples/*）静态完整性校验脚本。
 *
 * 校验内容（纯静态、零网络、毫秒级）：
 *   1. 每个示例工程必须包含 package.json、tsconfig.json、README.md 与 src/App.tsx；
 *   2. package.json 必须提供 scripts.build 与 scripts.typecheck；
 *   3. tsconfig.json 必须显式配置 compilerOptions.skipLibCheck === false，
 *      确保在消费侧严格校对发布包的 .d.ts 类型声明完整性；
 *   4. package.json 与 src/** 代码中引用的所有 @aura-react-comp/* 包名，
 *      均必须存在于仓库 packages/* 的公开包清单内（排除 private 包），杜绝引用未发布包或拼写漂移。
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKAGES_DIR = join(ROOT, 'packages');
const EXAMPLES_DIR = join(ROOT, 'examples');

/** 收集仓库内全部公开 @aura-react-comp/* 包名 */
function collectPublicPackages() {
  const names = new Set();
  if (!existsSync(PACKAGES_DIR)) return names;

  for (const entry of readdirSync(PACKAGES_DIR)) {
    const pkgPath = join(PACKAGES_DIR, entry, 'package.json');
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (!pkg.private && typeof pkg.name === 'string') {
      names.add(pkg.name);
    }
  }
  return names;
}

/** 递归扫描目录下的源码文件 */
function walkSourceFiles(dir, result = []) {
  if (!existsSync(dir)) return result;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walkSourceFiles(full, result);
    } else if (/\.(ts|tsx|js|jsx|mts|mjs)$/.test(name)) {
      result.push(full);
    }
  }
  return result;
}

/** 提取文件中所有 import / export from 的 @aura-react-comp/<pkg> 包名 */
function extractAuraImports(content) {
  const packages = new Set();
  const re =
    /(?:from\s+|import\s*\(\s*|import\s+)['"](@aura-react-comp\/[^/'"]+)(?:\/[^'"]*)?['"]/g;
  let match = re.exec(content);
  while (match) {
    packages.add(match[1]);
    match = re.exec(content);
  }
  return packages;
}

function main() {
  const publicPackages = collectPublicPackages();
  if (publicPackages.size === 0) {
    console.error('[check-examples] 未在 packages/ 中找到任何公开包。');
    process.exit(1);
  }

  if (!existsSync(EXAMPLES_DIR)) {
    console.error('[check-examples] 未找到 examples/ 目录。');
    process.exit(1);
  }

  const exampleDirs = readdirSync(EXAMPLES_DIR)
    .filter((name) => !name.startsWith('.'))
    .map((name) => ({ name, dir: join(EXAMPLES_DIR, name) }))
    .filter(({ dir }) => statSync(dir).isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  if (exampleDirs.length === 0) {
    console.error('[check-examples] examples/ 下没有任何样板工程。');
    process.exit(1);
  }

  const errors = [];
  const summary = [];

  for (const { name, dir } of exampleDirs) {
    const requiredFiles = [
      'package.json',
      'tsconfig.json',
      'README.md',
      'src/App.tsx',
    ];

    for (const rel of requiredFiles) {
      if (!existsSync(join(dir, rel))) {
        errors.push(`[${name}] 缺少必需文件: ${rel}`);
      }
    }

    const pkgPath = join(dir, 'package.json');
    const declaredAuraDeps = new Set();
    if (existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
        const scripts = pkg.scripts ?? {};
        if (!scripts.build) {
          errors.push(`[${name}] package.json 缺少 scripts.build`);
        }
        if (!scripts.typecheck) {
          errors.push(`[${name}] package.json 缺少 scripts.typecheck`);
        }

        const allDeps = {
          ...(pkg.dependencies ?? {}),
          ...(pkg.devDependencies ?? {}),
          ...(pkg.peerDependencies ?? {}),
        };
        for (const dep of Object.keys(allDeps)) {
          if (dep.startsWith('@aura-react-comp/')) {
            declaredAuraDeps.add(dep);
            if (!publicPackages.has(dep)) {
              errors.push(
                `[${name}] package.json 引用了非公开或不存在的 Aura 包: ${dep}`,
              );
            }
          }
        }
      } catch (err) {
        errors.push(
          `[${name}] package.json JSON 解析失败: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const tsconfigPath = join(dir, 'tsconfig.json');
    if (existsSync(tsconfigPath)) {
      try {
        const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8'));
        const skipLibCheck = tsconfig.compilerOptions?.skipLibCheck;
        if (skipLibCheck !== false) {
          errors.push(
            `[${name}] tsconfig.json 必须显式配置 compilerOptions.skipLibCheck: false（当前为 ${String(skipLibCheck)}）`,
          );
        }
      } catch (err) {
        errors.push(
          `[${name}] tsconfig.json JSON 解析失败: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const srcFiles = walkSourceFiles(join(dir, 'src'));
    const importedAuraDeps = new Set();
    for (const file of srcFiles) {
      const imports = extractAuraImports(readFileSync(file, 'utf8'));
      for (const pkgName of imports) {
        importedAuraDeps.add(pkgName);
        if (!publicPackages.has(pkgName)) {
          errors.push(
            `[${name}] ${relative(ROOT, file)} 引用了非公开或不存在的 Aura 包: ${pkgName}`,
          );
        }
        if (!declaredAuraDeps.has(pkgName)) {
          errors.push(
            `[${name}] ${relative(ROOT, file)} 导入了 ${pkgName}，但未在 package.json 依赖中声明`,
          );
        }
      }
    }

    summary.push(
      `  ok  examples/${name}（声明 ${declaredAuraDeps.size} 个公开 Aura 包，源码导入 ${importedAuraDeps.size} 个）`,
    );
  }

  if (errors.length > 0) {
    console.error('[check-examples] 消费侧样板校验失败：');
    for (const msg of errors) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }

  console.log(
    `[check-examples] 全部 ${exampleDirs.length} 个消费侧样板工程校验通过（公开包池 ${publicPackages.size} 个）：`,
  );
  for (const line of summary) {
    console.log(line);
  }
}

main();
