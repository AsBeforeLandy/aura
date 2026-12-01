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
import { installSkill } from '../commands/skill.js';
import { createServer } from './server.js';
import { getComponentList } from './tools/list.js';
import { getComponentInfo } from './tools/info.js';
import { getComponentDoc } from './tools/doc.js';
import { getComponentDemo } from './tools/demo.js';
import { getComponentSemantic } from './tools/semantic.js';
import { getDesignTokens } from './tools/token.js';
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

    // 分别抽检 design / business / x / motion / charts / charts-3d / editor
    const samples: [string, string][] = [
      ['button', '@aura-react-comp/design'],
      ['Modal', '@aura-react-comp/design'],
      ['Drawer', '@aura-react-comp/design'],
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

    const compact = getLlmsDoc('compact', assetsDir);
    expect(compact).toContain('@aura-react-comp/charts-3d');
    expect(compact).toContain('@aura-react-comp/editor');
    expect(getLlmsDoc('full', assetsDir)).toContain('## Button');
    expect(getLlmsDoc('semantic', assetsDir)).toContain('aura-btn');

    const changelog = getRecentChangelog(assetsDir);
    expect(changelog).toContain('@aura-react-comp/charts-3d');
  });

  it('边界：空资产目录优雅返回可读错误而非崩溃', () => {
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
    expect(buildComponentDocText('Button', tempDir).found).toBe(false);
  });

  // ---- CLI 命令与 MCP Server 装配 ----
  it('installSkill：从离线资产目录复制全部 Skill 文件到目标目录', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(resolveSkillsDir(assetsDir)).toBe(path.join(assetsDir, 'skills'));

    const dest = path.join(tempDir, 'skills-out');
    const result = await installSkill({ targetDir: dest, assetsDir });

    expect(result.installed.length).toBeGreaterThanOrEqual(4);
    for (const file of result.installed) {
      expect(fs.existsSync(path.join(dest, file))).toBe(true);
    }
    expect(logSpy).toHaveBeenCalled();
  });

  it('createServer：无异常完成全部 MCP tools 与 prompts 注册', () => {
    const server = createServer();
    expect(server).toBeDefined();
  });
});
