/**
 * 番茄音乐 · 接口实现（统一响应 { code, message, data }）
 * 文件：backend/api.js       作者：冯玺成    学号：24001010403
 * 时间：2026-12-07
 * 说明：全部接口遵循接近 RESTful 的风格；写操作统一校验 token；
 *       未登录访问后台接口返回 code 401，前端统一拦截并跳转登录页。
 */
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { db, hashPassword } = require('./db');

const PROJECT_ROOT = path.join(__dirname, '..');

/* ------------------------------------------------------------- 工具函数 */
// 统一响应体：{ code, msg, data }，code=0 表示成功
const ok = (data, msg = 'ok') => ({ code: 0, msg, data });
const fail = (code, msg, data = null) => ({ code, msg, data });

const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000;
const CAPTCHA_TTL = 5 * 60 * 1000;
const captchaStore = new Map();

function now() {
  const d = new Date();
  const p = (n) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function dateOnly(d = new Date()) {
  const p = (n) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function toInt(value, def) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : def;
}

function pageArgs(query) {
  const page = Math.max(1, toInt(query.page, 1));
  const size = Math.min(50, Math.max(1, toInt(query.size, 10)));
  return { page, size, offset: (page - 1) * size };
}

/** duration（秒）转 mm:ss */
function fmtDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

function songOut(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    category: row.category,
    cover: row.cover,
    audio: row.audio,
    duration: row.duration,
    durationText: fmtDuration(row.duration),
    plays: row.plays,
    likes: row.likes,
    hot: !!row.hot,
    createdAt: row.created_at
  };
}

function userOut(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar,
    phone: row.phone,
    role: row.role,
    vip: !!row.vip,
    status: row.status,
    createdAt: row.created_at
  };
}

/* --------------------------------------------------------------- 鉴权 */
function currentUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : (req.headers['x-fcx-token'] || '');
  if (!token) return null;
  const session = db.prepare('SELECT * FROM fcx_session WHERE token = ?').get(token);
  if (!session) return null;
  if (new Date(session.expires_at.replace(' ', 'T')).getTime() < Date.now()) {
    db.prepare('DELETE FROM fcx_session WHERE token = ?').run(token);
    return null;
  }
  const user = db.prepare('SELECT * FROM fcx_user WHERE id = ?').get(session.user_id);
  if (!user || user.status !== 1) return null;
  user.token = token;
  return user;
}

function requireUser(ctx) {
  if (!ctx.user) return fail(401, '未登录或登录已过期，请重新登录');
  return null;
}

function requireAdmin(ctx) {
  if (!ctx.user) return fail(401, '未登录或登录已过期，请重新登录');
  if (ctx.user.role !== 'admin') return fail(403, '当前账号无后台管理权限');
  return null;
}

/* --------------------------------------------------------- 图形验证码 */
function buildCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXY3456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[crypto.randomInt(chars.length)];
  const id = crypto.randomBytes(12).toString('hex');

  // 随机干扰线与字符位置，服务端直接生成 SVG，前端以 data URI 显示
  let lines = '';
  for (let i = 0; i < 5; i++) {
    lines += `<path d="M${crypto.randomInt(10, 30)} ${crypto.randomInt(8, 44)} Q ${crypto.randomInt(40, 90)} ${crypto.randomInt(4, 48)} ${crypto.randomInt(100, 130)} ${crypto.randomInt(6, 46)}" stroke="rgba(255,60,78,${(0.18 + Math.random() * 0.2).toFixed(2)})" stroke-width="1.4" fill="none"/>`;
  }
  let glyphs = '';
  for (let i = 0; i < 4; i++) {
    const rotate = crypto.randomInt(-18, 19);
    const y = crypto.randomInt(30, 38);
    const x = 14 + i * 26 + crypto.randomInt(-3, 4);
    const color = ['#ff3c4e', '#ff7a4d', '#e0245e', '#c0392b'][crypto.randomInt(4)];
    glyphs += `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${crypto.randomInt(22, 27)}" font-weight="700" fill="${color}" transform="rotate(${rotate} ${x} ${y})">${code[i]}</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="130" height="52" viewBox="0 0 130 52"><rect width="130" height="52" fill="#fff8f9"/>${lines}${glyphs}</svg>`;
  const image = 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');

  captchaStore.set(id, { code, expires: Date.now() + CAPTCHA_TTL });
  // 顺手清理过期验证码
  for (const [key, val] of captchaStore) if (val.expires < Date.now()) captchaStore.delete(key);
  return { id, image };
}

function checkCaptcha(id, code) {
  const item = captchaStore.get(id);
  if (!item) return '图形验证码已过期，请点击图片刷新';
  if (item.expires < Date.now()) {
    captchaStore.delete(id);
    return '图形验证码已过期，请点击图片刷新';
  }
  if (!code || String(code).toUpperCase() !== item.code.toUpperCase()) return '图形验证码不正确';
  captchaStore.delete(id); // 一次性使用
  return null;
}

