#!/usr/bin/env node
/**
 * 构建全 10 包的离线 AI 元数据资产到 `packages/cli/dist/assets/`。
 *
 * 存在的意义：
 *   过去 @aura-react-comp/cli 在运行时强依赖仓库根目录的 `pnpm-workspace.yaml`
 *   和 `packages/design/src` 源码，导致外部项目执行 `npx @aura-react-comp/cli mcp`
 *   或 `skill` 时直接崩溃，且只能看到 design 单包。
 *
 * 本脚本在构建期采集全部 10 个发布包的组件文档、示例代码、公开接口定义、
 * `.aura-*` 语义类名、Design Tokens、LLMs 文档、Skills 与版本变更摘要，
 * 打包进 `packages/cli/dist/assets/`，使 CLI 与 MCP Server 在任何干净外部环境
 * 中均可零配置离线运行。
 *
 * 用法：node scripts/gen-ai-assets.mjs
 */

import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = process.argv[2]
  ? resolve(process.argv[2])
  : join(ROOT, 'packages/cli/dist/assets');

function ensureDir(dir) {
  mkdirSync(dir, { recursive: true });
}

function readTextIfExists(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, 'utf-8') : '';
}

/** 优先提取 frontmatter 的 description，回退首段中文/英文正文概述 */
function extractSummary(markdown, fallback) {
  if (!markdown) return fallback;
  const fmMatch = markdown.match(/^---\s*\n([\s\S]*?)\n---/);
  if (fmMatch) {
    const descMatch = fmMatch[1].match(/^description:\s*['"]?(.+?)['"]?\s*$/m);
    if (descMatch && descMatch[1].trim()) {
      return descMatch[1].trim().slice(0, 140);
    }
  }
  const body = markdown.replace(/^---[\s\S]*?---\s*/, '').trim();
  const lines = body.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('<') || line.startsWith('```') || line.startsWith('|') || line.startsWith('>') || line.startsWith('- ')) {
      continue;
    }
    return line.replace(/`([^`]+)`/g, '$1').slice(0, 140);
  }
  return fallback;
}

/** 从 TS/TSX 源码中提取公开 export interface / export type 片段 */
function extractInterfaces(code) {
  if (!code) return '';
  const blocks = [];
  const regex =
    /(?:\/\*\*[\s\S]*?\*\/\s*)?export\s+(?:interface|type)\s+\w+[^{=;]*(?:\{[\s\S]*?\n\}|=[\s\S]*?;)/g;
  let match;
  while ((match = regex.exec(code)) !== null) {
    blocks.push(match[0].trim());
  }
  return blocks.join('\n\n');
}

/** 从 Less/CSS 中提取 .aura-* 类名 */
function extractAuraClasses(css) {
  if (!css) return [];
  const found = new Set();
  const regex = /\.aura-([a-zA-Z0-9_-]+)/g;
  let match;
  while ((match = regex.exec(css)) !== null) {
    found.add(`.aura-${match[1]}`);
  }
  return [...found];
}

/** 将 kebab-case 转为 PascalCase */
function toPascalCase(slug) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** 将 PascalCase 转为 kebab-case */
function toKebabCase(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

/** 生成去重后的检索别名（支持 kebab / camel / pascal / 无连字符全小写） */
function buildAliases(name, slug, extra = []) {
  const set = new Set();
  for (const candidate of [name, slug, toKebabCase(name), ...extra]) {
    if (!candidate) continue;
    const lower = candidate.toLowerCase().trim();
    set.add(lower);
    set.add(lower.replace(/[-_\s]/g, ''));
  }
  return [...set];
}

/** 读取组件目录下的基础 demo（优先 basic.tsx，回退首个 .tsx） */
function readFirstDemo(demoDir) {
  if (!existsSync(demoDir)) return '';
  const basic = join(demoDir, 'basic.tsx');
  if (existsSync(basic)) return readFileSync(basic, 'utf-8').trim();
  const files = readdirSync(demoDir)
    .filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'))
    .sort();
  if (files.length === 0) return '';
  return readFileSync(join(demoDir, files[0]), 'utf-8').trim();
}

/** 扫描标准的「每组件一目录」包（design / business / x / editor） */
function collectDirectoryPackage(pkgShortName, baseRelDir, skipDirs = new Set()) {
  const pkgName = `@aura-react-comp/${pkgShortName}`;
  const baseDir = join(ROOT, baseRelDir);
  if (!existsSync(baseDir)) return [];
  const entries = [];

  for (const dirent of readdirSync(baseDir, { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    const dirName = dirent.name;
    if (skipDirs.has(dirName)) continue;

    const compDir = join(baseDir, dirName);
    const mdPath = join(compDir, 'index.md');
    const tsxPath = existsSync(join(compDir, 'index.tsx'))
      ? join(compDir, 'index.tsx')
      : join(compDir, 'index.ts');
    const lessPath = join(compDir, 'index.less');

    if (!existsSync(mdPath) && !existsSync(tsxPath)) continue;

    const doc = readTextIfExists(mdPath).trim();
    const code = readTextIfExists(tsxPath);
    const css = readTextIfExists(lessPath);
    const demo = readFirstDemo(join(compDir, 'demo'));

    // 从 md 一级标题提取真实组件名（如 `# BusinessProvider` / `# useXChat`）
    const h1 = doc.match(/^#\s+([^\s(（]+)/m)?.[1];
    const name = h1 && /^[A-Za-z][A-Za-z0-9._-]*$/.test(h1) ? h1 : toPascalCase(dirName);

    entries.push({
      name,
      slug: dirName,
      aliases: buildAliases(name, dirName),
      package: pkgName,
      category: pkgShortName,
      summary: extractSummary(doc, `${pkgName} 中的 ${name} 组件`),
      doc,
      demo,
      interfaces: extractInterfaces(code),
      classes: extractAuraClasses(css),
    });
  }

  return entries;
}

