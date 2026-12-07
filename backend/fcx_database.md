# 数据库文档（Database Specification）

> 项目：番茄音乐（Tomato Music）　作者：冯玺成　学号：24001010403
> 课程：《高级网页设计I》三级项目　后端路径：**A（真实后端 + 真实数据库）**
> 数据库：**SQLite 3**（文件：`backend/data/tomato.db`）　更新时间：2026-12-07

---

## 1. 概述

- 使用 Node.js 内置 `node:sqlite`（`DatabaseSync`，同步 API），无第三方依赖。
- 开启 `PRAGMA journal_mode = WAL`（提升并发读写）与 `PRAGMA foreign_keys = ON`（外键约束生效）。
- 共 **8 张表**，表名统一以 `fcx_`（冯玺成拼音首字母）开头。
- 密码使用 **scrypt + 16 字节随机盐** 哈希存储（`password_hash` 为 32 字节 hex，`salt` 为 24 位 hex），不存明文。
- 首次启动自动建表并写入种子数据；`node backend/reset-db.js` 可一键重建；`node backend/export-sql.js` 可导出 SQL 与 JSON。

### 1.1 表关系（ER 概要）

```
fcx_user 1 ──── n fcx_favorite n ──── 1 fcx_song
fcx_user 1 ──── n fcx_history  n ──── 1 fcx_song
fcx_user 1 ──── n fcx_session
fcx_user 1 ──── n fcx_comment  n ──── 1 fcx_song
fcx_playlist 1 ── n fcx_playlist_song n ── 1 fcx_song   （多对多）
```

| 表 | 说明 | 关联 |
| --- | --- | --- |
| `fcx_user` | 用户（前台 + 管理员） | 主表 |
| `fcx_song` | 歌曲（主数据，驱动列表页与详情页） | 主表 |
| `fcx_playlist` | 歌单 | 主表 |
| `fcx_playlist_song` | 歌单-歌曲关联（多对多） | → playlist / song |
| `fcx_favorite` | 用户收藏（唯一约束防重复） | → user / song |
| `fcx_history` | 播放历史（后台趋势图数据源） | → user / song |
| `fcx_comment` | 评论 | → song（可选 user） |
| `fcx_session` | 登录会话（token） | → user |

---

## 2. 建表 SQL（按执行顺序）

> 完整可执行文件见同目录 `24001010403-冯玺成.sql`（含全部测试数据的 INSERT 语句）。
> 执行方式：`sqlite3 tomato.db < 24001010403-冯玺成.sql`

```sql
PRAGMA foreign_keys = ON;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS fcx_user (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,          -- 登录名，字母开头 3~18 位
  password_hash TEXT    NOT NULL,                 -- scrypt 哈希（hex，32 字节）
  salt          TEXT    NOT NULL,                 -- 随机盐（hex，12 字节）
  nickname      TEXT    NOT NULL,                 -- 昵称
  avatar        TEXT    NOT NULL DEFAULT 'images/avatars/a1.svg',
  phone         TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'user',  -- user / admin
  vip           INTEGER NOT NULL DEFAULT 0,       -- 0 否 / 1 是
  status        INTEGER NOT NULL DEFAULT 1,       -- 1 正常 / 0 禁用
  created_at    TEXT    NOT NULL
);

-- 2. 歌曲表（主数据）
CREATE TABLE IF NOT EXISTS fcx_song (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,                    -- 歌名
  artist     TEXT    NOT NULL,                    -- 歌手
  album      TEXT    NOT NULL DEFAULT '',         -- 专辑
  category   TEXT    NOT NULL,                    -- 分类：流行/电子/民谣/摇滚/古风/说唱
  cover      TEXT    NOT NULL,                    -- 封面相对路径
  audio      TEXT    NOT NULL,                    -- 音频相对路径
  duration   INTEGER NOT NULL,                    -- 时长（秒）
  plays      INTEGER NOT NULL DEFAULT 0,          -- 播放量
  likes      INTEGER NOT NULL DEFAULT 0,          -- 收藏数
  hot        INTEGER NOT NULL DEFAULT 0,          -- 是否首页推荐
  lyric      TEXT    NOT NULL DEFAULT '',         -- 歌词，\n 分隔
  created_at TEXT    NOT NULL
);

-- 3. 歌单表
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

-- 4. 歌单歌曲关联表（多对多，sort 控制顺序）
CREATE TABLE IF NOT EXISTS fcx_playlist_song (
  playlist_id INTEGER NOT NULL REFERENCES fcx_playlist(id) ON DELETE CASCADE,
  song_id     INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  sort        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (playlist_id, song_id)
);

-- 5. 收藏表（同一用户对同一歌曲只能收藏一次）
CREATE TABLE IF NOT EXISTS fcx_favorite (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  UNIQUE (user_id, song_id)
);

-- 6. 播放历史表（后台「近 7 天播放趋势」数据源）
CREATE TABLE IF NOT EXISTS fcx_history (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id   INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  played_at TEXT    NOT NULL
);

-- 7. 评论表
CREATE TABLE IF NOT EXISTS fcx_comment (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES fcx_user(id) ON DELETE SET NULL,
  nickname   TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  created_at TEXT    NOT NULL
);

-- 8. 会话表（token 登录态）
CREATE TABLE IF NOT EXISTS fcx_session (
  token      TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
);

-- 常用索引
CREATE INDEX IF NOT EXISTS idx_fcx_song_category ON fcx_song(category);
CREATE INDEX IF NOT EXISTS idx_fcx_history_time  ON fcx_history(played_at);
CREATE INDEX IF NOT EXISTS idx_fcx_comment_song  ON fcx_comment(song_id);
CREATE INDEX IF NOT EXISTS idx_fcx_favorite_user ON fcx_favorite(user_id);
```

