/**
 * 番茄音乐 · HTTP 服务入口
 * 文件：backend/server.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：仅使用 Node.js 内置模块（node:http / node:fs / node:path），无任何第三方依赖，
 *       同时提供「静态资源服务」与「JSON 数据接口」，前后端通过 /api/* 解耦。
 * 运行：node backend/server.js      默认地址 http://127.0.0.1:3000
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const api = require('./api');

// 读取 backend/.env（存在才读，不引入 dotenv 依赖；已存在的环境变量优先）
function loadEnv() {
  const envFile = path.join(__dirname, '.env');
  if (!fs.existsSync(envFile)) return;
  fs.readFileSync(envFile, 'utf8').split(/\r?\n/).forEach((line) => {
    const text = line.trim();
    if (!text || text.startsWith('#')) return;
    const eq = text.indexOf('=');
    if (eq < 0) return;
    const key = text.slice(0, eq).trim();
    const value = text.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = value;
  });
}

loadEnv();

// 端口固定 8xxx：学号 24001010403 后三位 403 → 8403
const PORT = Number(process.env.PORT || 8403);
// 本地默认 127.0.0.1 即可；部署到 Render/Railway 等平台必须监听 0.0.0.0
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.join(__dirname, '..');
const WEB = path.join(ROOT, 'frontend');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.sql': 'text/plain; charset=utf-8'
};

// 后端代码与数据库不允许通过静态资源直接下载
const DENY = [/^\/backend\//, /^\/node_modules\//, /^\/\.git\//, /^\/data\/tomato\.db/];

function sendJson(res, payload, status = 200) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1.5 * 1024 * 1024) reject(new Error('请求体过大'));
      else chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      const text = Buffer.concat(chunks).toString('utf8');
      try { resolve(JSON.parse(text)); } catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let filePath = path.join(WEB, decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  if (!filePath.startsWith(WEB)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    // 不存在的页面统一回落到 404 页
    const notFound = path.join(WEB, '404.html');
    if (fs.existsSync(notFound)) {
      const buf = fs.readFileSync(notFound);
      res.writeHead(404, { 'Content-Type': MIME['.html'] }).end(buf);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  const range = req.headers.range;

  // 音频支持 Range 请求，便于播放器拖动进度条
  if (range && /^bytes=/.test(range)) {
    const [startRaw, endRaw] = range.replace('bytes=', '').split('-');
    const start = startRaw ? Number.parseInt(startRaw, 10) : 0;
    const end = endRaw ? Number.parseInt(endRaw, 10) : stat.size - 1;
    if (start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end();
      return;
    }
    res.writeHead(206, {
      'Content-Type': type,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    // 页面与脚本样式不缓存，便于开发调试时立即看到效果；图片/音频可缓存
    'Cache-Control': ['.html', '.css', '.js'].indexOf(ext) >= 0 ? 'no-cache' : 'public, max-age=3600'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // 预检请求
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Fcx-Token',
      'Access-Control-Max-Age': '86400'
    });
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    const startedAt = Date.now();
    req.body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readBody(req);
    const result = await api.handle(req, res, url);
    const status = result.code === 401 ? 401 : result.code === 403 ? 403 : result.code === 404 ? 404 : result.code === 405 ? 405 : result.code === 500 ? 500 : 200;
    if (process.env.FCX_LOG !== '0') {
      console.log(`[fcx-api] ${req.method} ${pathname}${url.search} -> ${result.code} ${Date.now() - startedAt}ms`);
    }
    sendJson(res, result, status);
    return;
  }

  if (DENY.some((re) => re.test(pathname))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('403 Forbidden');
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  🍅  番茄音乐 · 前端页面  http://%s:%d/', HOST, PORT);
  console.log('  🍅  个人中心            http://%s:%d/mine.html', HOST, PORT);
  console.log('  🍅  后台管理            http://%s:%d/admin/index.html', HOST, PORT);
  console.log('  🍅  接口健康检查        http://%s:%d/api/home', HOST, PORT);
  console.log('  提示：后台管理员账号 admin / 123456，前台体验账号 fengxicheng / 123456');
  console.log('');
});

process.on('SIGINT', () => { server.close(() => process.exit(0)); });