/** 扫描 @aura-react-comp/motion（primitive/* 与 composed/* 两层目录） */
function collectMotionPackage() {
  const entries = [];
  for (const sub of ['primitive', 'composed']) {
    const subDir = join(ROOT, 'packages/motion/src', sub);
    if (!existsSync(subDir)) continue;
    for (const dirent of readdirSync(subDir, { withFileTypes: true })) {
      if (!dirent.isDirectory()) continue;
      const slug = dirent.name;
      const compDir = join(subDir, slug);
      const mdPath = join(compDir, 'index.md');
      if (!existsSync(mdPath)) continue;

      const doc = readFileSync(mdPath, 'utf-8').trim();
      const tsxFile = existsSync(join(subDir, `${slug}.tsx`))
        ? join(subDir, `${slug}.tsx`)
        : join(compDir, 'index.tsx');
      const code = readTextIfExists(tsxFile);
      const h1 = doc.match(/^#\s+([^\s(（]+)/m)?.[1];
      const name = h1 && /^[A-Za-z][A-Za-z0-9._-]*$/.test(h1) ? h1 : toPascalCase(slug);
      const extraAliases = slug === 'transition' ? ['slide', 'fade', 'zoom', 'collapse'] : [];

      entries.push({
        name,
        slug,
        aliases: buildAliases(name, slug, extraAliases),
        package: '@aura-react-comp/motion',
        category: 'motion',
        summary: extractSummary(doc, `@aura-react-comp/motion 动效组件 ${name}`),
        doc,
        demo: readFirstDemo(join(compDir, 'demo')),
        interfaces: extractInterfaces(code),
        classes: [],
      });
    }
  }
  return entries;
}

/** 扫描 @aura-react-comp/charts（src/charts/* 与 src/components/chart） */
function collectChartsPackage() {
  const entries = [
    ...collectDirectoryPackage('charts', 'packages/charts/src/charts'),
  ];
  const chartDir = join(ROOT, 'packages/charts/src/components/chart');
  if (existsSync(join(chartDir, 'index.md'))) {
    const doc = readFileSync(join(chartDir, 'index.md'), 'utf-8').trim();
    const code = readTextIfExists(join(chartDir, 'index.tsx'));
    entries.push({
      name: 'Chart',
      slug: 'chart',
      aliases: buildAliases('Chart', 'chart', ['chart-option']),
      package: '@aura-react-comp/charts',
      category: 'charts',
      summary: extractSummary(doc, '配置式图表统一入口 <Chart option={...} />'),
      doc,
      demo: readFirstDemo(join(chartDir, 'demo')),
      interfaces: extractInterfaces(code),
      classes: extractAuraClasses(readTextIfExists(join(ROOT, 'packages/charts/src/components/chart.less'))),
    });
  }
  return entries;
}

/** 扫描 @aura-react-comp/charts-3d（文档在 docs/charts-3d-*.md，源码在 packages/charts-3d/src/） */
function collectCharts3dPackage() {
  const specs = [
    { name: 'Scene3D', doc: 'docs/charts-3d-scene.md', src: 'packages/charts-3d/src/core/Scene3D.tsx', demo: 'docs/demo/chart-3d-inspection.tsx', aliases: ['scene', 'scene3d'] },
    { name: 'Tooltip3D', doc: 'docs/charts-3d-scene.md', src: 'packages/charts-3d/src/core/Tooltip3D.tsx', demo: 'docs/demo/chart-3d-scene-controls.tsx', aliases: ['tooltip3d', 'tooltip-3d'] },
    { name: 'Bar3D', doc: 'docs/charts-3d-bar3d.md', src: 'packages/charts-3d/src/charts/Bar3D.tsx', demo: 'docs/demo/chart-3d.tsx', aliases: ['bar3d'] },
    { name: 'Pie3D', doc: 'docs/charts-3d-pie3d.md', src: 'packages/charts-3d/src/charts/Pie3D.tsx', demo: 'docs/demo/chart-3d-pie3d.tsx', aliases: ['pie3d'] },
    { name: 'Ribbon3D', doc: 'docs/charts-3d-ribbon3d.md', src: 'packages/charts-3d/src/charts/Ribbon3D.tsx', demo: 'docs/demo/chart-3d-ribbon3d.tsx', aliases: ['ribbon3d'] },
    { name: 'Funnel3D', doc: 'docs/charts-3d-funnel3d.md', src: 'packages/charts-3d/src/charts/Funnel3D.tsx', demo: 'docs/demo/chart-3d-funnel3d.tsx', aliases: ['funnel3d'] },
    { name: 'Radar3D', doc: 'docs/charts-3d-radar3d.md', src: 'packages/charts-3d/src/charts/Radar3D.tsx', demo: 'docs/demo/chart-3d-radar3d.tsx', aliases: ['radar3d'] },
    { name: 'Scatter3D', doc: 'docs/charts-3d-scatter3d.md', src: 'packages/charts-3d/src/charts/Scatter3D.tsx', demo: 'docs/demo/chart-3d-scatter.tsx', aliases: ['scatter3d'] },
    { name: 'Surface3D', doc: 'docs/charts-3d-surface3d.md', src: 'packages/charts-3d/src/charts/Surface3D.tsx', demo: 'docs/demo/surface-ripple.tsx', aliases: ['surface3d'] },
    { name: 'Voxel3D', doc: 'docs/charts-3d-voxel.md', src: 'packages/charts-3d/src/charts/Voxel3D.tsx', demo: 'docs/demo/chart-3d-voxel.tsx', aliases: ['voxel', 'voxel3d'] },
    { name: 'Network3D', doc: 'docs/charts-3d-network.md', src: 'packages/charts-3d/src/charts/Network3D.tsx', demo: 'docs/demo/chart-3d-network.tsx', aliases: ['network', 'network3d'] },
    { name: 'Globe3D', doc: 'docs/charts-3d-globe.md', src: 'packages/charts-3d/src/charts/Globe3D.tsx', demo: 'docs/demo/chart-3d-globe.tsx', aliases: ['globe', 'globe3d'] },
    { name: 'ParticleField', doc: 'docs/charts-3d-particles.md', src: 'packages/charts-3d/src/charts/ParticleField.tsx', demo: 'docs/demo/chart-3d-particles.tsx', aliases: ['particles', 'particle-field'] },
    { name: 'DandelionField', doc: 'docs/charts-3d-dandelion.md', src: 'packages/charts-3d/src/charts/DandelionField.tsx', demo: 'docs/demo/chart-3d-dandelion.tsx', aliases: ['dandelion', 'dandelion-field'] },
    { name: 'AuroraWave3D', doc: 'docs/charts-3d-aurora.md', src: 'packages/charts-3d/src/charts/AuroraWave3D.tsx', demo: 'docs/demo/chart-3d-aurora.tsx', aliases: ['aurora', 'aurora-wave', 'aurorawave3d'] },
  ];

  return specs
    .filter((s) => existsSync(join(ROOT, s.src)))
    .map((s) => {
      const doc = readTextIfExists(join(ROOT, s.doc)).trim();
      const code = readTextIfExists(join(ROOT, s.src));
      const demo = readTextIfExists(join(ROOT, s.demo)).trim();
      const slug = toKebabCase(s.name);
      return {
        name: s.name,
        slug,
        aliases: buildAliases(s.name, slug, s.aliases),
        package: '@aura-react-comp/charts-3d',
        category: 'charts-3d',
        summary: extractSummary(doc, `@aura-react-comp/charts-3d 的 ${s.name} 组件`),
        doc,
        demo,
        interfaces: extractInterfaces(code),
        classes: [],
      };
    });
}

/** 采集 @aura-react-comp/design 内的上下文提供器（ThemeProvider / LocaleProvider） */
function collectDesignProviders() {
  const entries = [];

  const themeSrc = readTextIfExists(
    join(ROOT, 'packages/design/src/theme/ThemeProvider.tsx'),
  );
  const themeDoc = readTextIfExists(join(ROOT, 'docs/guide/theme.md')).trim();
  if (themeSrc) {
    entries.push({
      name: 'ThemeProvider',
      slug: 'theme-provider',
      aliases: buildAliases('ThemeProvider', 'theme-provider', [
        'theme',
        'useTheme',
        'ThemeMode',
        'ThemePalette',
      ]),
      package: '@aura-react-comp/design',
      category: 'design',
      summary:
        '双轴主题提供器（mode: light|dark × palette: violet|ocean|sunset），支持 scoped 局部子树隔离，搭配 useTheme 实现运行时无缝换肤。',
      doc:
        themeDoc ||
        '# ThemeProvider\n\n提供双轴主题上下文（`mode: light | dark` × `palette: violet | ocean | sunset`），自动同步 `data-mode`、`data-palette` 与兼容的 `data-theme` 属性。',
      demo: "import { ThemeProvider, useTheme, Button } from '@aura-react-comp/design';\n\nfunction ThemeToggle() {\n  const { mode, palette, toggleMode, setPalette } = useTheme();\n  return (\n    <Button variant=\"primary\" onClick={toggleMode}>\n      当前：{mode} / {palette}\n    </Button>\n  );\n}\n\nexport default () => (\n  <ThemeProvider defaultTheme=\"light\" defaultPalette=\"violet\">\n    <ThemeToggle />\n  </ThemeProvider>\n);",
      interfaces: extractInterfaces(themeSrc),
      classes: [],
    });
  }

  const localeSrc = readTextIfExists(
    join(ROOT, 'packages/design/src/locale/index.ts'),
  );
  if (localeSrc) {
    entries.push({
      name: 'LocaleProvider',
      slug: 'locale-provider',
      aliases: buildAliases('LocaleProvider', 'locale-provider', [
        'locale',
        'useLocale',
        'zhCN',
        'enUS',
        'i18n',
      ]),
      package: '@aura-react-comp/design',
      category: 'design',
      summary:
        '轻量国际化上下文提供器（内置 zhCN / enUS 语言包与嵌套局部覆写），搭配 useLocale 为全量 60 个基础组件提供多语言文案。',
      doc: '# LocaleProvider\n\n轻量国际化上下文提供器，导出 `LocaleProvider`、`useLocale`、`zhCN`、`enUS`，支持完整语言包切换与嵌套局部文案覆写。',
      demo: "import { LocaleProvider, enUS, Modal } from '@aura-react-comp/design';\n\nexport default () => (\n  <LocaleProvider locale={enUS}>\n    <Modal open title=\"Confirm\">Switch built-in UI copy to English.</Modal>\n  </LocaleProvider>\n);",
      interfaces: extractInterfaces(localeSrc),
      classes: [],
    });
  }

  return entries;
}

/** 采集基础工具包（icons / request / shared）的包级条目 */
function collectUtilityPackages() {
  const entries = [];

  const iconsDoc = readTextIfExists(join(ROOT, 'packages/icons/src/icons/index.md')).trim();
  const iconsTypes = readTextIfExists(join(ROOT, 'packages/icons/src/types.tsx'));
  entries.push({
    name: 'Icons',
    slug: 'icons',
    aliases: buildAliases('Icons', 'icons', ['aura-icons', 'icon']),
    package: '@aura-react-comp/icons',
    category: 'icons',
    summary: extractSummary(iconsDoc, 'Aura 紫罗兰图标系统（状态、导航、操作、结果与插画图标）'),
    doc: iconsDoc,
    demo: readTextIfExists(join(ROOT, 'packages/icons/src/icons/demo/icon-list.tsx')).trim(),
    interfaces: extractInterfaces(iconsTypes),
    classes: [],
  });

  const reqSrc = readTextIfExists(join(ROOT, 'packages/request/src/index.ts'));
  entries.push({
    name: 'request',
    slug: 'request',
    aliases: buildAliases('request', 'request', ['http', 'fetch']),
    package: '@aura-react-comp/request',
    category: 'request',
    summary: '基于 Fetch API 的零依赖轻量 HTTP 请求封装，支持超时中止、拦截器与统一 RequestError。',
    doc: '# @aura-react-comp/request\n\n轻量 HTTP 请求封装，提供 `request`、`get`、`post`、`put`、`del`、`patch`、`setRequestDefaults` 与 `RequestError`。',
    demo: "import { get, post, setRequestDefaults } from '@aura-react-comp/request';\n\nsetRequestDefaults({ baseURL: '/api', timeout: 8000 });\nconst users = await get('/users', { page: 1 });\nawait post('/users', { name: 'Aura' });",
    interfaces: extractInterfaces(reqSrc),
    classes: [],
  });

  const sharedUtils = readTextIfExists(join(ROOT, 'packages/shared/src/utils.ts'));
  const sharedAntd = readTextIfExists(join(ROOT, 'packages/shared/src/antd.ts'));
  entries.push({
    name: 'shared',
    slug: 'shared',
    aliases: buildAliases('shared', 'shared', ['utils', 'tokens']),
    package: '@aura-react-comp/shared',
    category: 'shared',
    summary: '跨包共享工具函数（prefixCls、classNames、debounce、throttle）、设计令牌与 antd 色彩桥接。',
    doc: '# @aura-react-comp/shared\n\n跨包基础工具库，导出 `prefixCls`、`classNames`、`debounce`、`throttle`、`isEmpty`、`auraTokens`、`generateCSSVariables`、`antdTokenOverrides`、`readRuntimeAuraColors`。',
    demo: "import { classNames, prefixCls, auraTokens } from '@aura-react-comp/shared';\n\nconst cls = classNames(prefixCls('card'), 'is-active');",
    interfaces: [extractInterfaces(sharedUtils), extractInterfaces(sharedAntd)].filter(Boolean).join('\n\n'),
    classes: [],
  });

  return entries;
}

/** 汇总全部 10 个发布包的版本清单与 docs/changelog.md 作为离线变更日志 */
function buildOfflineChangelog() {
  const pkgDirs = readdirSync(join(ROOT, 'packages'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(ROOT, 'packages', d.name, 'package.json'))
    .filter((p) => existsSync(p))
    .map((p) => JSON.parse(readFileSync(p, 'utf-8')))
    .filter((pkg) => !pkg.private)
    .sort((a, b) => a.name.localeCompare(b.name));

  const versionLines = pkgDirs.map((pkg) => `- \`${pkg.name}\`: **v${pkg.version}**`);
  const docsChangelog = readTextIfExists(join(ROOT, 'docs/changelog.md'))
    .replace(/^---[\s\S]*?---\s*/, '')
    .trim();

  // 取 docs/changelog.md 前 120 行避免输出过长
  const excerpt = docsChangelog.split('\n').slice(0, 120).join('\n');

  return [
    '# Aura 最近版本与变更记录',
    '',
    '## 各发布包当前版本',
    ...versionLines,
    '',
    excerpt,
  ].join('\n');
}

function main() {
  ensureDir(ASSETS_DIR);

  // 1. 采集全部 10 个发布包的组件/模块元数据
  const components = [
    ...collectDirectoryPackage(
      'design',
      'packages/design/src',
      new Set(['theme', 'locale', 'demo', 'styles', '_utils']),
    ),
    ...collectDesignProviders(),
    ...collectDirectoryPackage('business', 'packages/business/src', new Set(['hooks'])),
    ...collectDirectoryPackage('x', 'packages/x/src', new Set(['utils', 'styles'])),
    ...collectMotionPackage(),
    ...collectChartsPackage(),
    ...collectCharts3dPackage(),
    ...collectDirectoryPackage('editor', 'packages/editor/src'),
    ...collectUtilityPackages(),
  ];

  const pkgVersions = {};
  for (const dirent of readdirSync(join(ROOT, 'packages'), { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    const pkgPath = join(ROOT, 'packages', dirent.name, 'package.json');
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    if (!pkg.private) pkgVersions[pkg.name] = pkg.version;
  }

  writeFileSync(
    join(ASSETS_DIR, 'components.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        packages: pkgVersions,
        count: components.length,
        components,
      },
      null,
      2,
    ),
    'utf-8',
  );

  // 2. 拷贝 LLMs 文档
  for (const filename of ['llms.txt', 'llms-full.txt', 'llms-semantic.md']) {
    const src = join(ROOT, 'public', filename);
    if (existsSync(src)) {
      copyFileSync(src, join(ASSETS_DIR, filename));
    }
  }

  // 3. 拷贝 Design Tokens（design 中性基座 + 色板 + --aura-x-*）与 Motion Tokens（--aura-motion-*）
  const tokensSrc = join(ROOT, 'packages/design/src/theme/tokens.css');
  if (existsSync(tokensSrc)) {
    copyFileSync(tokensSrc, join(ASSETS_DIR, 'tokens.css'));
  }
  const motionTokensSrc = join(ROOT, 'packages/motion/src/tokens.css');
  if (existsSync(motionTokensSrc)) {
    copyFileSync(motionTokensSrc, join(ASSETS_DIR, 'motion-tokens.css'));
  }

  // 4. 确保 CLI 入口具备可执行权限（仅在默认 dist/assets 目标路径时处理）
  const cliEntry = join(ROOT, 'packages/cli/dist/index.js');
  if (!process.argv[2] && existsSync(cliEntry)) {
    try {
      chmodSync(cliEntry, 0o755);
    } catch {
      // Windows 等不支持 POSIX 权限位的平台静默忽略
    }
  }

  // 4. 拷贝 Skills Markdown 文件
  const skillsSrcDir = join(ROOT, 'packages/skill/skills');
  const skillsDestDir = join(ASSETS_DIR, 'skills');
  ensureDir(skillsDestDir);
  let skillCount = 0;
  if (existsSync(skillsSrcDir)) {
    for (const file of readdirSync(skillsSrcDir)) {
      const full = join(skillsSrcDir, file);
      if (file.endsWith('.md') && statSync(full).isFile()) {
        copyFileSync(full, join(skillsDestDir, file));
        skillCount += 1;
      }
    }
  }

  // 5. 生成离线 changelog.md
  writeFileSync(join(ASSETS_DIR, 'changelog.md'), buildOfflineChangelog(), 'utf-8');

  console.log(
    `gen-ai-assets — 已生成 ${components.length} 条全包组件元数据、${skillCount} 份 Skill 及离线 Tokens/LLMs 资产到 packages/cli/dist/assets/`,
  );
}

main();
