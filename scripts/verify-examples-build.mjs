#!/usr/bin/env node
/**
 * 消费侧 Starter 样板工程（examples/*）真实打包、安装、严格类型检查与生产构建验证脚本。
 *
 * 核心原则：
 *   1. 零外部依赖（纯 Node ESM 标准库）；
 *   2. 绝不污染仓库内的 examples/* 目录：所有示例均复制到 os.tmpdir() 隔离临时目录中执行；
 *   3. 将每个示例直接依赖及其在仓库内的传递 @aura-react-comp/* 依赖全部通过 `pnpm pack`
 *      打成真实 `.tgz` 压缩包，并在临时工程的 package.json（dependencies + pnpm.overrides）
 *      中指向本地 `.tgz`，完整复现外部消费者从 npm 安装发布包的真实解析环境；
 *   4. 在临时目录中依次执行真实安装、`tsc --noEmit --skipLibCheck false` 严格类型校验与
 *      `vite build` 生产构建，结束后自动清理临时目录。
 *
 * 用法：
 *   node scripts/verify-examples-build.mjs
 *   node scripts/verify-examples-build.mjs --skip-build
 *   node scripts/verify-examples-build.mjs --dry-run
 *   node scripts/verify-examples-build.mjs --example ai-agent-workbench
 *   node scripts/verify-examples-build.mjs --example=charts-3d-dashboard --dry-run
 */

import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PACKAGES_DIR = join(ROOT, 'packages');
const EXAMPLES_DIR = join(ROOT, 'examples');
const PNPM_BIN = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const LOG_PREFIX = '[verify-examples-build]';

const IGNORED_COPY_ENTRIES = new Set([
  'node_modules',
  'dist',
  '.vite',
  'pnpm-lock.yaml',
  'package-lock.json',
  'yarn.lock',
]);

/** 打印脚本使用帮助 */
function printHelp() {
  console.log(`用法: node scripts/verify-examples-build.mjs [选项]

选项:
  --skip-build           跳过前置 \`pnpm build:lib\`（适用于已构建产物场景）
  --dry-run              仅校验配置、依赖闭包与打包改写计划，不执行实际安装与构建
  --example <name>       仅验证指定名称的示例工程（可重复传入）
  --keep-temp            保留临时验证目录，便于失败排查（默认自动清理）
  -h, --help             显示此帮助信息`);
}

/** 解析命令行参数 */
function parseArgs(argv) {
  const options = {
    skipBuild: false,
    dryRun: false,
    keepTemp: false,
    examples: [],
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--skip-build') {
      options.skipBuild = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--keep-temp') {
      options.keepTemp = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--example') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error(
          '参数 --example 缺少示例名称，例如 --example ai-agent-workbench',
        );
      }
      options.examples.push(value);
      i += 1;
    } else if (arg.startsWith('--example=')) {
      const value = arg.slice('--example='.length).trim();
      if (!value) {
        throw new Error('参数 --example= 不能为空');
      }
      options.examples.push(value);
    } else {
      throw new Error(`未知参数: ${arg}（使用 --help 查看用法）`);
    }
  }

  return options;
}

/** 同步执行子命令，失败时抛出带明确上下文的错误 */
function runCommand(command, args, cwd, label) {
  console.log(`${LOG_PREFIX} $ (${label}) ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw new Error(`[${label}] 执行命令失败: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `[${label}] 命令以非零状态退出 (exit=${String(result.status)}): ${command} ${args.join(' ')}`,
    );
  }
}

/** 将本地文件路径转为跨平台标准的 file: 协议 URI */
function toFileSpecifier(absPath) {
  const normalized = resolve(absPath).split(sep).join('/');
  return normalized.startsWith('/')
    ? `file:${normalized}`
    : `file:/${normalized}`;
}

/** 扫描仓库内所有公开 @aura-react-comp/* 包元数据 */
function collectPublicPackages() {
  const map = new Map();
  if (!existsSync(PACKAGES_DIR)) {
    throw new Error(`未找到 packages 目录: ${PACKAGES_DIR}`);
  }

  for (const entry of readdirSync(PACKAGES_DIR).sort()) {
    const dir = join(PACKAGES_DIR, entry);
    const pkgPath = join(dir, 'package.json');
    if (!existsSync(pkgPath) || !statSync(dir).isDirectory()) continue;

    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (pkg.private || typeof pkg.name !== 'string') continue;

    const auraDeps = Object.keys(pkg.dependencies ?? {}).filter((dep) =>
      dep.startsWith('@aura-react-comp/'),
    );

    map.set(pkg.name, {
      name: pkg.name,
      version: pkg.version ?? '0.0.0',
      dir,
      dirName: entry,
      main: typeof pkg.main === 'string' ? pkg.main : undefined,
      types: typeof pkg.types === 'string' ? pkg.types : undefined,
      auraDeps,
    });
  }

  return map;
}

