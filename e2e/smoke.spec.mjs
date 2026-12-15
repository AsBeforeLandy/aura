import { expect, test } from '@playwright/test';

/** 识别控制台中的 WebGL / Shader / R3F 与致命运行时错误 */
const FATAL_CONSOLE_PATTERN =
  /THREE\.WebGL|Shader Error|WebGLRenderer|Context Lost|GL_INVALID|R3F:\s*Hooks can only be used|Uncaught|ChunkLoadError|Minified React error/i;

/**
 * 为当前页面挂载异常采集器：
 * - pageErrors：所有未捕获的 JS 运行时异常
 * - fatalConsoleErrors：WebGL 着色器编译失败、React 崩溃等致命控制台报错
 * - failedSameOriginAssets：同源静态资源（JS/CSS/贴图等）出现 >=400 状态码
 */
function attachPageGuards(page, baseURL) {
  const pageErrors = [];
  const fatalConsoleErrors = [];
  const failedSameOriginAssets = [];
  const origin = new URL(baseURL || 'http://127.0.0.1:4173').origin;

  page.on('pageerror', (error) => {
    pageErrors.push(error.message || String(error));
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (FATAL_CONSOLE_PATTERN.test(text)) {
        fatalConsoleErrors.push(text);
      }
    }
  });

  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith(origin) && res.status() >= 400) {
      failedSameOriginAssets.push(`${res.status()} ${url}`);
    }
  });

  return {
    assertHealthy(contextLabel) {
      expect(pageErrors, `${contextLabel} 不应产生未捕获 pageerror`).toEqual(
        [],
      );
      expect(
        fatalConsoleErrors,
        `${contextLabel} 不应产生 WebGL / 致命控制台报错`,
      ).toEqual([]);
      expect(
        failedSameOriginAssets,
        `${contextLabel} 同源静态资源不应返回 4xx/5xx`,
      ).toEqual([]);
    },
  };
}

/** 推进若干动画帧，确保 WebGL 场景完成首次着色器编译与绘制 */
async function waitAnimationFrames(page, frames = 4) {
  await page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let remaining = count;
        const step = () => {
          remaining -= 1;
          if (remaining <= 0) {
            resolve();
          } else {
            requestAnimationFrame(step);
          }
        };
        requestAnimationFrame(step);
      }),
    frames,
  );
}

