import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(
  process.env.E2E_DIST_DIR || path.resolve(__dirname, '../dist'),
);
const host = process.env.E2E_HOST || '127.0.0.1';
const port = Number(process.env.E2E_PORT || process.env.PORT || 4173);
const basePath = (process.env.E2E_BASE_PATH || '/aura').replace(/\/+$/, '');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const indexHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexHtmlPath)) {
  console.error(
    `[e2e/serve-dist] 未找到文档站构建产物：${indexHtmlPath}\n请先在仓库根目录执行 pnpm build。`,
  );
  process.exit(1);
}

/** 校验目标文件是否在 distDir 范围内且为可读普通文件 */
function resolveSafeFile(subPath) {
  const normalized = path.posix.normalize(subPath).replace(/^\/+/, '');
  const candidate = path.resolve(distDir, normalized);
  if (candidate !== distDir && !candidate.startsWith(distDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(candidate)) {
    return null;
  }
  const stat = fs.statSync(candidate);
  if (stat.isDirectory()) {
    const dirIndex = path.join(candidate, 'index.html');
    return fs.existsSync(dirIndex) ? dirIndex : null;
  }
  return stat.isFile() ? candidate : null;
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    const parsed = new URL(req.url || '/', `http://${host}:${port}`);
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  // 访问根路径时重定向到 /aura/，贴合 GitHub Pages 子路径部署行为
  if (pathname === '/' || pathname === basePath) {
    res.writeHead(302, { Location: `${basePath}/` });
    res.end();
    return;
  }

  if (!pathname.startsWith(`${basePath}/`)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const subPath = pathname.slice(basePath.length);
  let filePath = resolveSafeFile(subPath);

  // 未直接命中静态文件时：带扩展名的静态资源（JS/CSS/贴图等）如实返回 404，
  // 前端路由则优先尝试预渲染的 <route>/index.html，最终回退至 SPA 根 index.html。
  if (!filePath) {
    if (path.posix.extname(subPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    filePath = indexHtmlPath;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
  stream.pipe(res);
});

server.listen(port, host, () => {
  console.log(
    `[e2e/serve-dist] 文档站静态服务已启动：http://${host}:${port}${basePath}/ (root: ${distDir})`,
  );
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