/* ------------------------------------------------------------ 首页聚合 */
const BANNERS = [
  { id: 1, title: '夏日热浪歌单上新', subtitle: '24 首盛夏限定 · 一起跳进光里', image: 'images/banners/b1.svg', link: 'discover.html?category=流行' },
  { id: 2, title: '国风新势力专题', subtitle: '一笔江南 一曲长安', image: 'images/banners/b2.svg', link: 'playlist.html?id=3' },
  { id: 3, title: 'AI 猜你喜欢', subtitle: '告诉番茄你的心情，三秒生成歌单', image: 'images/banners/b3.svg', link: 'ai.html' },
  { id: 4, title: '夜跑电子脉冲', subtitle: '120BPM · 跑完最后两公里', image: 'images/banners/b4.svg', link: 'playlist.html?id=4' }
];

const ALL_CATEGORIES = ['流行', '电子', '民谣', '摇滚', '古风', '说唱'];

function categories() {
  const rows = db.prepare('SELECT category AS name, COUNT(*) AS count FROM fcx_song GROUP BY category ORDER BY count DESC').all();
  const map = new Map(rows.map((r) => [r.name, r.count]));
  return ALL_CATEGORIES.map((name) => ({ name, count: map.get(name) || 0 }));
}

function homeData() {
  const daily = db.prepare('SELECT * FROM fcx_song WHERE hot = 1 ORDER BY plays DESC LIMIT 6').all();
  const newest = db.prepare('SELECT * FROM fcx_song ORDER BY id DESC LIMIT 5').all();
  const playlists = db.prepare('SELECT * FROM fcx_playlist ORDER BY plays DESC LIMIT 4').all().map((p) => ({
    id: p.id, name: p.name, cover: p.cover, description: p.description,
    category: p.category, plays: p.plays, creator: p.creator,
    songCount: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist_song WHERE playlist_id = ?').get(p.id).n
  }));
  const rank = db.prepare('SELECT * FROM fcx_song ORDER BY plays DESC LIMIT 6').all().map(songOut);
  return {
    banners: BANNERS,
    categories: categories(),
    dailyRecommend: daily.map(songOut),
    newest: newest.map(songOut),
    playlists,
    ranking: rank,
    stats: {
      songs: db.prepare('SELECT COUNT(*) AS n FROM fcx_song').get().n,
      playlists: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist').get().n,
      users: db.prepare('SELECT COUNT(*) AS n FROM fcx_user').get().n
    }
  };
}

/* --------------------------------------------------------- LLM 智能推荐 */
const MOOD_MAP = [
  { keys: ['难过', '伤心', 'emo', '失恋', '孤单', '孤独', '低落', '哭'], category: '流行', tip: '先让情绪落地，慢一点的歌会更舒服' },
  { keys: ['跑步', '运动', '夜跑', '健身', '燃', '热血', '亢奋'], category: '电子', tip: '跟着 120BPM 的鼓点跑起来' },
  { keys: ['睡觉', '睡前', '失眠', '安静', '放松', '治愈'], category: '民谣', tip: '把音量调小一点，慢慢入睡' },
  { keys: ['累', '疲惫', '加班', '下班', '压力'], category: '民谣', tip: '辛苦一天了，让木吉他把节奏放慢' },
  { keys: ['古风', '国风', '江南', '长安', '江湖'], category: '古风', tip: '琵琶与月色，适合夜里慢慢听' },
  { keys: ['摇滚', '吉他', '乐队', '呐喊', '释放'], category: '摇滚', tip: '把音量开到舒服为止' },
  { keys: ['说唱', 'rap', '节奏', '押韵'], category: '说唱', tip: '跟着韵脚一起数拍子' },
  { keys: ['工作', '学习', '专注', '写作业', '码代码'], category: '电子', tip: '没有歌词的律动更不容易分心' },
  { keys: ['夏天', '阳光', '开心', '快乐', '上班', '通勤'], category: '流行', tip: '明亮一点的旋律，通勤路也会轻快' }
];

function localRecommend(text) {
  const kw = String(text || '');
  const hit = MOOD_MAP.find((m) => m.keys.some((k) => kw.includes(k)));
  const category = hit ? hit.category : '流行';
  const tip = hit ? hit.tip : '这几首的热度都很高，先听听看';

  const sameCat = db.prepare('SELECT * FROM fcx_song WHERE category = ? ORDER BY plays DESC LIMIT 2').all(category);
  const hot = db.prepare('SELECT * FROM fcx_song WHERE category <> ? ORDER BY (likes * 1.0 / 1000) + (plays / 100000.0) DESC LIMIT 2').all(category);
  const songs = sameCat.concat(hot).slice(0, 3);
  const names = songs.map((s) => `《${s.title}》`).join('、');
  const reply = `听你说「${kw.slice(0, 24)}」，我判断你此刻更适合听「${category}」类的歌。${tip}。\n`
    + `为你挑了 ${names}，是按分类匹配度、播放量与收藏数综合排序后选出的 3 首，点开就能直接播。`;
  return { mode: 'local', category, reply, songs: songs.map(songOut) };
}