/** 扫描 examples/* 下的样板工程列表 */
function discoverExamples(filterNames) {
  if (!existsSync(EXAMPLES_DIR)) {
    throw new Error(`未找到 examples 目录: ${EXAMPLES_DIR}`);
  }

  const allExamples = readdirSync(EXAMPLES_DIR)
    .filter((name) => !name.startsWith('.'))
    .map((name) => ({ name, dir: join(EXAMPLES_DIR, name) }))
    .filter(({ dir }) => statSync(dir).isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  if (allExamples.length === 0) {
    throw new Error('examples/ 下未发现任何样板工程');
  }

  if (filterNames.length === 0) {
    return allExamples;
  }

  const byName = new Map(allExamples.map((item) => [item.name, item]));
  const selected = [];
  const seen = new Set();

  for (const name of filterNames) {
    const matched = byName.get(name);
    if (!matched) {
      const available = allExamples.map((item) => item.name).join(', ');
      throw new Error(`未找到指定示例 "${name}"。可选示例: ${available}`);
    }
    if (!seen.has(name)) {
      seen.add(name);
      selected.push(matched);
    }
  }

  return selected;
}

/** 解析单个示例的直接依赖及仓库内传递 @aura-react-comp/* 依赖闭包 */
function inspectExample(example, publicPackages) {
  const pkgPath = join(example.dir, 'package.json');
  const tsconfigPath = join(example.dir, 'tsconfig.json');

  if (!existsSync(pkgPath)) {
    throw new Error(`[${example.name}] 缺少 package.json`);
  }
  if (!existsSync(tsconfigPath)) {
    throw new Error(`[${example.name}] 缺少 tsconfig.json`);
  }

  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8'));
  if (tsconfig.compilerOptions?.skipLibCheck !== false) {
    throw new Error(
      `[${example.name}] tsconfig.json 必须显式设置 compilerOptions.skipLibCheck: false`,
    );
  }

  const directDeps = new Set();
  for (const field of ['dependencies', 'devDependencies']) {
    const section = pkg[field] ?? {};
    for (const depName of Object.keys(section)) {
      if (!depName.startsWith('@aura-react-comp/')) continue;
      if (!publicPackages.has(depName)) {
        throw new Error(
          `[${example.name}] package.json 引用了不存在或私有的 Aura 包: ${depName}`,
        );
      }
      directDeps.add(depName);
    }
  }

  // BFS 递归展开传递依赖闭包（例如 design -> icons/shared、charts-3d -> charts -> shared）
  const closure = new Set(directDeps);
  const queue = [...directDeps];
  while (queue.length > 0) {
    const current = queue.shift();
    const meta = publicPackages.get(current);
    if (!meta) continue;
    for (const nextDep of meta.auraDeps) {
      if (!publicPackages.has(nextDep)) {
        throw new Error(
          `[${example.name}] 传递依赖 ${current} -> ${nextDep} 不存在于公开包池中`,
        );
      }
      if (!closure.has(nextDep)) {
        closure.add(nextDep);
        queue.push(nextDep);
      }
    }
  }

  return {
    ...example,
    pkg,
    directDeps: [...directDeps].sort(),
    closureDeps: [...closure].sort(),
  };
}

/** 检查公开包构建产物是否已就绪 */
function checkPackageArtifacts(meta) {
  const missing = [];
  if (meta.main && !existsSync(join(meta.dir, meta.main))) {
    missing.push(meta.main);
  }
  if (meta.types && !existsSync(join(meta.dir, meta.types))) {
    missing.push(meta.types);
  }
  return missing;
}

/** 调用 pnpm pack 将指定公开包打包为 .tgz，返回生成压缩包的绝对路径 */
function packPackageToTarball(meta, tarballDir) {
  const beforeFiles = new Set(
    readdirSync(tarballDir).filter((name) => name.endsWith('.tgz')),
  );

  runCommand(
    PNPM_BIN,
    ['pack', '--pack-destination', tarballDir],
    meta.dir,
    `pack ${meta.name}`,
  );

  const afterFiles = readdirSync(tarballDir).filter((name) =>
    name.endsWith('.tgz'),
  );
  const created = afterFiles.filter((name) => !beforeFiles.has(name));

  if (created.length !== 1) {
    throw new Error(
      `[pack ${meta.name}] 预期产出 1 个 .tgz 文件，实际新增 ${created.length} 个`,
    );
  }

  return join(tarballDir, created[0]);
}

/** 为指定示例在临时目录中准备隔离工作区并改写 package.json */
function prepareIsolatedExample(exampleInfo, workspaceDir, tarballMap) {
  cpSync(exampleInfo.dir, workspaceDir, {
    recursive: true,
    filter: (srcPath) => {
      if (srcPath === exampleInfo.dir) return true;
      const baseName = srcPath.split(sep).pop();
      return !IGNORED_COPY_ENTRIES.has(baseName);
    },
  });

  const targetPkgPath = join(workspaceDir, 'package.json');
  const nextPkg = JSON.parse(readFileSync(targetPkgPath, 'utf8'));

  for (const field of ['dependencies', 'devDependencies']) {
    const section = nextPkg[field];
    if (!section) continue;
    for (const depName of Object.keys(section)) {
      if (tarballMap.has(depName)) {
        section[depName] = toFileSpecifier(tarballMap.get(depName));
      }
    }
  }

  // 通过 pnpm.overrides 同时锁定所有传递依赖（如 shared / icons / charts），
  // 确保不会回退拉取 npm 上旧版本或未发布版本。
  const overrides = { ...(nextPkg.pnpm?.overrides ?? {}) };
  for (const depName of exampleInfo.closureDeps) {
    if (tarballMap.has(depName)) {
      overrides[depName] = toFileSpecifier(tarballMap.get(depName));
    }
  }
  nextPkg.pnpm = {
    ...(nextPkg.pnpm ?? {}),
    overrides,
  };

  writeFileSync(targetPkgPath, `${JSON.stringify(nextPkg, null, 2)}\n`, 'utf8');
}

/** 打印 --dry-run 校验与改写计划 */
function printDryRunPlan(
  exampleInfos,
  neededPackages,
  publicPackages,
  options,
) {
  console.log(
    `${LOG_PREFIX} [dry-run] 离线自检模式：仅输出打包与改写计划，不修改仓库且不执行安装/构建。`,
  );
  console.log(
    `${LOG_PREFIX} [dry-run] 构建策略: ${
      options.skipBuild
        ? '跳过 pnpm build:lib（--skip-build）'
        : '真实运行时将先执行 pnpm build:lib'
    }`,
  );
  console.log(
    `${LOG_PREFIX} [dry-run] 待打包本地 .tgz 包清单（共 ${neededPackages.length} 个，含传递依赖闭包）：`,
  );

  for (const pkgName of neededPackages) {
    const meta = publicPackages.get(pkgName);
    const missing = checkPackageArtifacts(meta);
    const artifactState =
      missing.length === 0
        ? '产物就绪'
        : `待构建（缺失 ${missing.join(', ')}）`;
    console.log(
      `  - ${meta.name}@${meta.version} (packages/${meta.dirName}) -> ${artifactState}`,
    );
  }

  console.log(
    `${LOG_PREFIX} [dry-run] 待验证消费侧样板工程（共 ${exampleInfos.length} 个）：`,
  );
  for (const info of exampleInfos) {
    console.log(`  * examples/${info.name}`);
    console.log(
      `    - tsconfig.json: compilerOptions.skipLibCheck === false (已校验)`,
    );
    console.log(
      `    - 直接依赖重定向 (${info.directDeps.length}): ${info.directDeps.join(', ')}`,
    );
    console.log(
      `    - pnpm.overrides 闭包锁定 (${info.closureDeps.length}): ${info.closureDeps.join(', ')}`,
    );
    console.log(
      `    - 隔离目录模板: ${join(tmpdir(), 'aura-example-verify-XXXXXX', 'workspaces', info.name)}`,
    );
    console.log(
      '    - 执行步骤: pnpm install --no-frozen-lockfile --ignore-scripts -> pnpm exec tsc --noEmit --skipLibCheck false -> pnpm exec vite build',
    );
  }
  console.log(`${LOG_PREFIX} [dry-run] 计划校验通过，未对仓库产生任何改动。`);
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const publicPackages = collectPublicPackages();
  const selectedExamples = discoverExamples(options.examples);
  const exampleInfos = selectedExamples.map((example) =>
    inspectExample(example, publicPackages),
  );

  // 汇总所有目标示例共同需要的去重 Aura 包集合
  const neededPackages = [
    ...new Set(exampleInfos.flatMap((info) => info.closureDeps)),
  ].sort();

  if (options.dryRun) {
    printDryRunPlan(exampleInfos, neededPackages, publicPackages, options);
    return;
  }

  if (!options.skipBuild) {
    runCommand(PNPM_BIN, ['build:lib'], ROOT, 'build:lib');
  }

  // 打包前校验所有需要打包的包产物已存在
  const artifactErrors = [];
  for (const pkgName of neededPackages) {
    const meta = publicPackages.get(pkgName);
    const missing = checkPackageArtifacts(meta);
    if (missing.length > 0) {
      artifactErrors.push(
        `${meta.name} 缺少构建产物: ${missing.join(', ')}（请先运行 pnpm build:lib 或移除 --skip-build）`,
      );
    }
  }
  if (artifactErrors.length > 0) {
    throw new Error(artifactErrors.join('\n'));
  }

  const tempRoot = mkdtempSync(join(tmpdir(), 'aura-example-verify-'));
  const tarballDir = join(tempRoot, 'tarballs');
  const workspacesRoot = join(tempRoot, 'workspaces');
  mkdirSync(tarballDir, { recursive: true });
  mkdirSync(workspacesRoot, { recursive: true });

  console.log(`${LOG_PREFIX} 已创建隔离验证目录: ${tempRoot}`);

  const results = [];
  try {
    // 1. 为每个涉及的公开包打出真实 npm 发布态 .tgz 压缩包
    const tarballMap = new Map();
    for (const pkgName of neededPackages) {
      const meta = publicPackages.get(pkgName);
      const tarballPath = packPackageToTarball(meta, tarballDir);
      tarballMap.set(pkgName, tarballPath);
    }

    // 2. 逐个复制示例到隔离目录并执行真实安装、严格类型检查与生产构建
    for (const info of exampleInfos) {
      const workspaceDir = join(workspacesRoot, info.name);
      const startedAt = Date.now();
      console.log(
        `\n${LOG_PREFIX} === 验证消费侧样板: examples/${info.name} ===`,
      );
      try {
        prepareIsolatedExample(info, workspaceDir, tarballMap);

        runCommand(
          PNPM_BIN,
          ['install', '--no-frozen-lockfile', '--ignore-scripts'],
          workspaceDir,
          `${info.name}:install`,
        );

        runCommand(
          PNPM_BIN,
          ['exec', 'tsc', '--noEmit', '--skipLibCheck', 'false'],
          workspaceDir,
          `${info.name}:typecheck`,
        );

        runCommand(
          PNPM_BIN,
          ['exec', 'vite', 'build'],
          workspaceDir,
          `${info.name}:build`,
        );

        const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
        results.push({ name: info.name, ok: true, elapsedSec });
        console.log(
          `${LOG_PREFIX} ✅ examples/${info.name} 验证通过 (${elapsedSec}s)`,
        );
      } catch (err) {
        const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
        const message = err instanceof Error ? err.message : String(err);
        results.push({ name: info.name, ok: false, elapsedSec, message });
        console.error(
          `${LOG_PREFIX} ❌ examples/${info.name} 验证失败 (${elapsedSec}s): ${message}`,
        );
      }
    }
  } finally {
    if (options.keepTemp) {
      console.log(`${LOG_PREFIX} 已按 --keep-temp 保留临时目录: ${tempRoot}`);
    } else {
      rmSync(tempRoot, { recursive: true, force: true });
      console.log(`${LOG_PREFIX} 已清理临时目录: ${tempRoot}`);
    }
  }

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${LOG_PREFIX} 验证汇总：`);
  for (const item of results) {
    console.log(
      `  ${item.ok ? 'PASS' : 'FAIL'}  examples/${item.name} (${item.elapsedSec}s)`,
    );
  }

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

try {
  main();
} catch (err) {
  console.error(
    `${LOG_PREFIX} 错误: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
}
