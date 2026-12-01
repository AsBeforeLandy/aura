import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const baseURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';
const serveScript = path.resolve(__dirname, 'serve-dist.mjs');
const reportDir = path.resolve(__dirname, '../playwright-report');

/**
 * Aura 浏览器与 WebGL 冒烟测试配置。
 *
 * 刻意采用纯 ESM（无顶层 `@playwright/test` 导入），确保仓库根 `node_modules`
 * 无需安装 Playwright 依赖，CI 与本地均可通过 `npx` 按需执行。
 *
 * @type {import('@playwright/test').PlaywrightTestConfig}
 */
export default {
  testDir: __dirname,
  testMatch: /.*\.spec\.mjs$/,
  timeout: 35_000,
  globalTimeout: 180_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: reportDir }]]
    : [['list']],
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        headless: true,
        // 在 GitHub Actions 无 GPU runner 上启用 SwiftShader WebGL 软件渲染兜底，
        // 确保 Three.js / React Three Fiber 场景真实编译着色器并渲染出帧。
        launchOptions: {
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
            '--ignore-gpu-blocklist',
          ],
        },
      },
    },
  ],
  webServer: process.env.E2E_NO_WEBSERVER
    ? undefined
    : {
        command: `node "${serveScript}"`,
        url: `${baseURL}/aura/`,
        reuseExistingServer: true,
        timeout: 30_000,
      },
};