async function llmRecommend(text) {
  const key = process.env.LLM_API_KEY;
  const base = (process.env.LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/$/, '');
  const model = process.env.LLM_MODEL || 'qwen-plus';
  if (!key) return null;

  const catalog = db.prepare('SELECT id, title, artist, category FROM fcx_song').all();
  const messages = [
    { role: 'system', content: '你是「番茄音乐」App 的智能音乐助手。请根据用户的心情或场景，从给定曲库中挑选 3 首歌，并给出一段不超过 80 字的中文推荐语。只输出 JSON，不要输出多余字符，格式：{"reply":"...","songIds":[1,2,3]}' },
    { role: 'user', content: `曲库：${JSON.stringify(catalog)}\n用户说：${text}` }
  ];
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  const jsonText = content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1);
  const parsed = JSON.parse(jsonText);
  const ids = (parsed.songIds || []).slice(0, 3);
  const songs = db.prepare(`SELECT * FROM fcx_song WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  return { mode: 'llm', category: null, reply: parsed.reply || '', songs: songs.map(songOut), model };
}

/* =================================================================== 路由 */
const routes = [];
function route(method, pattern, handler, opts = {}) {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => {
    keys.push(k);
    return '([^/]+)';
  }) + '$');
  routes.push({ method, regex, keys, handler, ...opts });
}

/* ---------------------------------------------------------- 公共接口 */
route('GET', '/api/home', () => ok(homeData()));

route('GET', '/api/categories', () => ok(categories()));

route('GET', '/api/banners', () => ok(BANNERS));

route('GET', '/api/songs', (ctx) => {
  const { page, size, offset } = pageArgs(ctx.query);
  const category = ctx.query.category || '';
  const sort = ctx.query.sort || 'hot';
  const orderBy = sort === 'new' ? 'id DESC' : sort === 'likes' ? 'likes DESC' : 'plays DESC';
  const where = category ? 'WHERE category = ?' : '';
  const args = category ? [category] : [];
  const total = db.prepare(`SELECT COUNT(*) AS n FROM fcx_song ${where}`).get(...args).n;
  const list = db.prepare(`SELECT * FROM fcx_song ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(...args, size, offset);
  return ok({ total, page, size, list: list.map(songOut) });
});

route('GET', '/api/songs/:id', (ctx) => {
  const song = db.prepare('SELECT * FROM fcx_song WHERE id = ?').get(ctx.params.id);
  if (!song) return fail(404, '歌曲不存在');
  const related = db.prepare('SELECT * FROM fcx_song WHERE category = ? AND id <> ? ORDER BY plays DESC LIMIT 4')
    .all(song.category, song.id);
  const comments = db.prepare('SELECT * FROM fcx_comment WHERE song_id = ? ORDER BY id DESC LIMIT 8').all(song.id);
  let favorited = false;
  let playlistsOfSong = [];
  if (ctx.user) {
    favorited = !!db.prepare('SELECT 1 FROM fcx_favorite WHERE user_id = ? AND song_id = ?').get(ctx.user.id, song.id);
  }
  playlistsOfSong = db.prepare(
    `SELECT p.id, p.name FROM fcx_playlist p
     JOIN fcx_playlist_song ps ON ps.playlist_id = p.id
     WHERE ps.song_id = ? LIMIT 3`
  ).all(song.id);
  return ok({
    ...songOut(song),
    lyric: song.lyric,
    lyricLines: song.lyric.split('\n'),
    favorited,
    comments,
    related: related.map(songOut),
    inPlaylists: playlistsOfSong
  });
});

// 播放计数（列表页/播放页点击时调用）
route('POST', '/api/songs/:id/play', (ctx) => {
  const song = db.prepare('SELECT id FROM fcx_song WHERE id = ?').get(ctx.params.id);
  if (!song) return fail(404, '歌曲不存在');
  db.prepare('UPDATE fcx_song SET plays = plays + 1 WHERE id = ?').run(song.id);
  if (ctx.user) {
    db.prepare('INSERT INTO fcx_history (user_id, song_id, played_at) VALUES (?, ?, ?)').run(ctx.user.id, song.id, now());
  }
  return ok({ id: song.id }, '播放量 +1');
});

