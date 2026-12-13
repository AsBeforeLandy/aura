import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  findComponent,
  formatComponentList,
  loadManifest,
  readAssetFile,
  resolveSkillsDir,
} from '../utils/assets.js';
import {
  findWorkspaceRoot,
  findWorkspaceRootOrNull,
  getBundledAssetsDir,
  getCliPackageRoot,
} from '../utils/paths.js';
import { buildComponentDocText } from '../commands/doc.js';
import { buildComponentListOutput } from '../commands/list.js';
import {
  formatSkillsListText,
  installSkill,
  listAvailableSkills,
  resolveSkillTargetDir,
} from '../commands/skill.js';
import { buildTokenOutput } from '../commands/token.js';
import { createServer } from './server.js';
import { getComponentList } from './tools/list.js';
import { getComponentInfo } from './tools/info.js';
import { getComponentDoc } from './tools/doc.js';
import { getComponentDemo } from './tools/demo.js';
import { getComponentSemantic } from './tools/semantic.js';
import { getDesignTokens, parseDesignTokens } from './tools/token.js';
import { getLlmsDoc } from './tools/llms.js';
import { getRecentChangelog } from './tools/changelog.js';

describe('@aura-react-comp/cli 离线资产与 MCP 工具', () => {
  let assetsDir: string;
  let tempDir: string;

  beforeAll(() => {
    // 在干净 CI（未执行 build:lib）环境下直接通过生成脚本构造独立临时资产目录，
    // 同时端到端校验 gen-ai-assets.mjs 的全 10 包采集链路
    assetsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-cli-assets-'));
    const wsRoot = findWorkspaceRoot(getCliPackageRoot());
    const scriptPath = path.join(wsRoot, 'scripts', 'gen-ai-assets.mjs');
    execFileSync(process.execPath, [scriptPath, assetsDir], {
      cwd: wsRoot,
      stdio: 'pipe',
    });
  });

  afterAll(() => {
    fs.rmSync(assetsDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-cli-test-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  // ---- 路径探测容错（外部项目零依赖前提） ----
  it('paths：外部临时目录无 pnpm-workspace.yaml 时返回 null 而不崩溃', () => {
    expect(findWorkspaceRootOrNull(tempDir)).toBeNull();
    expect(() => findWorkspaceRoot(tempDir)).toThrow(/pnpm-workspace\.yaml/);
    expect(getCliPackageRoot()).toMatch(/packages[\\/]cli$/);
    expect(getBundledAssetsDir()).toMatch(
      /packages[\\/]cli[\\/]dist[\\/]assets$/,
    );
    expect(fs.existsSync(path.join(assetsDir, 'components.json'))).toBe(true);
  });

  // ---- 全 10 包清单与检索 ----
  it('manifest 覆盖全部 10 个发布包并支持跨包别名检索', () => {
    const manifest = loadManifest(assetsDir);
    expect(manifest).not.toBeNull();
    expect(Object.keys(manifest!.packages).length).toBeGreaterThanOrEqual(10);
    expect(manifest!.count).toBeGreaterThanOrEqual(100);

    // 分别抽检 design（含新增组件与双轴 Provider）/ business / x / motion / charts / charts-3d / editor
    const samples: [string, string][] = [
      ['button', '@aura-react-comp/design'],
      ['Modal', '@aura-react-comp/design'],
      ['Drawer', '@aura-react-comp/design'],
      ['Popover', '@aura-react-comp/design'],
      ['Skeleton', '@aura-react-comp/design'],
      ['Progress', '@aura-react-comp/design'],
      ['ThemeProvider', '@aura-react-comp/design'],
      ['useTheme', '@aura-react-comp/design'],
      ['LocaleProvider', '@aura-react-comp/design'],
      ['i18n', '@aura-react-comp/design'],
      ['ProTable', '@aura-react-comp/business'],
      ['bubble', '@aura-react-comp/x'],
      ['ToolCallCard', '@aura-react-comp/x'],
      ['ArtifactPanel', '@aura-react-comp/x'],
      ['number-ticker', '@aura-react-comp/motion'],
      ['LineChart', '@aura-react-comp/charts'],
      ['DandelionField', '@aura-react-comp/charts-3d'],
      ['dandelion', '@aura-react-comp/charts-3d'],
      ['Editor', '@aura-react-comp/editor'],
    ];
    for (const [query, expectedPkg] of samples) {
      const { match } = findComponent(query, assetsDir);
      expect(match, `未命中 ${query}`).not.toBeNull();
      expect(match?.package).toBe(expectedPkg);
    }

    // 支持带包前缀消歧查询
    const scoped = findComponent('charts-3d/Bar3D', assetsDir);
    expect(scoped.match?.name).toBe('Bar3D');
    expect(scoped.match?.package).toBe('@aura-react-comp/charts-3d');

    // 未命中时给出模糊建议
    const miss = findComponent('Dandel', assetsDir);
    expect(miss.match).toBeNull();
    expect(miss.suggestions.some((s) => s.name === 'DandelionField')).toBe(
      true,
    );
  });

  // ---- 8 个 MCP 工具契约 ----
  it('aura_list：返回全 10 包概览并支持按包过滤', () => {
    const all = getComponentList(undefined, assetsDir);
    expect(all).toContain('@aura-react-comp/design');
    expect(all).toContain('@aura-react-comp/charts-3d');
    expect(all).toContain('DandelionField');

    const only3d = getComponentList('charts-3d', assetsDir);
    expect(only3d).toContain('Globe3D');
    expect(only3d).not.toContain('@aura-react-comp/design');

    const invalid = getComponentList('non-existent-pkg', assetsDir);
    expect(invalid).toContain('未找到包');
  });

  it('aura_info / aura_doc / aura_demo：均支持跨包离线查询', () => {
    const info = getComponentInfo('DandelionField', assetsDir);
    expect(info).toContain('@aura-react-comp/charts-3d');
    expect(info).toContain('DandelionFieldProps');

    const doc = getComponentDoc('Bubble', assetsDir);
    expect(doc).toContain('@aura-react-comp/x');
    expect(doc).toContain('Bubble');

    const demo = getComponentDemo('Bar3D', assetsDir);
    expect(demo).toContain('@aura-react-comp/charts-3d');
    expect(demo).toContain('Bar3D');

    expect(getComponentInfo('NoSuchWidgetXYZ', assetsDir)).toContain(
      '未找到组件',
    );
    expect(getComponentDemo('NoSuchWidgetXYZ', assetsDir)).toContain(
      '未找到组件',
    );
  });

  it('aura_semantic / aura_token / aura_llms / aura_changelog：离线资产均可正常读取', () => {
    const semanticBtn = getComponentSemantic('button', assetsDir);
    expect(semanticBtn).toContain('aura-btn-primary');

    const semanticBubble = getComponentSemantic('Bubble', assetsDir);
    expect(semanticBubble).toContain('.aura-');

    const semantic3d = getComponentSemantic('DandelionField', assetsDir);
    expect(semantic3d).toContain('WebGL');

    const tokens = getDesignTokens(assetsDir);
    expect(tokens).toContain('--aura-primary');
    expect(tokens).toContain('--aura-mask-bg');
    expect(tokens).toContain('--aura-x-bubble-ai-bg');
    expect(tokens).toContain('--aura-motion-duration-normal');

    const compact = getLlmsDoc('compact', assetsDir);
    expect(compact).toContain('@aura-react-comp/charts-3d');
    expect(compact).toContain('@aura-react-comp/editor');
    expect(compact).toContain('ThemeProvider');

    const full = getLlmsDoc('full', assetsDir);
    expect(full).toContain('## Button');
    expect(full).toContain('## Modal');
    expect(full).toContain('## Drawer');
    expect(full).toContain('## Popover');
    expect(full).toContain('## Skeleton');
    expect(full).toContain('## Progress');
    expect(full).toContain('## ThemeProvider');
    expect(full).toContain('## LocaleProvider');
    expect(full).not.toContain('strong bold');

    const semantic = getLlmsDoc('semantic', assetsDir);
    expect(semantic).toContain('aura-btn');
    expect(semantic).toContain('aura-modal-body');
    expect(semantic).toContain('aura-drawer-header');
    expect(semantic).toContain('aura-popover-arrow');
    expect(semantic).toContain('aura-skeleton-active');
    expect(semantic).toContain('aura-progress-track');

    const changelog = getRecentChangelog(assetsDir);
    expect(changelog).toContain('@aura-react-comp/charts-3d');
  });

  it('aura_token：支持 design / x / motion 分域与关键字过滤且忽略 reduced-motion 覆写块', () => {
    const xTokens = parseDesignTokens({ scope: 'x', assetsDir });
    expect(xTokens).not.toBeNull();
    expect(xTokens!.length).toBeGreaterThan(0);
    expect(xTokens!.every((t) => t.name.startsWith('--aura-x-'))).toBe(true);

    const motionTokens = parseDesignTokens({ scope: 'motion', assetsDir });
    expect(motionTokens).not.toBeNull();
    expect(motionTokens!.length).toBeGreaterThan(0);
    expect(
      motionTokens!.every((t) => t.name.startsWith('--aura-motion-')),
    ).toBe(true);
    // 确认未将 @media (prefers-reduced-motion: reduce) 的 0ms 覆写混入默认令牌
    const normalDuration = motionTokens!.find(
      (t) => t.name === '--aura-motion-duration-normal',
    );
    expect(normalDuration?.value).toBe('280ms');

    const masked = getDesignTokens({ filter: 'mask', assetsDir });
    expect(masked).toContain('--aura-mask-bg');

    const empty = getDesignTokens({ filter: 'no-such-token-xyz', assetsDir });
    expect(empty).toContain('未匹配到符合条件的 Design Token');
  });

  it('CLI 命令（list / doc / token / skill）支持过滤、JSON 与多 IDE 预设', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    // list 命令：过滤与 JSON
    const listJson = buildComponentListOutput({
      packageFilter: 'charts-3d',
      json: true,
      assetsDir,
    });
    expect(listJson.ok).toBe(true);
    const parsedList = JSON.parse(listJson.text) as {
      count: number;
      components: { name: string }[];
    };
    expect(parsedList.count).toBeGreaterThanOrEqual(12);
    expect(parsedList.components.some((c) => c.name === 'DandelionField')).toBe(
      true,
    );
    expect(
      buildComponentListOutput({ packageFilter: 'invalid-pkg', assetsDir }).ok,
    ).toBe(false);

    // doc 命令：--demo / --types / --json
    const docDemo = buildComponentDocText('Button', {
      assetsDir,
      demoOnly: true,
    });
    expect(docDemo.found).toBe(true);
    expect(docDemo.text).toContain('Button');

    const docTypes = buildComponentDocText('ThemeProvider', {
      assetsDir,
      typesOnly: true,
    });
    expect(docTypes.found).toBe(true);
    expect(docTypes.text).toContain('ThemeProviderProps');

    const docJson = buildComponentDocText('Modal', { assetsDir, json: true });
    expect(docJson.found).toBe(true);
    expect((JSON.parse(docJson.text) as { package: string }).package).toBe(
      '@aura-react-comp/design',
    );

    // token 命令：分域、JSON 与非法 scope 校验
    const tokenJson = buildTokenOutput({
      scope: 'motion',
      filter: 'duration',
      json: true,
      assetsDir,
    });
    expect(tokenJson.ok).toBe(true);
    const parsedTokens = JSON.parse(tokenJson.text) as {
      count: number;
      tokens: { name: string }[];
    };
    expect(parsedTokens.count).toBeGreaterThanOrEqual(5);
    expect(buildTokenOutput({ scope: 'bad-scope', assetsDir }).ok).toBe(false);

    // skill 命令：--list 与多 AI 工具标准目录解析
    const skills = listAvailableSkills(assetsDir);
    expect(skills.length).toBeGreaterThanOrEqual(4);
    expect(formatSkillsListText(assetsDir)).toContain('antigravity');
    expect(formatSkillsListText(assetsDir)).toContain('workbuddy');
    expect(formatSkillsListText(assetsDir)).toContain('trae');

    expect(resolveSkillTargetDir({ ide: 'cursor', cwd: tempDir })).toBe(
      path.join(tempDir, '.cursor', 'skills'),
    );
    expect(resolveSkillTargetDir({ ide: 'windsurf', cwd: tempDir })).toBe(
      path.join(tempDir, '.windsurf', 'skills'),
    );
    expect(resolveSkillTargetDir({ ide: 'project', cwd: tempDir })).toBe(
      path.join(tempDir, '.claude', 'skills'),
    );
    expect(() =>
      resolveSkillTargetDir({
        ide: 'unknown-ide',
        cwd: tempDir,
      }),
    ).toThrow(/不支持的 AI Agent 工具/);

    const cursorInstall = await installSkill({
      ide: 'cursor',
      cwd: tempDir,
      assetsDir,
    });
    expect(cursorInstall.targetDir).toBe(
      path.join(tempDir, '.cursor', 'skills'),
    );
    expect(cursorInstall.installed.length).toBeGreaterThanOrEqual(4);
    expect(cursorInstall.installed[0]).toMatch(/\/SKILL\.md$/);
    expect(logSpy).toHaveBeenCalled();
  });

  it('防漂移哨兵：Prompts 与离线 Skills 不含历史假 Props', () => {
    const skillsDir = resolveSkillsDir(assetsDir)!;
    const skillTexts = fs
      .readdirSync(skillsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => fs.readFileSync(path.join(skillsDir, f), 'utf-8'))
      .join('\n');

    expect(skillTexts).not.toContain('variant="bordered"');
    expect(skillTexts).not.toContain('<Card.Title level=');
    expect(skillTexts).not.toContain('Badge count={128} variant="primary"');

    const generatorSrc = fs.readFileSync(
      path.join(getCliPackageRoot(), 'src', 'mcp', 'prompts', 'generator.ts'),
      'utf-8',
    );
    expect(generatorSrc).not.toContain('justify="space-between"');
    expect(generatorSrc).not.toContain('<Card title=');
    expect(generatorSrc).not.toContain('<Tag color=');

    // 校验 expert.ts 同步至 11 公开包 / 164 条组件元数据 / design 60 组件（含 Table）
    const expertSrc = fs.readFileSync(
      path.join(getCliPackageRoot(), 'src', 'mcp', 'prompts', 'expert.ts'),
      'utf-8',
    );
    expect(expertSrc).toContain('11 个公开包');
    expect(expertSrc).toContain('164 条组件');
    expect(expertSrc).toContain('60 个零 antd 依赖');
    expect(expertSrc).not.toContain('不存在的 `Table`');
  });

  it('边界：空资产目录优雅返回面向外部用户的重装/升级提示而非崩溃', () => {
    expect(loadManifest(tempDir)).toBeNull();
    expect(readAssetFile('missing.txt', undefined, tempDir)).toBeNull();
    expect(
      formatComponentList({
        generatedAt: '',
        packages: {},
        count: 0,
        components: [],
      }),
    ).toContain('未找到包');
    const missingDoc = buildComponentDocText('Button', tempDir);
    expect(missingDoc.found).toBe(false);
    expect(missingDoc.text).toContain('@aura-react-comp/cli');
    expect(missingDoc.text).toContain('pnpm -C packages/cli build');

    const missingList = buildComponentListOutput({ assetsDir: tempDir });
    expect(missingList.ok).toBe(false);
    expect(missingList.text).toContain('@aura-react-comp/cli');
  });

  // ---- CLI 命令与 MCP Server 装配 ----
  it('installSkill：从离线资产目录复制全部 Skill 文件到目标目录', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(resolveSkillsDir(assetsDir)).toBe(path.join(assetsDir, 'skills'));

    const dest = path.join(tempDir, 'skills-out');
    const result = await installSkill({ targetDir: dest, assetsDir });

    expect(result.installed.length).toBeGreaterThanOrEqual(4);
    for (const relPath of result.installed) {
      expect(fs.existsSync(path.join(dest, relPath))).toBe(true);
    }
    expect(logSpy).toHaveBeenCalled();
  });

  it('createServer：无异常完成全部 MCP tools 与 prompts 注册', () => {
    const server = createServer();
    expect(server).toBeDefined();
  });
});
