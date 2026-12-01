import { expect, test } from '@playwright/test';

/** 识别控制台中的 WebGL / Shader 与致命运行时错误 */
const FATAL_CONSOLE_PATTERN =
  /THREE\.WebGL|Shader Error|WebGLRenderer|Context Lost|GL_INVALID|Uncaught|ChunkLoadError|Minified React error/i;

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

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.trim().length).toBeGreaterThan(20);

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
    await page.goto('/aura/components/switch', { waitUntil: 'domcontentloaded' });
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
      await page.goto('/aura/components/modal', { waitUntil: 'domcontentloaded' });
      await expect(
        page.locator('.dumi-default-previewer-demo').first(),
      ).toBeVisible();
    }

    guards.assertHealthy('@aura-react-comp/design 组件页');
  });

  test('4. @aura-react-comp/x AI 组件页正常渲染', async ({ page, baseURL }) => {
    const guards = attachPageGuards(page, baseURL);

    await page.goto('/aura/x-components/bubble', { waitUntil: 'domcontentloaded' });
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

    await page.goto('/aura/charts/line-chart', { waitUntil: 'domcontentloaded' });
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
    await page.goto('/aura/charts-3d-dandelion', { waitUntil: 'domcontentloaded' });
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
});