route('GET', '/api/playlists', (ctx) => {
  const { page, size, offset } = pageArgs(ctx.query);
  const category = ctx.query.category || '';
  const where = category ? 'WHERE category = ?' : '';
  const args = category ? [category] : [];
  const total = db.prepare(`SELECT COUNT(*) AS n FROM fcx_playlist ${where}`).get(...args).n;
  const rows = db.prepare(`SELECT * FROM fcx_playlist ${where} ORDER BY plays DESC LIMIT ? OFFSET ?`).all(...args, size, offset);
  return ok({
    total, page, size,
    list: rows.map((p) => ({
      id: p.id, name: p.name, cover: p.cover, description: p.description,
      category: p.category, plays: p.plays, creator: p.creator,
      songCount: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist_song WHERE playlist_id = ?').get(p.id).n
    }))
  });
});

route('GET', '/api/playlists/:id', (ctx) => {
  const playlist = db.prepare('SELECT * FROM fcx_playlist WHERE id = ?').get(ctx.params.id);
  if (!playlist) return fail(404, '歌单不存在');
  const songs = db.prepare(
    `SELECT s.* FROM fcx_song s
     JOIN fcx_playlist_song ps ON ps.song_id = s.id
     WHERE ps.playlist_id = ? ORDER BY ps.sort`
  ).all(playlist.id);
  return ok({
    playlist: {
      id: playlist.id, name: playlist.name, cover: playlist.cover, description: playlist.description,
      category: playlist.category, plays: playlist.plays, creator: playlist.creator,
      songCount: songs.length, createdAt: playlist.created_at
    },
    songs: songs.map(songOut)
  });
});

