/**
 * 番茄音乐 · 数据库初始化与种子数据
 * 文件：backend/db.js        作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：使用 Node.js 内置的 node:sqlite（Node >= 22.5）真实落盘 SQLite 数据库，
 *       不依赖任何第三方 npm 包；表名统一以 fcx_ 开头（冯玺成拼音首字母）。
 */
'use strict';

const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'tomato.db');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/* ------------------------------------------------------------------ 建表 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS fcx_user (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  salt          TEXT    NOT NULL,
  nickname      TEXT    NOT NULL,
  avatar        TEXT    NOT NULL DEFAULT 'images/avatars/a1.svg',
  phone         TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'user',
  vip           INTEGER NOT NULL DEFAULT 0,
  status        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS fcx_song (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  artist     TEXT    NOT NULL,
  album      TEXT    NOT NULL DEFAULT '',
  category   TEXT    NOT NULL,
  cover      TEXT    NOT NULL,
  audio      TEXT    NOT NULL,
  duration   INTEGER NOT NULL,
  plays      INTEGER NOT NULL DEFAULT 0,
  likes      INTEGER NOT NULL DEFAULT 0,
  hot        INTEGER NOT NULL DEFAULT 0,
  lyric      TEXT    NOT NULL DEFAULT '',
  created_at TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS fcx_playlist (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  cover       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  category    TEXT    NOT NULL,
  plays       INTEGER NOT NULL DEFAULT 0,
  creator     TEXT    NOT NULL DEFAULT '番茄音乐',
  created_at  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS fcx_playlist_song (
  playlist_id INTEGER NOT NULL REFERENCES fcx_playlist(id) ON DELETE CASCADE,
  song_id     INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  sort        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (playlist_id, song_id)
);

CREATE TABLE IF NOT EXISTS fcx_favorite (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  UNIQUE (user_id, song_id)
);

CREATE TABLE IF NOT EXISTS fcx_history (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id   INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  played_at TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS fcx_comment (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES fcx_user(id) ON DELETE SET NULL,
  nickname   TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  created_at TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS fcx_session (
  token      TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
);
`;
db.exec(SCHEMA);

/* ------------------------------------------------------------ 密码加密 */
// 高阶功能：密码使用 scrypt + 随机盐做单向加密存储，数据库里看不到明文
function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(12).toString('hex');
  const hash = crypto.scryptSync(password, useSalt, 32).toString('hex');
  return { salt: useSalt, hash };
}

/* ------------------------------------------------------------ 种子数据 */
const NOW = '2026-12-07 09:00:00';