test.describe('Aura 文档站浏览器与 WebGL 冒烟测试', () => {
  test('1. 首页 /aura/ 正常加载且零致命错误', async ({ page, baseURL }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Aura/i);

    await expect
      .poll(async () => (await page.locator('body').innerText()).trim().length)
      .toBeGreaterThan(20);

    guards.assertHealthy('首页 /aura/');
  });

  test('2. 暗色主题切换后 data-theme 与 CSS 变量真实生效', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/components/button', {
      waitUntil: 'domcontentloaded',
    });
    await expect(
      page.locator('.dumi-default-previewer-demo button').first(),
    ).toBeVisible();

    const lightSnapshot = await page.evaluate(() => {
      const root = document.documentElement;
      const styles = getComputedStyle(root);
      return {
        theme: root.getAttribute('data-theme'),
        bg: styles.getPropertyValue('--aura-bg').trim(),
      };
    });

    const themeTrigger = page.locator('button[aria-label="选择主题"]');
    if ((await themeTrigger.count()) > 0 && (await themeTrigger.isVisible())) {
      await themeTrigger.click();
      const darkOption = page.getByRole('option', { name: /暗色模式/ });
      await expect(darkOption).toBeVisible();
      await darkOption.click();
    } else {
      await page.evaluate(() => {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.setAttribute('data-mode', 'dark');
      });
    }

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const darkSnapshot = await page.evaluate(() => {
      const root = document.documentElement;
      const styles = getComputedStyle(root);
      return {
        theme: root.getAttribute('data-theme'),
        mode: root.getAttribute('data-mode'),
        bg: styles.getPropertyValue('--aura-bg').trim(),
        text: styles.getPropertyValue('--aura-text').trim(),
      };
    });

    expect(darkSnapshot.theme).toBe('dark');
    expect(darkSnapshot.bg).not.toBe('');
    expect(darkSnapshot.text).not.toBe('');
    if (lightSnapshot.theme !== 'dark' && lightSnapshot.bg) {
      expect(darkSnapshot.bg).not.toBe(lightSnapshot.bg);
    }

    guards.assertHealthy('暗色主题切换');
  });

  test('3. @aura-react-comp/design 组件页交互与新组件路由正常渲染', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/components/button', {
      waitUntil: 'domcontentloaded',
    });
    await expect(
      page.locator('.dumi-default-previewer-demo button').first(),
    ).toBeVisible();
    const demoButtons = page.locator('.dumi-default-previewer-demo button');
    await expect(demoButtons.first()).toBeVisible();
    await demoButtons.first().click();

    // 验证具备状态切换的交互组件（Switch）可正常响应点击
    await page.goto('/aura/components/switch', {
      waitUntil: 'domcontentloaded',
    });
    const demoSwitch = page
      .locator('.dumi-default-previewer-demo [role="switch"]')
      .first();
    await expect(demoSwitch).toBeVisible();
    const beforeChecked = await demoSwitch.getAttribute('aria-checked');
    await demoSwitch.click();
    const afterChecked = await demoSwitch.getAttribute('aria-checked');
    expect(afterChecked).not.toBe(beforeChecked);

    // 若侧边栏已包含 P1 新增组件（如 Modal），顺带校验新组件文档页正常渲染
    const modalLink = page.locator('a[href$="/components/modal"]').first();
    if ((await modalLink.count()) > 0) {
      await page.goto('/aura/components/modal', {
        waitUntil: 'domcontentloaded',
      });
      await expect(
        page.locator('.dumi-default-previewer-demo').first(),
      ).toBeVisible();
    }

    guards.assertHealthy('@aura-react-comp/design 组件页');
  });

  test('4. @aura-react-comp/x AI 组件页正常渲染', async ({ page, baseURL }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/x-components/bubble', {
      waitUntil: 'domcontentloaded',
    });
    const firstDemo = page.locator('.dumi-default-previewer-demo').first();
    await expect(firstDemo).toBeVisible();
    expect((await firstDemo.innerText()).trim().length).toBeGreaterThan(0);

    // 若构建已包含 P1 新增 AI 组件（ToolCallCard），同步冒烟校验
    const toolCallLink = page
      .locator('a[href$="/x-components/tool-call-card"]')
      .first();
    if ((await toolCallLink.count()) > 0) {
      await page.goto('/aura/x-components/tool-call-card', {
        waitUntil: 'networkidle',
      });
      await expect(
        page.locator('.dumi-default-previewer-demo').first(),
      ).toBeVisible();
    }

    guards.assertHealthy('@aura-react-comp/x AI 组件页');
  });

  test('5. @aura-react-comp/charts 2D 图表页渲染出有效 SVG 或 Canvas', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/charts/line-chart', {
      waitUntil: 'domcontentloaded',
    });
    const chartGraphics = page.locator(
      '.dumi-default-previewer-demo svg, .dumi-default-previewer-demo canvas',
    );
    await expect(chartGraphics.first()).toBeVisible();

    const hasSizedChart = await page.evaluate(() => {
      const nodes = document.querySelectorAll(
        '.dumi-default-previewer-demo svg, .dumi-default-previewer-demo canvas',
      );
      return Array.from(nodes).some((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width >= 100 && rect.height >= 60;
      });
    });
    expect(hasSizedChart).toBe(true);

    guards.assertHealthy('@aura-react-comp/charts 2D 图表页');
  });

  test('6. @aura-react-comp/charts-3d WebGL 场景页正常渲染且无着色器错误', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    // 场景 A：DandelionField（自定义粒子与风场物理着色器）
    await page.goto('/aura/charts-3d-dandelion', {
      waitUntil: 'domcontentloaded',
    });
    const dandelionCanvas = page
      .locator('.dumi-default-previewer-demo canvas')
      .first();
    await expect(dandelionCanvas).toBeVisible();
    await waitAnimationFrames(page, 4);

    const dandelionBox = await dandelionCanvas.boundingBox();
    expect(dandelionBox).not.toBeNull();
    expect(dandelionBox.width).toBeGreaterThanOrEqual(100);
    expect(dandelionBox.height).toBeGreaterThanOrEqual(100);

    // 场景 B：Globe3D（真实地球纹理贴图 + 瑞利大气散射 Shader + 飞线）
    await page.goto('/aura/charts-3d-globe', { waitUntil: 'domcontentloaded' });
    const globeCanvas = page
      .locator('.dumi-default-previewer-demo canvas')
      .first();
    await expect(globeCanvas).toBeVisible();
    await waitAnimationFrames(page, 6);

    const globeBox = await globeCanvas.boundingBox();
    expect(globeBox).not.toBeNull();
    expect(globeBox.width).toBeGreaterThanOrEqual(100);
    expect(globeBox.height).toBeGreaterThanOrEqual(100);

    guards.assertHealthy('@aura-react-comp/charts-3d 3D 场景页');
  });

  test('7. Radar3D 与 Scene3D 视角预设控件渲染及交互零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    // 场景 A：Radar3D（验证 <Scene3D><Radar3D /></Scene3D> 无 R3F hooks 脱离上下文与着色器报错）
    await page.goto('/aura/charts-3d-radar3d', {
      waitUntil: 'domcontentloaded',
    });
    const radarCanvas = page
      .locator('.dumi-default-previewer-demo canvas')
      .first();
    await expect(radarCanvas).toBeVisible();
    await waitAnimationFrames(page, 6);

    const radarBox = await radarCanvas.boundingBox();
    expect(radarBox).not.toBeNull();
    expect(radarBox.width).toBeGreaterThanOrEqual(100);
    expect(radarBox.height).toBeGreaterThanOrEqual(100);

    // 触发层距切换交互，验证动态重建几何体后无 WebGL 报错
    const expandLayerBtn = page
      .locator('.dumi-default-previewer-demo button', { hasText: '拉开层距' })
      .first();
    if (
      (await expandLayerBtn.count()) > 0 &&
      (await expandLayerBtn.isVisible())
    ) {
      await expandLayerBtn.click();
      await expect(expandLayerBtn).toHaveAttribute('aria-pressed', 'true');
      await waitAnimationFrames(page, 2);
    }

    // 若当前页启用了视角控制按钮条，校验点击交互
    const radarCameraBtn = page
      .locator('.aura-scene3d-camera-controls button')
      .nth(1);
    if (
      (await radarCameraBtn.count()) > 0 &&
      (await radarCameraBtn.isVisible())
    ) {
      await radarCameraBtn.click();
      await expect(radarCameraBtn).toHaveAttribute('aria-pressed', 'true');
    }

    // 场景 B：Scene3D（验证 showCameraControls 视角预设按钮条可点击切换且平滑过渡零报错）
    await page.goto('/aura/charts-3d-scene', {
      waitUntil: 'domcontentloaded',
    });
    const cameraGroup = page
      .locator('.dumi-default-previewer-demo .aura-scene3d-camera-controls')
      .first();
    await expect(cameraGroup).toBeVisible();
    const cameraButtons = cameraGroup.locator('button');
    expect(await cameraButtons.count()).toBeGreaterThanOrEqual(2);
    const targetPresetBtn = cameraButtons.nth(1);
    await targetPresetBtn.click();
    await expect(targetPresetBtn).toHaveAttribute('aria-pressed', 'true');
    await waitAnimationFrames(page, 4);

    guards.assertHealthy('Radar3D 与 Scene3D 视角预设');
  });

  test('8. Theme Studio 面板切换暗色模式与预设色板时样式令牌实时变化', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/guide/theme', { waitUntil: 'domcontentloaded' });

    const controlPanel = page.getByRole('region', { name: '主题参数配置面板' });
    const previewSandbox = page.getByRole('region', {
      name: 'Aura 组件实时主题预览沙箱',
    });
    await expect(controlPanel).toBeVisible();
    await expect(previewSandbox).toBeVisible();

    const readSandboxTokens = () =>
      previewSandbox.evaluate((el) => {
        const styles = getComputedStyle(el);
        return {
          mode: el.getAttribute('data-mode'),
          palette: el.getAttribute('data-palette'),
          bg: styles.getPropertyValue('--aura-bg').trim(),
          primary700: styles.getPropertyValue('--aura-primary-700').trim(),
        };
      });

    const initialTokens = await readSandboxTokens();
    expect(initialTokens.bg).not.toBe('');
    expect(initialTokens.primary700).not.toBe('');

    // 切换暗色模式，确认 data-mode 与背景令牌实时切换
    const darkBtn = controlPanel.getByRole('button', {
      name: '切换为暗色模式',
    });
    await expect(darkBtn).toBeVisible();
    await darkBtn.click();
    await expect(previewSandbox).toHaveAttribute('data-mode', 'dark');

    const darkTokens = await readSandboxTokens();
    expect(darkTokens.bg).not.toBe('');
    if (initialTokens.mode !== 'dark') {
      expect(darkTokens.bg).not.toBe(initialTokens.bg);
    }

    // 切换预设色板为 Ocean，确认 data-palette 与主色锚点令牌实时变化
    const oceanBtn = controlPanel.getByRole('button', {
      name: /切换预设色板为.*Ocean/,
    });
    await expect(oceanBtn).toBeVisible();
    await oceanBtn.click();
    await expect(previewSandbox).toHaveAttribute('data-palette', 'ocean');

    const oceanTokens = await readSandboxTokens();
    expect(oceanTokens.primary700).not.toBe('');
    expect(oceanTokens.primary700).not.toBe(darkTokens.primary700);

    guards.assertHealthy('Theme Studio /aura/guide/theme');
  });

  test('9. ArtifactPanel 预览与代码视图切换及 HTML 沙箱渲染零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/x-components/artifact-panel', {
      waitUntil: 'domcontentloaded',
    });

    const firstPanel = page
      .locator('.dumi-default-previewer-demo .aura-x-artifact-panel')
      .first();
    await expect(firstPanel).toBeVisible();

    const viewSwitchGroup = firstPanel.getByRole('group', { name: '视图切换' });
    const previewTab = viewSwitchGroup.getByRole('button', { name: '预览' });
    const codeTab = viewSwitchGroup.getByRole('button', { name: '代码' });

    await expect(previewTab).toHaveAttribute('aria-pressed', 'true');
    await expect(
      firstPanel.locator('.aura-x-artifact-panel-preview-markdown'),
    ).toBeVisible();

    // 切换至代码视图
    await codeTab.click();
    await expect(codeTab).toHaveAttribute('aria-pressed', 'true');
    await expect(
      firstPanel.locator('.aura-x-artifact-panel-code'),
    ).toBeVisible();

    // 切回预览视图
    await previewTab.click();
    await expect(previewTab).toHaveAttribute('aria-pressed', 'true');

    // 验证 HTML 沙箱 iframe 面板正常挂载
    const sandboxIframe = page
      .locator(
        '.dumi-default-previewer-demo iframe.aura-x-artifact-panel-iframe',
      )
      .first();
    await expect(sandboxIframe).toBeVisible();

    guards.assertHealthy('ArtifactPanel /aura/x-components/artifact-panel');
  });

  test('10. @aura-react-comp/editor 富文本编辑器挂载 ProseMirror 且零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/editor', { waitUntil: 'domcontentloaded' });

    const editorContent = page
      .locator(
        '.dumi-default-previewer-demo .ProseMirror, .dumi-default-previewer-demo [contenteditable="true"]',
      )
      .first();
    await expect(editorContent).toBeVisible();
    await expect(editorContent).toHaveAttribute('contenteditable', 'true');

    const initialText = (await editorContent.innerText()).trim();
    expect(initialText.length).toBeGreaterThan(0);

    // 验证聚焦交互与工具栏挂载正常
    await editorContent.click();
    const toolbarButtons = page.locator('.dumi-default-previewer-demo button');
    expect(await toolbarButtons.count()).toBeGreaterThan(0);

    guards.assertHealthy('Editor /aura/editor');
  });

  test('11. AuroraWave3D 自定义 GLSL 极光波浪场渲染且零着色器错误', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/charts-3d-aurora', {
      waitUntil: 'domcontentloaded',
    });

    const auroraCanvas = page
      .locator('.dumi-default-previewer-demo canvas')
      .first();
    await expect(auroraCanvas).toBeVisible();
    await waitAnimationFrames(page, 6);

    const auroraBox = await auroraCanvas.boundingBox();
    expect(auroraBox).not.toBeNull();
    expect(auroraBox.width).toBeGreaterThanOrEqual(100);
    expect(auroraBox.height).toBeGreaterThanOrEqual(100);

    guards.assertHealthy('AuroraWave3D /aura/charts-3d-aurora');
  });

  test('12. @aura-react-comp/design 新增 Table 与 DatePicker 交互零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/components/table', {
      waitUntil: 'domcontentloaded',
    });
    const tableEl = page.locator('.dumi-default-previewer-demo table').first();
    await expect(tableEl).toBeVisible();
    const rowCount = await tableEl.locator('tbody tr').count();
    expect(rowCount).toBeGreaterThan(0);

    // 校验 Table 页全部 14 个交互 Demo 均成功渲染且无横向溢出预览框
    const tableDemoCount = await page
      .locator('.dumi-default-previewer-demo')
      .count();
    expect(tableDemoCount).toBeGreaterThanOrEqual(14);
    const tableOverflowCount = await page.evaluate(() => {
      const demos = Array.from(
        document.querySelectorAll('.dumi-default-previewer-demo'),
      );
      let count = 0;
      for (const demo of demos) {
        const box = demo.getBoundingClientRect();
        const wrappers = demo.querySelectorAll('.aura-table-wrapper');
        for (const el of wrappers) {
          const rect = el.getBoundingClientRect();
          if (rect.right > box.right + 2 || rect.left < box.left - 2) {
            count += 1;
          }
        }
      }
      return count;
    });
    expect(tableOverflowCount).toBe(0);

    // 校验第 1 列筛选浮层经 Portal 渲染且完整可见、绝不被表格容器裁切
    const firstColFilterBtn = page
      .locator('.dumi-default-previewer-demo button[aria-label*="文档标题"]')
      .first();
    await firstColFilterBtn.click();
    const filterDialog = page.locator('.aura-table-filter-dropdown').first();
    await expect(filterDialog).toBeVisible();
    const dialogBox = await filterDialog.boundingBox();
    const viewport = page.viewportSize();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox.width).toBeGreaterThanOrEqual(200);
    expect(dialogBox.x).toBeGreaterThanOrEqual(8);
    expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(
      (viewport?.width ?? 1280) - 8,
    );
    await page.keyboard.press('Escape');
    await expect(filterDialog).toBeHidden();

    await page.goto('/aura/components/date-picker', {
      waitUntil: 'domcontentloaded',
    });
    const pickerInput = page
      .locator('.dumi-default-previewer-demo input')
      .first();
    await expect(pickerInput).toBeVisible();

    // 校验所有 DatePicker 均完整收敛在各自预览框内，避免横向溢出或跨卡片叠压
    const overflowCount = await page.evaluate(() => {
      const demos = Array.from(
        document.querySelectorAll('.dumi-default-previewer-demo'),
      );
      let count = 0;
      for (const demo of demos) {
        const box = demo.getBoundingClientRect();
        const pickers = demo.querySelectorAll('.aura-date-picker');
        for (const el of pickers) {
          const rect = el.getBoundingClientRect();
          if (rect.right > box.right + 1 || rect.left < box.left - 1) {
            count += 1;
          }
        }
      }
      return count;
    });
    expect(overflowCount).toBe(0);

    await pickerInput.click();
    const calendarDialog = page
      .locator('.aura-date-picker-panel[role="dialog"]')
      .first();
    await expect(calendarDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(calendarDialog).toBeHidden();

    guards.assertHealthy('Table & DatePicker /aura/components');
  });

  test('13. @aura-react-comp/design 新增 6 大基础组件与浮层 Portal 交互零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    // 校验 6 大新增组件页面均正常渲染且零控制台报错
    const routes = [
      '/aura/components/grid',
      '/aura/components/descriptions',
      '/aura/components/time-picker',
      '/aura/components/tree',
      '/aura/components/tree-select',
      '/aura/components/cascader',
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const demo = page.locator('.dumi-default-previewer-demo').first();
      await expect(demo).toBeVisible();
    }

    // 额外校验 Cascader 下拉弹层经 Portal 挂载到 body 且完整可见
    const cascaderTrigger = page
      .locator('.dumi-default-previewer-demo .aura-cascader-selector')
      .first();
    await cascaderTrigger.click();
    const cascaderDropdown = page.locator('.aura-cascader-dropdown').first();
    await expect(cascaderDropdown).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cascaderDropdown).toBeHidden();

    guards.assertHealthy('Design New 6 Components');
  });

  test('14. @aura-react-comp/design 新增 8 大 P1 组件渲染与核心交互零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    const routes = [
      '/aura/components/statistic',
      '/aura/components/timeline',
      '/aura/components/image',
      '/aura/components/list',
      '/aura/components/auto-complete',
      '/aura/components/transfer',
      '/aura/components/anchor',
      '/aura/components/affix',
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const demo = page.locator('.dumi-default-previewer-demo').first();
      await expect(demo).toBeVisible();
    }

    // 校验 AutoComplete Portal 联想下拉正常弹出与 ESC 关闭
    await page.goto('/aura/components/auto-complete', {
      waitUntil: 'domcontentloaded',
    });
    const acInput = page
      .locator('.dumi-default-previewer-demo .aura-auto-complete input')
      .first();
    await expect(acInput).toBeVisible();
    await acInput.click();
    await acInput.fill('a');
    const acDropdown = page.locator('.aura-auto-complete-dropdown').first();
    await expect(acDropdown).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(acDropdown).toBeHidden();

    // 校验 Image 预览弹窗打开与 ESC 关闭
    await page.goto('/aura/components/image', {
      waitUntil: 'domcontentloaded',
    });
    const imgWrap = page
      .locator('.dumi-default-previewer-demo .aura-image-previewable')
      .first();
    await expect(imgWrap).toBeVisible();
    await imgWrap.locator('.aura-image-mask').click({ force: true });
    const previewDialog = page.locator('.aura-image-preview-root').first();
    await expect(previewDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(previewDialog).toBeHidden();

    guards.assertHealthy('Design New 8 P1 Components');
  });

  test('15. v1.1.0 新增组件：design 5 大 P2、x 4 大 AI 王牌与 charts 大屏组件渲染零报错', async ({
    page,
    baseURL,
  }) => {
    const guards = attachPageGuards(page, baseURL);

    const routes = [
      '/aura/components/color-picker',
      '/aura/components/watermark',
      '/aura/components/float-button',
      '/aura/components/tour',
      '/aura/components/qr-code',
      '/aura/x-components/diff-viewer',
      '/aura/x-components/task-graph',
      '/aura/x-components/voice-input',
      '/aura/x-components/token-usage',
      '/aura/charts/kpi-card',
      '/aura/charts/dashboard-grid',
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const demo = page.locator('.dumi-default-previewer-demo').first();
      await expect(demo).toBeVisible();
    }

    // 校验 ColorPicker 点击弹出 Portal 调色面板并支持 ESC 关闭
    await page.goto('/aura/components/color-picker', {
      waitUntil: 'domcontentloaded',
    });
    const pickerTrigger = page
      .locator('.dumi-default-previewer-demo .aura-color-picker-trigger')
      .first();
    await expect(pickerTrigger).toBeVisible();
    await pickerTrigger.click();
    const pickerPanel = page.locator('.aura-color-picker-panel').first();
    await expect(pickerPanel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pickerPanel).toBeHidden();

    guards.assertHealthy('v1.1.0 New Components (design/x/charts)');
  });
});