// 搜索：同时命中歌曲与歌单，支持分页
route('GET', '/api/search', (ctx) => {
  const kw = (ctx.query.kw || '').trim();
  const { page, size, offset } = pageArgs(ctx.query);
  if (!kw) return ok({ kw, total: 0, page, size, songs: [], playlists: [], hotWords: hotWords() });
  const like = `%${kw}%`;
  const total = db.prepare('SELECT COUNT(*) AS n FROM fcx_song WHERE title LIKE ? OR artist LIKE ? OR album LIKE ? OR category LIKE ?')
    .get(like, like, like, like).n;
  const songs = db.prepare(
    'SELECT * FROM fcx_song WHERE title LIKE ? OR artist LIKE ? OR album LIKE ? OR category LIKE ? ORDER BY plays DESC LIMIT ? OFFSET ?'
  ).all(like, like, like, like, size, offset);
  const playlists = db.prepare('SELECT * FROM fcx_playlist WHERE name LIKE ? OR description LIKE ? LIMIT 4').all(like, like);
  return ok({
    kw, total, page, size,
    songs: songs.map(songOut),
    playlists: playlists.map((p) => ({ id: p.id, name: p.name, cover: p.cover, description: p.description, songCount: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist_song WHERE playlist_id = ?').get(p.id).n })),
    hotWords: hotWords()
  });
});

function hotWords() {
  return ['晚风告白', '国风', '夜跑', '林晚星', '古风', '电子', '民谣', '通勤'];
}

route('GET', '/api/comments', (ctx) => {
  const songId = toInt(ctx.query.songId, 0);
  if (!songId) return fail(400, '缺少 songId 参数');
  const rows = db.prepare('SELECT * FROM fcx_comment WHERE song_id = ? ORDER BY id DESC LIMIT 20').all(songId);
  return ok({ total: rows.length, list: rows });
});

route('POST', '/api/comments', (ctx) => {
  const guard = requireUser(ctx);
  if (guard) return guard;
  const songId = toInt(ctx.body.songId, 0);
  const content = String(ctx.body.content || '').trim();
  if (!songId) return fail(400, '缺少 songId');
  if (content.length < 2 || content.length > 200) return fail(400, '评论长度需在 2 ~ 200 字之间');
  if (!db.prepare('SELECT 1 FROM fcx_song WHERE id = ?').get(songId)) return fail(404, '歌曲不存在');
  db.prepare('INSERT INTO fcx_comment (song_id, user_id, nickname, content, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(songId, ctx.user.id, ctx.user.nickname, content, now());
  return ok(null, '评论成功');
});

/* ------------------------------------------------------------ 登录注册 */
route('GET', '/api/auth/captcha', () => ok(buildCaptcha()));

route('POST', '/api/auth/register', (ctx) => {
  const username = String(ctx.body.username || '').trim();
  const password = String(ctx.body.password || '');
  const nickname = String(ctx.body.nickname || '').trim() || username;
  const phone = String(ctx.body.phone || '').trim();

  if (!/^[a-zA-Z][a-zA-Z0-9_]{2,17}$/.test(username)) return fail(400, '用户名需以字母开头，3~18 位字母数字下划线');
  if (password.length < 6 || password.length > 20) return fail(400, '密码长度需为 6~20 位');
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) return fail(400, '手机号格式不正确');
  const capErr = checkCaptcha(ctx.body.captchaId, ctx.body.captchaCode);
  if (capErr) return fail(400, capErr);
  if (db.prepare('SELECT 1 FROM fcx_user WHERE username = ?').get(username)) return fail(409, '该用户名已被注册');

  const { salt, hash } = hashPassword(password);
  const avatar = `images/avatars/a${(crypto.randomInt(4) + 1)}.svg`;
  const res = db.prepare(
    'INSERT INTO fcx_user (username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?)'
  ).run(username, hash, salt, nickname, avatar, phone, 'user', now());

  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO fcx_session (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, Number(res.lastInsertRowid), now(), new Date(Date.now() + TOKEN_TTL).toISOString().slice(0, 19).replace('T', ' '));
  const user = db.prepare('SELECT * FROM fcx_user WHERE id = ?').get(Number(res.lastInsertRowid));
  return ok({ token, user: userOut(user) }, '注册成功');
});

route('POST', '/api/auth/login', (ctx) => {
  const username = String(ctx.body.username || '').trim();
  const password = String(ctx.body.password || '');
  if (!username) return fail(400, '请输入用户名');
  if (!password) return fail(400, '请输入密码');

  const useCaptcha = ctx.body.captchaId !== undefined;
  if (useCaptcha) {
    const capErr = checkCaptcha(ctx.body.captchaId, ctx.body.captchaCode);
    if (capErr) return fail(400, capErr);
  }

  const user = db.prepare('SELECT * FROM fcx_user WHERE username = ?').get(username);
  if (!user) return fail(400, '用户名或密码不正确');
  const { hash } = hashPassword(password, user.salt);
  if (hash !== user.password_hash) return fail(400, '用户名或密码不正确');
  if (user.status !== 1) return fail(403, '该账号已被禁用');

  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO fcx_session (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, user.id, now(), new Date(Date.now() + TOKEN_TTL).toISOString().slice(0, 19).replace('T', ' '));
  return ok({ token, user: userOut(user) }, '登录成功');
});

route('POST', '/api/auth/logout', (ctx) => {
  if (ctx.token) db.prepare('DELETE FROM fcx_session WHERE token = ?').run(ctx.token);
  return ok(null, '已退出登录');
});

route('GET', '/api/auth/me', (ctx) => {
  const guard = requireUser(ctx);
  if (guard) return guard;
  const favoriteCount = db.prepare('SELECT COUNT(*) AS n FROM fcx_favorite WHERE user_id = ?').get(ctx.user.id).n;
  const historyCount = db.prepare('SELECT COUNT(*) AS n FROM fcx_history WHERE user_id = ?').get(ctx.user.id).n;
  return ok({ ...userOut(ctx.user), favoriteCount, historyCount });
});

/* ------------------------------------------------------------ 个人中心 */
route('GET', '/api/user/favorites', (ctx) => {
  const guard = requireUser(ctx);
  if (guard) return guard;
  const rows = db.prepare(
    `SELECT s.*, f.created_at AS fav_at FROM fcx_favorite f
     JOIN fcx_song s ON s.id = f.song_id WHERE f.user_id = ? ORDER BY f.id DESC`
  ).all(ctx.user.id);
  return ok({ total: rows.length, list: rows.map(songOut) });
});

route('POST', '/api/user/favorites/:songId', (ctx) => {
  const guard = requireUser(ctx);
  if (guard) return guard;
  const songId = toInt(ctx.params.songId, 0);
  if (!db.prepare('SELECT 1 FROM fcx_song WHERE id = ?').get(songId)) return fail(404, '歌曲不存在');
  const exist = db.prepare('SELECT id FROM fcx_favorite WHERE user_id = ? AND song_id = ?').get(ctx.user.id, songId);
  if (exist) {
    db.prepare('DELETE FROM fcx_favorite WHERE id = ?').run(exist.id);
    db.prepare('UPDATE fcx_song SET likes = MAX(likes - 1, 0) WHERE id = ?').run(songId);
    return ok({ favorited: false }, '已取消收藏');
  }
  db.prepare('INSERT INTO fcx_favorite (user_id, song_id, created_at) VALUES (?, ?, ?)').run(ctx.user.id, songId, now());
  db.prepare('UPDATE fcx_song SET likes = likes + 1 WHERE id = ?').run(songId);
  return ok({ favorited: true }, '收藏成功');
});

route('GET', '/api/user/history', (ctx) => {
  const guard = requireUser(ctx);
  if (guard) return guard;
  const rows = db.prepare(
    `SELECT s.*, MAX(h.played_at) AS played_at FROM fcx_history h
     JOIN fcx_song s ON s.id = h.song_id WHERE h.user_id = ?
     GROUP BY s.id ORDER BY played_at DESC LIMIT 20`
  ).all(ctx.user.id);
  return ok({ total: rows.length, list: rows.map(songOut) });
});

/* ------------------------------------------------------------- AI 推荐 */
route('POST', '/api/ai/recommend', async (ctx) => {
  const text = String(ctx.body.text || '').trim();
  if (!text) return fail(400, '请先描述一下你的心情或场景');
  if (text.length > 120) return fail(400, '描述请控制在 120 字以内');
  const fallback = localRecommend(text);
  try {
    const llm = await llmRecommend(text);
    if (llm && llm.songs.length) {
      return ok({
        ...llm,
        note: `已调用大模型 ${llm.model} 完成意图理解与曲库匹配`
      });
    }
  } catch (err) {
    console.warn('[fcx-ai] 大模型调用失败，降级为本地推荐：', err.message);
    return ok({ ...fallback, note: `大模型调用失败（${err.message}），已降级为本地推荐算法` });
  }
  return ok({ ...fallback, note: '未配置 LLM_API_KEY，当前使用本地标签推荐算法兜底' });
});

/* --------------------------------------------------------- 后台管理接口 */
route('GET', '/api/admin/stat/overview', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;

  const cards = {
    songs: db.prepare('SELECT COUNT(*) AS n FROM fcx_song').get().n,
    playlists: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist').get().n,
    users: db.prepare('SELECT COUNT(*) AS n FROM fcx_user').get().n,
    comments: db.prepare('SELECT COUNT(*) AS n FROM fcx_comment').get().n,
    plays: db.prepare('SELECT COALESCE(SUM(plays), 0) AS n FROM fcx_song').get().n,
    favorites: db.prepare('SELECT COUNT(*) AS n FROM fcx_favorite').get().n
  };

  const categoryDist = db.prepare('SELECT category AS name, COUNT(*) AS value FROM fcx_song GROUP BY category ORDER BY value DESC').all();

  // 近 7 天播放趋势：以今天为终点向前取 7 天，逐日统计播放记录条数
  const days = [];
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86400000);
    days.push(dateOnly(d));
  }
  const rows = db.prepare("SELECT date(played_at) AS d, COUNT(*) AS n FROM fcx_history GROUP BY date(played_at)").all();
  const map = new Map(rows.map((r) => [r.d, r.n]));
  const trend7d = { dates: days, values: days.map((d) => map.get(d) || 0) };

  const topSongs = db.prepare('SELECT title, plays FROM fcx_song ORDER BY plays DESC LIMIT 5').all()
    .map((r) => ({ name: r.title, value: r.plays }));

  const userRoles = db.prepare("SELECT CASE WHEN role = 'admin' THEN '管理员' ELSE '普通用户' END AS name, COUNT(*) AS value FROM fcx_user GROUP BY role").all();

  const latestSongs = db.prepare('SELECT * FROM fcx_song ORDER BY id DESC LIMIT 5').all().map(songOut);
  return ok({ cards, categoryDist, trend7d, topSongs, userRoles, latestSongs });
});