const SONGS = [
  {
    title: '晚风告白', artist: '林晚星', album: '晚风来信', category: '流行',
    cover: 'images/covers/c01.svg', audio: 'audio/t01.wav', duration: 222, plays: 1284600, likes: 8621, hot: 1,
    lyric: `晚风把心事吹成了信笺\n我数着路灯一盏一盏\n你从街角走来的时候\n整条街忽然安静了一点\n\n如果告白要等一个季节\n我选夏天最热的夜晚\n把喜欢说得轻一点\n别惊动我们之间的分寸感\n\n就让晚风替我说一遍`
  },
  {
    title: '城市夜行', artist: '陆恪', album: '城市底片', category: '电子',
    cover: 'images/covers/c02.svg', audio: 'audio/t02.wav', duration: 245, plays: 986300, likes: 6210, hot: 1,
    lyric: `霓虹在玻璃上流动\n我在城市的血管里穿行\n耳机里低频在震动\n把疲惫调成了静音\n\n红绿灯数着秒钟\n高架桥把我举向天空\n没有人知道我的姓名\n这一刻我是自己的英雄\n\n夜行 夜行 到天亮为止`
  },
  {
    title: '盛夏光年', artist: '陈屿', album: '光年之外', category: '流行',
    cover: 'images/covers/c03.svg', audio: 'audio/t03.wav', duration: 208, plays: 1562900, likes: 12034, hot: 1,
    lyric: `蝉声把夏天拉得很长\n单车铃响过整条小巷\n汽水瓶盖落在草地上\n谁的名字被写进旧墙\n\n我们说要去看更远的地方\n把年少的倔强装进行囊\n多年以后回头望\n原来的盛夏一直亮着光\n\n那是我们的光年`
  },
  {
    title: '山海之间', artist: '苏野', album: '山谷回声', category: '民谣',
    cover: 'images/covers/c04.svg', audio: 'audio/t04.wav', duration: 271, plays: 742100, likes: 5310, hot: 0,
    lyric: `我背着吉他走过山脊\n风把云吹成一条小溪\n山那边的海还在远处呼吸\n木屋的灯亮了一整夜\n\n有人问我要去哪一座城\n我说去有海的地方等春天\n山海之间 我不赶时间\n把剩下的歌都唱给风听`
  },
  {
    title: '星轨', artist: '江辰', album: '轨道', category: '摇滚',
    cover: 'images/covers/c05.svg', audio: 'audio/t05.wav', duration: 236, plays: 613400, likes: 4188, hot: 0,
    lyric: `鼓点砸开沉默的墙\n电流顺着指尖往上淌\n我们沿着星轨奔跑\n把噪音唱成理想\n\n不需要谁给方向\n自己的影子就是航向\n烧到发烫的晚上\n才算真正活过一场\n\n星轨 在头顶炸开`
  },
  {
    title: '旧巷子', artist: '顾一舟', album: '巷口', category: '民谣',
    cover: 'images/covers/c06.svg', audio: 'audio/t06.wav', duration: 252, plays: 528900, likes: 3902, hot: 0,
    lyric: `青石板还留着昨夜的雨\n卖豆花的三轮车摇过巷子\n奶奶在门口择一把青菜\n光从瓦缝落成一地碎金子\n\n旧巷子 慢日子\n我把童年丢在转角的位置\n等我攒够了远行的故事\n再回来把它重新捡起`
  },
  {
    title: '春不晚', artist: '沈知意', album: '春信', category: '古风',
    cover: 'images/covers/c07.svg', audio: 'audio/t07.wav', duration: 230, plays: 1103500, likes: 9930, hot: 1,
    lyric: `一纸春信落在窗前\n墨色未干 风已翻篇\n你说江南的花开得慢\n我便把归期写成四月天\n\n琵琶转 檐铃响\n旧时月色照进新窗\n春不晚 人未散\n我在桥头等一叶归帆`
  },
  {
    title: '电子萤火', artist: 'NEO', album: '霓虹样本', category: '电子',
    cover: 'images/covers/c08.svg', audio: 'audio/t08.wav', duration: 200, plays: 452700, likes: 3122, hot: 0,
    lyric: `把心跳采样成鼓点\n让萤火在屏幕里繁衍\n我们是被数据标记的夏天\n在比特流里闪闪发光\n\n关掉灯 让颜色更亮\n低频穿过胸腔\n电子萤火 一明一暗\n照着还没睡的城市边缘`
  },
  {
    title: '雨落长安', artist: '白露', album: '长安雨', category: '古风',
    cover: 'images/covers/c09.svg', audio: 'audio/t01.wav', duration: 258, plays: 883200, likes: 7104, hot: 1,
    lyric: `雨落长安 一夜千灯\n钟楼影子被风吹得轻轻\n我把酒温了又温\n等一个不会来的人\n\n青石板上脚步声远去\n戏台唱到第几折戏\n长安的雨不识愁滋味\n只顾落下 打湿我的衣`
  },
  {
    title: '逆光飞行', artist: '何亦然', album: '逆风', category: '摇滚',
    cover: 'images/covers/c10.svg', audio: 'audio/t02.wav', duration: 224, plays: 396100, likes: 2874, hot: 0,
    lyric: `我把影子留在原地\n向着太阳逆光飞行\n风撕开云的声音\n像在喊我的姓名\n\n也许会摔得彻底\n也许会被嘲笑得彻底\n可天空这么大一片\n总有一寸属于我的痕迹\n\n逆光 也要飞`
  },
  {
    title: '蓝色潮汐', artist: '温禾', album: '深海', category: '流行',
    cover: 'images/covers/c11.svg', audio: 'audio/t03.wav', duration: 242, plays: 671800, likes: 5540, hot: 0,
    lyric: `潮水漫过脚踝的温度\n像你说过最温柔的话\n贝壳里藏着海的呼吸\n我把它贴到耳边听你\n\n蓝色潮汐 一次一次\n把想你的话推回岸上\n如果海能够替我拥抱你\n我就不必再学会遗忘`
  },
  {
    title: '凌晨四点', artist: '雾岛', album: '不眠', category: '说唱',
    cover: 'images/covers/c12.svg', audio: 'audio/t04.wav', duration: 192, plays: 288400, likes: 1986, hot: 0,
    lyric: `凌晨四点 城市打烊\n只剩便利店的灯在发光\n耳机里循环三段verse\n把心事压成一排韵脚\n\n没人懂也没关系\n我在写我自己的传记\n天快亮了 收好笔\n把一夜的倔强装进背包里`
  }
];