---

## 3. 测试数据

> 密码统一为 `123456`，入库时经 scrypt 加盐哈希，下表只展示用户名与业务字段。
> 时间字段均为「相对首次启动时间」生成，保证后台「近 7 天播放趋势」一开始就有数据。

### 3.1 用户表 `fcx_user`（8 条）

| id | username | nickname | phone | role | vip | status | created_at |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | admin | 番茄管理员 | 13800000000 | admin | 1 | 1 | 2026-02-20 10:00:00 |
| 2 | fengxicheng | 番茄小冯 | 13900001111 | user | 1 | 1 | 2026-02-21 10:00:00 |
| 3 | musicfan | 爱听歌的番茄 | 13700002222 | user | 0 | 1 | 2026-02-22 10:00:00 |
| 4 | nightowl | 夜行动物 | 13600003333 | user | 0 | 1 | 2026-02-23 10:00:00 |
| 5 | guitarlu | 木吉他小陆 | 13500004444 | user | 0 | 1 | 2026-02-24 10:00:00 |
| 6 | tomato91 | 九零后番茄 | 13400005555 | user | 1 | 1 | 2026-02-25 10:00:00 |
| 7 | rainkid | 听雨的猫 | 13300006666 | user | 0 | 1 | 2026-02-26 10:00:00 |
| 8 | pmplayer | 深夜播放器 | 13200007777 | user | 0 | 1 | 2026-02-27 10:00:00 |

### 3.2 歌曲表 `fcx_song`（12 条）

| id | title | artist | album | category | duration | plays | likes | hot |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 晚风告白 | 林晚星 | 晚风来信 | 流行 | 222 | 1284600 | 8621 | 1 |
| 2 | 城市夜行 | 陆恪 | 城市底片 | 电子 | 245 | 986300 | 6210 | 1 |
| 3 | 盛夏光年 | 陈屿 | 光年之外 | 流行 | 208 | 1562900 | 12034 | 1 |
| 4 | 山海之间 | 苏野 | 山谷回声 | 民谣 | 271 | 742100 | 5310 | 0 |
| 5 | 星轨 | 江辰 | 轨道 | 摇滚 | 236 | 613400 | 4188 | 0 |
| 6 | 旧巷子 | 顾一舟 | 巷口 | 民谣 | 252 | 528900 | 3902 | 0 |
| 7 | 春不晚 | 沈知意 | 春信 | 古风 | 230 | 1103500 | 9930 | 1 |
| 8 | 电子萤火 | NEO | 霓虹样本 | 电子 | 200 | 452700 | 3122 | 0 |
| 9 | 雨落长安 | 白露 | 长安雨 | 古风 | 258 | 883200 | 7104 | 1 |
| 10 | 逆光飞行 | 何亦然 | 逆风 | 摇滚 | 224 | 396100 | 2874 | 0 |
| 11 | 蓝色潮汐 | 温禾 | 深海 | 流行 | 242 | 671800 | 5540 | 0 |
| 12 | 凌晨四点 | 雾岛 | 不眠 | 说唱 | 192 | 288400 | 1986 | 0 |

