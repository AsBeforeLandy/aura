// @aura-react-comp/design 样式后处理：
//   1. 将 src/theme/tokens.css 与全部 src/**/*.less 预编译合并为 esm/style.css
//      （消费方 `import '@aura-react-comp/design/style.css'` 即可零 less 依赖一次引入全部令牌与组件样式）
//   2. 从 esm/**/*.js 中剥离 `.less` 副作用导入，确保未安装 less 的 Vite / Next.js 消费项目开箱即构建
//   3. 保留 esm/theme/tokens.css 供仅需令牌的子路径 `@aura-react-comp/design/tokens.css` 兼容使用

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import less from 'less';

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(pkgDir, 'src');
const esmDir = path.join(pkgDir, 'esm');

function walk(dir, filter, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, filter, result);
    else if (filter(full)) result.push(full);
  }
  return result;
}

async function main() {
  const tokensFile = path.join(srcDir, 'theme', 'tokens.css');
  const lessFiles = walk(srcDir, (f) => f.endsWith('.less')).sort();

  const parts = [
    '/* ===== @aura-react-comp/design styles — 由 scripts/build-styles.mjs 自动生成，请勿手改 ===== */',
  ];

  if (fs.existsSync(tokensFile)) {
    parts.push(
      `/* ---- theme/tokens.css ---- */\n${fs.readFileSync(tokensFile, 'utf8')}`,
    );
  }

  for (const file of lessFiles) {
    const rel = path.relative(srcDir, file);
    const { css } = await less.render(fs.readFileSync(file, 'utf8'), {
      filename: file,
    });
    parts.push(`/* ---- ${rel} ---- */\n${css}`);
  }

  fs.mkdirSync(esmDir, { recursive: true });
  fs.writeFileSync(path.join(esmDir, 'style.css'), parts.join('\n\n') + '\n');
  console.log(
    `[design-styles] style.css 已生成（tokens.css + ${lessFiles.length} 个 less 源）`,
  );

  // 剥离 esm 中的 .less 副作用导入，避免未装 less 的消费项目构建报错
  let stripped = 0;
  for (const file of walk(esmDir, (f) => f.endsWith('.js'))) {
    const code = fs.readFileSync(file, 'utf8');
    const next = code.replace(/import ['"][^'"]*\.less['"];\n?/g, '');
    if (next !== code) {
      fs.writeFileSync(file, next);
      stripped += 1;
    }
  }
  console.log(`[design-styles] 已从 ${stripped} 个 esm 文件剥离 .less 导入`);
}

main().catch((error) => {
  console.error('[design-styles] 失败:', error);
  process.exitCode = 1;
});