const PLAYLISTS = [
  { name: '深夜情绪电台', cover: 'images/covers/c02.svg', category: '流行', plays: 682400, creator: '番茄编辑部', description: '凌晨两点的城市，需要一点安静的声音陪着你。' },
  { name: '通勤路上的轻快旋律', cover: 'images/covers/c03.svg', category: '流行', plays: 512300, creator: '番茄编辑部', description: '地铁、公交与耳机，一段好心情从上车开始。' },
  { name: '国风新势力', cover: 'images/covers/c07.svg', category: '古风', plays: 438900, creator: '番茄编辑部', description: '一笔江南，一曲长安，新国风正在流行。' },
  { name: '夜跑电子脉冲', cover: 'images/covers/c08.svg', category: '电子', plays: 356700, creator: '番茄编辑部', description: '120 BPM 的低频，陪你跑完最后两公里。' },
  { name: '独处时光', cover: 'images/covers/c06.svg', category: '民谣', plays: 298100, creator: '番茄编辑部', description: '一个人也很好，木吉他和一杯热茶。' },
  { name: '华语新歌速递', cover: 'images/covers/c01.svg', category: '流行', plays: 921600, creator: '番茄编辑部', description: '本周新鲜上线的华语新歌，第一时间听见。' }
];

const PLAYLIST_SONGS = [
  [1, 6, 11, 2, 3],
  [3, 8, 12, 1],
  [7, 9, 4],
  [2, 8, 5],
  [4, 6, 11],
  [1, 3, 7, 9, 11]
];

const COMMENTS = [
  { song: 1, nickname: '番茄小丸子', content: '晚上听这首歌，路灯都变得温柔了。' },
  { song: 1, nickname: '夜行列车', content: '副歌那一下真的顶到了，循环一小时。' },
  { song: 3, nickname: '夏天的风', content: '毕业那年单曲循环的就是这首。' },
  { song: 7, nickname: '江南客', content: '琵琶一起，整个人就安静下来了。' },
  { song: 9, nickname: '长安旧梦', content: '长安的雨，唱到我心里去了。' },
  { song: 3, nickname: '木吉他小陆', content: '前奏一响，整个夏天都回来了。' },
  { song: 4, nickname: '听雨的猫', content: '民谣就是适合一个人慢慢听。' },
  { song: 5, nickname: '深夜播放器', content: '鼓点很扎实，开车时听很带感。' },
  { song: 8, nickname: '九零后番茄', content: '电子萤火这个名字起得太好了。' }
];

function pad(num) { return num < 10 ? `0${num}` : `${num}`; }