> 封面依次为 `images/covers/c01.svg ~ c12.svg`；音频在 `audio/t01.wav ~ t08.wav` 之间循环分配；
> 每首歌的 `lyric` 为 8~11 行原创歌词（`\n` 分隔），用于播放页歌词滚动效果。

### 3.3 歌单表 `fcx_playlist`（6 条）

| id | name | category | plays | creator | songCount |
| --- | --- | --- | --- | --- | --- |
| 1 | 深夜情绪电台 | 流行 | 682400 | 番茄编辑部 | 5 |
| 2 | 通勤路上的轻快旋律 | 流行 | 512300 | 番茄编辑部 | 4 |
| 3 | 国风新势力 | 古风 | 438900 | 番茄编辑部 | 3 |
| 4 | 夜跑电子脉冲 | 电子 | 356700 | 番茄编辑部 | 3 |
| 5 | 独处时光 | 民谣 | 298100 | 番茄编辑部 | 3 |
| 6 | 华语新歌速递 | 流行 | 921600 | 番茄编辑部 | 5 |

### 3.4 歌单歌曲关联表 `fcx_playlist_song`（23 条）

| playlist_id | song_id 顺序 |
| --- | --- |
| 1 | 1 → 6 → 11 → 2 → 3 |
| 2 | 3 → 8 → 12 → 1 |
| 3 | 7 → 9 → 4 |
| 4 | 2 → 8 → 5 |
| 5 | 4 → 6 → 11 |
| 6 | 1 → 3 → 7 → 9 → 11 |

### 3.5 收藏表 `fcx_favorite`（12 条）

| user_id | song_id | created_at |
| --- | --- | --- |
| 2 | 1 | 2026-03-01 21:00:00 |
| 2 | 3 | 2026-03-02 21:00:00 |
| 2 | 7 | 2026-03-03 21:00:00 |
| 2 | 9 | 2026-03-04 21:00:00 |
| 3 | 2 | 2026-03-01 19:30:00 |
| 3 | 5 | 2026-03-02 19:30:00 |
| 3 | 8 | 2026-03-03 19:30:00 |
| 3 | 10 | 2026-03-04 19:30:00 |
| 4 | 3 | 2026-03-01 22:10:00 |
| 4 | 6 | 2026-03-02 22:10:00 |
| 4 | 11 | 2026-03-03 22:10:00 |
| 4 | 12 | 2026-03-04 22:10:00 |

### 3.6 播放历史表 `fcx_history`（22 条，全部属于用户 2）

按「今天 -6 天 ~ 今天」分布，用于后台近 7 天播放趋势折线图：

| 距今天数 | 记录数 |
| --- | --- |
| 6 天前 | 3 |
| 5 天前 | 4 |
| 4 天前 | 2 |
| 3 天前 | 5 |
| 2 天前 | 2 |
| 1 天前 | 4 |
| 今天 | 2 |

歌曲 id 依次在 `[3, 1, 11, 7, 2, 9, 5, 8, 4, 12, 6, 10]` 中循环取值。

### 3.7 评论表 `fcx_comment`（9 条）

| id | song_id | nickname | content |
| --- | --- | --- | --- |
| 1 | 1 | 番茄小丸子 | 晚上听这首歌，路灯都变得温柔了。 |
| 2 | 1 | 夜行列车 | 副歌那一下真的顶到了，循环一小时。 |
| 3 | 3 | 夏天的风 | 毕业那年单曲循环的就是这首。 |
| 4 | 7 | 江南客 | 琵琶一起，整个人就安静下来了。 |
| 5 | 9 | 长安旧梦 | 长安的雨，唱到我心里去了。 |
| 6 | 3 | 木吉他小陆 | 前奏一响，整个夏天都回来了。 |
| 7 | 4 | 听雨的猫 | 民谣就是适合一个人慢慢听。 |
| 8 | 5 | 深夜播放器 | 鼓点很扎实，开车时听很带感。 |
| 9 | 8 | 九零后番茄 | 电子萤火这个名字起得太好了。 |