/* 通用分页列表构造器 */
function listPager({ sql, countSql, args, query, mapper }) {
  const { page, size, offset } = pageArgs(query);
  const total = db.prepare(countSql).get(...args).n;
  const rows = db.prepare(`${sql} LIMIT ? OFFSET ?`).all(...args, size, offset);
  return { total, page, size, list: rows.map(mapper) };
}

/* ---- 歌曲 ---- */
route('GET', '/api/admin/songs', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const kw = (ctx.query.kw || '').trim();
  const category = (ctx.query.category || '').trim();
  const conds = [];
  const args = [];
  if (kw) { conds.push('(title LIKE ? OR artist LIKE ? OR album LIKE ?)'); const l = `%${kw}%`; args.push(l, l, l); }
  if (category) { conds.push('category = ?'); args.push(category); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  return ok(listPager({
    sql: `SELECT * FROM fcx_song ${where} ORDER BY id DESC`,
    countSql: `SELECT COUNT(*) AS n FROM fcx_song ${where}`,
    args, query: ctx.query, mapper: songOut
  }));
});

function songPayload(body) {
  const title = String(body.title || '').trim();
  const artist = String(body.artist || '').trim();
  const category = String(body.category || '').trim();
  const duration = toInt(body.duration, 0);
  if (!title) return { error: '歌曲名称不能为空' };
  if (!artist) return { error: '歌手不能为空' };
  if (!category) return { error: '请选择分类' };
  if (duration <= 0) return { error: '时长需为正整数（秒）' };
  return {
    value: {
      title, artist, category, duration,
      album: String(body.album || '').trim() || '单曲',
      cover: String(body.cover || '').trim() || 'images/covers/c01.svg',
      audio: String(body.audio || '').trim() || 'audio/t01.wav',
      likes: Math.max(0, toInt(body.likes, 0)),
      plays: Math.max(0, toInt(body.plays, 0)),
      hot: body.hot ? 1 : 0,
      lyric: String(body.lyric || '').trim()
    }
  };
}