function seed() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM fcx_song').get().n;
  if (count > 0) return;

  // 用户：管理员 + 测试用户（密码统一 123456，scrypt 加密存储）
  const users = [
    { username: 'admin', nickname: '番茄管理员', role: 'admin', vip: 1, avatar: 'images/avatars/a1.svg', phone: '13800000000' },
    { username: 'fengxicheng', nickname: '番茄小冯', role: 'user', vip: 1, avatar: 'images/avatars/a2.svg', phone: '13900001111' },
    { username: 'musicfan', nickname: '爱听歌的番茄', role: 'user', vip: 0, avatar: 'images/avatars/a3.svg', phone: '13700002222' },
    { username: 'nightowl', nickname: '夜行动物', role: 'user', vip: 0, avatar: 'images/avatars/a4.svg', phone: '13600003333' },
    { username: 'guitarlu', nickname: '木吉他小陆', role: 'user', vip: 0, avatar: 'images/avatars/a1.svg', phone: '13500004444' },
    { username: 'tomato91', nickname: '九零后番茄', role: 'user', vip: 1, avatar: 'images/avatars/a2.svg', phone: '13400005555' },
    { username: 'rainkid', nickname: '听雨的猫', role: 'user', vip: 0, avatar: 'images/avatars/a3.svg', phone: '13300006666' },
    { username: 'pmplayer', nickname: '深夜播放器', role: 'user', vip: 0, avatar: 'images/avatars/a4.svg', phone: '13200007777' }
  ];
  const insUser = db.prepare(
    'INSERT INTO fcx_user (username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)'
  );
  const userIds = {};
  users.forEach((u, i) => {
    const { salt, hash } = hashPassword('123456');
    const res = insUser.run(u.username, hash, salt, u.nickname, u.avatar, u.phone, u.role, u.vip, `2026-02-${pad(20 + i)} 10:00:00`);
    userIds[u.username] = Number(res.lastInsertRowid);
  });

  // 歌曲
  const insSong = db.prepare(
    `INSERT INTO fcx_song (title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  SONGS.forEach((s, i) => {
    insSong.run(s.title, s.artist, s.album, s.category, s.cover, s.audio, s.duration,
      s.plays, s.likes, s.hot, s.lyric, `2026-02-${pad(21 + (i % 8))} 12:00:00`);
  });

  // 歌单 + 歌单歌曲关联
  const insPlaylist = db.prepare(
    'INSERT INTO fcx_playlist (name, cover, description, category, plays, creator, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insPs = db.prepare('INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (?, ?, ?)');
  PLAYLISTS.forEach((p, i) => {
    const res = insPlaylist.run(p.name, p.cover, p.description, p.category, p.plays, p.creator, `2026-02-${pad(22 + i)} 08:30:00`);
    const pid = Number(res.lastInsertRowid);
    (PLAYLIST_SONGS[i] || []).forEach((sid, k) => insPs.run(pid, sid, k));
  });

  // 评论
  const insComment = db.prepare('INSERT INTO fcx_comment (song_id, user_id, nickname, content, created_at) VALUES (?, ?, ?, ?, ?)');
  COMMENTS.forEach((c, i) => {
    insComment.run(c.song, null, c.nickname, c.content, `2026-03-0${(i % 4) + 1} 20:1${i}:00`);
  });

  // 收藏 / 播放历史（用于前台个人中心与后台统计）
  const insFav = db.prepare('INSERT INTO fcx_favorite (user_id, song_id, created_at) VALUES (?, ?, ?)');
  const insHis = db.prepare('INSERT INTO fcx_history (user_id, song_id, played_at) VALUES (?, ?, ?)');
  const demoUser = userIds['fengxicheng'];
  [1, 3, 7, 9].forEach((sid, i) => insFav.run(demoUser, sid, `2026-03-0${i + 1} 21:00:00`));
  // 其它用户也收藏一些歌曲，保证 fcx_favorite 的测试数据足够（≥8 条）
  [2, 5, 8, 10].forEach((sid, i) => insFav.run(userIds['musicfan'], sid, `2026-03-0${i + 1} 19:30:00`));
  [3, 6, 11, 12].forEach((sid, i) => insFav.run(userIds['nightowl'], sid, `2026-03-0${i + 1} 22:10:00`));

  // 播放历史按「相对今天」生成，保证后台「近 7 天播放趋势」图表一开始就有数据
  const hisSongs = [3, 1, 11, 7, 2, 9, 5, 8, 4, 12, 6, 10];
  const dayOffsets = [6, 6, 6, 5, 5, 5, 5, 4, 4, 3, 3, 3, 3, 3, 2, 2, 1, 1, 1, 1, 0, 0];
  dayOffsets.forEach((offset, i) => {
    const when = new Date(Date.now() - offset * 86400000);
    const stamp = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ` +
      `${pad(8 + (i % 12))}:${pad((i * 7) % 60)}:00`;
    insHis.run(demoUser, hisSongs[i % hisSongs.length], stamp);
  });

  console.log('[fcx-db] 种子数据写入完成：用户 %d / 歌曲 %d / 歌单 %d / 评论 %d',
    users.length, SONGS.length, PLAYLISTS.length, COMMENTS.length);
}

seed();

module.exports = { db, hashPassword, DB_FILE, DB_DIR };