### 3.8 会话表 `fcx_session`

运行时由登录接口写入，字段：`token`（48 位 hex 主键）、`user_id`、`created_at`、`expires_at`（7 天后过期）。
**不做种子数据**；导出 SQL 时会包含运行时产生的会话记录（便于重建演示环境时保持登录态，可按需删除）。

---

## 4. 常用 SQL 与业务映射

```sql
-- 4.1 首页每日推荐（hot=1 按播放量倒序 6 条）
SELECT * FROM fcx_song WHERE hot = 1 ORDER BY plays DESC LIMIT 6;

-- 4.2 分类筛选 + 分页（列表页）
SELECT * FROM fcx_song WHERE category = ? ORDER BY plays DESC LIMIT ? OFFSET ?;

-- 4.3 搜索（歌名/歌手/专辑/分类模糊匹配）
SELECT * FROM fcx_song
WHERE title LIKE ? OR artist LIKE ? OR album LIKE ? OR category LIKE ?
ORDER BY plays DESC LIMIT ? OFFSET ?;

-- 4.4 歌单详情（按 sort 顺序取歌）
SELECT s.* FROM fcx_song s
JOIN fcx_playlist_song ps ON ps.song_id = s.id
WHERE ps.playlist_id = ? ORDER BY ps.sort;

-- 4.5 我的收藏
SELECT s.*, f.created_at AS fav_at FROM fcx_favorite f
JOIN fcx_song s ON s.id = f.song_id
WHERE f.user_id = ? ORDER BY f.id DESC;

-- 4.6 最近播放（同一首歌去重，取最后一次播放时间）
SELECT s.*, MAX(h.played_at) AS played_at FROM fcx_history h
JOIN fcx_song s ON s.id = h.song_id
WHERE h.user_id = ? GROUP BY s.id ORDER BY played_at DESC LIMIT 20;

-- 4.7 后台仪表盘：各分类歌曲数量
SELECT category AS name, COUNT(*) AS value FROM fcx_song GROUP BY category ORDER BY value DESC;

-- 4.8 后台仪表盘：近 7 天播放趋势
SELECT date(played_at) AS d, COUNT(*) AS n FROM fcx_history
WHERE date(played_at) >= date('now', '-6 day') GROUP BY d ORDER BY d;

-- 4.9 后台仪表盘：播放量 Top5
SELECT title AS name, plays AS value FROM fcx_song ORDER BY plays DESC LIMIT 5;

-- 4.10 后台仪表盘：用户角色分布
SELECT CASE WHEN role = 'admin' THEN '管理员' ELSE '普通用户' END AS name,
       COUNT(*) AS value FROM fcx_user GROUP BY role;

-- 4.11 校验登录态（token 未过期）
SELECT u.* FROM fcx_session s JOIN fcx_user u ON u.id = s.user_id
WHERE s.token = ? AND s.expires_at > datetime('now');

-- 4.12 切换收藏（存在则删、不存在则插，并同步 songs.likes）
DELETE FROM fcx_favorite WHERE user_id = ? AND song_id = ?;
UPDATE fcx_song SET likes = MAX(likes - 1, 0) WHERE id = ?;
```

---

## 5. 数据文件说明（供重建环境）

| 文件 | 内容 | 用途 |
| --- | --- | --- |
| `24001010403-冯玺成.sql` | 建表 DDL + 全部 INSERT | 一条命令重建数据库 |
| `data/user.json` | 用户表（已剔除密码哈希，附 `passwordHint`） | 查看数据结构 |
| `data/song.json` | 12 首歌曲完整数据（含歌词） | 查看数据结构 |
| `data/playlist.json` | 6 个歌单 | 查看数据结构 |
| `data/playlist_song.json` | 歌单歌曲关联 | 查看多对多结构 |
| `data/favorite.json` | 收藏记录 | 查看关联 |
| `data/history.json` | 播放历史 | 查看关联与时间分布 |
| `data/comment.json` | 评论 | 查看关联 |

> **重建步骤**：① 删除 `backend/data/tomato.db*`；② `node backend/reset-db.js`（自动建表 + 种子数据）；
> 或 ③ `sqlite3 backend/data/tomato.db < 24001010403-冯玺成.sql`（使用导出的真实数据）。
