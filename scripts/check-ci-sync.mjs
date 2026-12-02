#!/usr/bin/env node
/**
 * 门禁一致性自检：校验根 `package.json#scripts.verify` 与 `.github/workflows/ci.yml`
 * 中执行的 `pnpm <script>` 门禁步骤集合严格同步，防止「本地 verify 弱于 CI」或
 * 「CI 漏跑新增检查项」这类隐蔽漂移。
 *
 * 用法：node scripts/check-ci-sync.mjs
 */

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseVerifyScripts(verifyCmd) {
  return verifyCmd
    .split('&&')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^pnpm\s+([a-zA-Z0-9:_-]+)$/);
      return match ? match[1] : part;
    });
}

function parseCiVerifyScripts(ciYaml) {
  const steps = [];
  const regex = /^\s*run:\s*pnpm\s+([a-zA-Z0-9:_-]+)\s*$/gm;
  let match;
  while ((match = regex.exec(ciYaml)) !== null) {
    const scriptName = match[1];
    // 跳过依赖安装步骤（install），仅比较 verify 门禁项
    if (scriptName === 'install') continue;
    steps.push(scriptName);
  }
  return steps;
}

function main() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));
  const verifyCmd = pkg.scripts?.verify;
  if (!verifyCmd) {
    console.error('check-ci-sync — 根 package.json 缺少 scripts.verify');
    process.exit(1);
  }

  const ciYaml = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf-8');
  const localSteps = parseVerifyScripts(verifyCmd);
  const ciSteps = parseCiVerifyScripts(ciYaml);

  const missingInCi = localSteps.filter((s) => !ciSteps.includes(s));
  const extraInCi = ciSteps.filter((s) => !localSteps.includes(s));
  const sameOrder =
    localSteps.length === ciSteps.length &&
    localSteps.every((s, idx) => s === ciSteps[idx]);

  if (missingInCi.length > 0 || extraInCi.length > 0 || !sameOrder) {
    console.error('check-ci-sync — 本地 verify 与 ci.yml 门禁步骤不一致！');
    console.error(`  package.json#verify : ${localSteps.join(' → ')}`);
    console.error(`  .github/workflows/ci: ${ciSteps.join(' → ')}`);
    if (missingInCi.length > 0) {
      console.error(`  CI 缺失步骤: ${missingInCi.join(', ')}`);
    }
    if (extraInCi.length > 0) {
      console.error(`  CI 多余步骤: ${extraInCi.join(', ')}`);
    }
    process.exit(1);
  }

  console.log(
    `check-ci-sync — 本地 verify 与 ci.yml 门禁完全一致（${localSteps.length} 步：${localSteps.join(' → ')}）`,
  );
}

main();