route('POST', '/api/admin/songs', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const parsed = songPayload(ctx.body);
  if (parsed.error) return fail(400, parsed.error);
  const v = parsed.value;
  const res = db.prepare(
    `INSERT INTO fcx_song (title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(v.title, v.artist, v.album, v.category, v.cover, v.audio, v.duration, v.plays, v.likes, v.hot, v.lyric, now());
  return ok(songOut(db.prepare('SELECT * FROM fcx_song WHERE id = ?').get(Number(res.lastInsertRowid))), '新增成功');
});

route('PUT', '/api/admin/songs/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  if (!db.prepare('SELECT 1 FROM fcx_song WHERE id = ?').get(id)) return fail(404, '歌曲不存在');
  const parsed = songPayload(ctx.body);
  if (parsed.error) return fail(400, parsed.error);
  const v = parsed.value;
  db.prepare(
    `UPDATE fcx_song SET title = ?, artist = ?, album = ?, category = ?, cover = ?, audio = ?,
     duration = ?, plays = ?, likes = ?, hot = ?, lyric = ? WHERE id = ?`
  ).run(v.title, v.artist, v.album, v.category, v.cover, v.audio, v.duration, v.plays, v.likes, v.hot, v.lyric, id);
  return ok(songOut(db.prepare('SELECT * FROM fcx_song WHERE id = ?').get(id)), '修改成功');
});

route('DELETE', '/api/admin/songs/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  if (!db.prepare('SELECT 1 FROM fcx_song WHERE id = ?').get(id)) return fail(404, '歌曲不存在');
  db.prepare('DELETE FROM fcx_song WHERE id = ?').run(id);
  return ok({ id }, '删除成功');
});

/* ---- 歌单 ---- */
route('GET', '/api/admin/playlists', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const kw = (ctx.query.kw || '').trim();
  const conds = [];
  const args = [];
  if (kw) { conds.push('(name LIKE ? OR description LIKE ? OR creator LIKE ?)'); const l = `%${kw}%`; args.push(l, l, l); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const data = listPager({
    sql: `SELECT * FROM fcx_playlist ${where} ORDER BY id DESC`,
    countSql: `SELECT COUNT(*) AS n FROM fcx_playlist ${where}`,
    args, query: ctx.query,
    mapper: (p) => ({
      id: p.id, name: p.name, cover: p.cover, description: p.description, category: p.category,
      plays: p.plays, creator: p.creator, createdAt: p.created_at,
      songCount: db.prepare('SELECT COUNT(*) AS n FROM fcx_playlist_song WHERE playlist_id = ?').get(p.id).n
    })
  });
  return ok(data);
});

function playlistPayload(body) {
  const name = String(body.name || '').trim();
  if (!name) return { error: '歌单名称不能为空' };
  return {
    value: {
      name,
      category: String(body.category || '').trim() || '流行',
      cover: String(body.cover || '').trim() || 'images/covers/c01.svg',
      description: String(body.description || '').trim(),
      creator: String(body.creator || '').trim() || '番茄编辑部',
      plays: Math.max(0, toInt(body.plays, 0))
    }
  };
}

route('POST', '/api/admin/playlists', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const parsed = playlistPayload(ctx.body);
  if (parsed.error) return fail(400, parsed.error);
  const v = parsed.value;
  const res = db.prepare(
    'INSERT INTO fcx_playlist (name, cover, description, category, plays, creator, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(v.name, v.cover, v.description, v.category, v.plays, v.creator, now());
  return ok({ id: Number(res.lastInsertRowid) }, '新增成功');
});

route('PUT', '/api/admin/playlists/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  if (!db.prepare('SELECT 1 FROM fcx_playlist WHERE id = ?').get(id)) return fail(404, '歌单不存在');
  const parsed = playlistPayload(ctx.body);
  if (parsed.error) return fail(400, parsed.error);
  const v = parsed.value;
  db.prepare('UPDATE fcx_playlist SET name = ?, cover = ?, description = ?, category = ?, plays = ?, creator = ? WHERE id = ?')
    .run(v.name, v.cover, v.description, v.category, v.plays, v.creator, id);
  return ok({ id }, '修改成功');
});

route('DELETE', '/api/admin/playlists/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  if (!db.prepare('SELECT 1 FROM fcx_playlist WHERE id = ?').get(id)) return fail(404, '歌单不存在');
  db.prepare('DELETE FROM fcx_playlist WHERE id = ?').run(id);
  return ok({ id }, '删除成功');
});

/* ---- 用户 ---- */
route('GET', '/api/admin/users', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const kw = (ctx.query.kw || '').trim();
  const conds = [];
  const args = [];
  if (kw) { conds.push('(username LIKE ? OR nickname LIKE ? OR phone LIKE ?)'); const l = `%${kw}%`; args.push(l, l, l); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  return ok(listPager({
    sql: `SELECT * FROM fcx_user ${where} ORDER BY id DESC`,
    countSql: `SELECT COUNT(*) AS n FROM fcx_user ${where}`,
    args, query: ctx.query, mapper: userOut
  }));
});

route('POST', '/api/admin/users', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const username = String(ctx.body.username || '').trim();
  const password = String(ctx.body.password || '');
  if (!/^[a-zA-Z][a-zA-Z0-9_]{2,17}$/.test(username)) return fail(400, '用户名需以字母开头，3~18 位字母数字下划线');
  if (password.length < 6) return fail(400, '密码至少 6 位');
  if (db.prepare('SELECT 1 FROM fcx_user WHERE username = ?').get(username)) return fail(409, '该用户名已存在');
  const { salt, hash } = hashPassword(password);
  const res = db.prepare(
    'INSERT INTO fcx_user (username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(username, hash, salt, String(ctx.body.nickname || username).trim(),
    String(ctx.body.avatar || 'images/avatars/a1.svg'), String(ctx.body.phone || '').trim(),
    ctx.body.role === 'admin' ? 'admin' : 'user', ctx.body.vip ? 1 : 0, ctx.body.status === 0 ? 0 : 1, now());
  return ok(userOut(db.prepare('SELECT * FROM fcx_user WHERE id = ?').get(Number(res.lastInsertRowid))), '新增成功');
});

route('PUT', '/api/admin/users/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  const user = db.prepare('SELECT * FROM fcx_user WHERE id = ?').get(id);
  if (!user) return fail(404, '用户不存在');
  const nickname = String(ctx.body.nickname || user.nickname).trim();
  const phone = String(ctx.body.phone !== undefined ? ctx.body.phone : user.phone).trim();
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) return fail(400, '手机号格式不正确');
  const role = ctx.body.role === 'admin' ? 'admin' : 'user';
  const vip = ctx.body.vip ? 1 : 0;
  const status = ctx.body.status === 0 ? 0 : 1;
  db.prepare('UPDATE fcx_user SET nickname = ?, phone = ?, role = ?, vip = ?, status = ? WHERE id = ?')
    .run(nickname, phone, role, vip, status, id);
  return ok(userOut(db.prepare('SELECT * FROM fcx_user WHERE id = ?').get(id)), '修改成功');
});

route('DELETE', '/api/admin/users/:id', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const id = toInt(ctx.params.id, 0);
  if (id === ctx.user.id) return fail(400, '不能删除当前登录的管理员账号');
  if (!db.prepare('SELECT 1 FROM fcx_user WHERE id = ?').get(id)) return fail(404, '用户不存在');
  db.prepare('DELETE FROM fcx_user WHERE id = ?').run(id);
  return ok({ id }, '删除成功');
});

/* ---- 评论（第四个实体，供后台只读巡查） ---- */
route('GET', '/api/admin/comments', (ctx) => {
  const guard = requireAdmin(ctx);
  if (guard) return guard;
  const kw = (ctx.query.kw || '').trim();
  const where = kw ? 'WHERE (c.content LIKE ? OR c.nickname LIKE ?)' : '';
  const args = kw ? [`%${kw}%`, `%${kw}%`] : [];
  return ok(listPager({
    sql: `SELECT c.*, s.title AS song_title FROM fcx_comment c LEFT JOIN fcx_song s ON s.id = c.song_id ${where} ORDER BY c.id DESC`,
    countSql: `SELECT COUNT(*) AS n FROM fcx_comment c ${where}`,
    args, query: ctx.query,
    mapper: (c) => ({ id: c.id, songId: c.song_id, songTitle: c.song_title, nickname: c.nickname, content: c.content, createdAt: c.created_at })
  }));
});

/* --------------------------------------------------------------- 分发 */
async function handle(req, res, url) {
  const pathname = url.pathname;
  const method = req.method.toUpperCase();
  const token = (req.headers.authorization || '').startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : (req.headers['x-fcx-token'] || '');

  let matched = null;
  let methodMismatch = false;
  for (const r of routes) {
    const m = r.regex.exec(pathname);
    if (!m) continue;
    if (r.method !== method) { methodMismatch = true; continue; }
    const params = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    matched = { route: r, params };
    break;
  }
  if (!matched) {
    if (methodMismatch) return fail(405, `接口 ${pathname} 不支持 ${method} 方法`);
    return fail(404, `接口不存在：${method} ${pathname}`);
  }

  const ctx = {
    req, params: matched.params, method,
    token,
    user: currentUser(req),
    query: Object.fromEntries(url.searchParams.entries()),
    body: req.body || {}
  };
  try {
    const result = await matched.route.handler(ctx);
    return result;
  } catch (err) {
    console.error('[fcx-api] 处理失败', pathname, err);
    return fail(500, `服务器内部错误：${err.message}`);
  }
}

module.exports = { handle, routes, fmtDuration, PROJECT_ROOT, BANNERS };
