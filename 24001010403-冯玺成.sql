-- =============================================================
-- 番茄音乐 · 数据库导出（SQLite）
-- 作者：冯玺成    学号：24001010403    时间：2026-12-07　大模型：DeepSeek-V3
-- 课程：《高级网页设计I》三级项目      后端路径：A（真实数据库）
-- 用法：sqlite3 tomato.db < 24001010403-冯玺成.sql
-- 说明：按执行顺序先建表后插入测试数据，可据此完整重建数据库。
-- =============================================================

PRAGMA foreign_keys = ON;
BEGIN TRANSACTION;

-- ---------------------------------------------------------- fcx_user
DROP TABLE IF EXISTS fcx_user;
CREATE TABLE fcx_user (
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

INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (1, 'admin', '55b00ba032c95708a7d5e4f72dedc897896b864640522320af21050877451920', 'cbee512420c58c37151d7fe1', '番茄管理员', 'images/avatars/a1.svg', '13800000000', 'admin', 1, 1, '2026-02-20 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (2, 'fengxicheng', 'edfae3a53520ce02bf44e169e8f2e75596ac843c00bde7d919dd7011b9e61097', '7a856716fe0294dc5a4a9975', '番茄小冯', 'images/avatars/a2.svg', '13900001111', 'user', 1, 1, '2026-02-21 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (3, 'musicfan', '25e0ee0249cc423cc23504005ef42c4f5bbd9e7454a5786727dc1a73afb406f8', '5f47c77b4ab8b10e9080d15c', '爱听歌的番茄', 'images/avatars/a3.svg', '13700002222', 'user', 0, 1, '2026-02-22 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (4, 'nightowl', '8c0509c1ccd08c1dd3ef03791277d90dc7f8f68c7aed2ce2976bdf6753e8f95c', '46bf0175ad01d63f2e148b01', '夜行动物', 'images/avatars/a4.svg', '13600003333', 'user', 0, 1, '2026-02-23 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (5, 'guitarlu', 'bdf092af900e9d7f45051e68d6eb7e2fb6f0f008e9ecf3104acaf7af68827db2', '76e216c87ee2771f73dbbffa', '木吉他小陆', 'images/avatars/a1.svg', '13500004444', 'user', 0, 1, '2026-02-24 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (6, 'tomato91', 'c80a9667d1c739e0acd4cba3b49158bccd6a295d967a148edded616cf863137d', 'd6acf663356ca78231e1f214', '九零后番茄', 'images/avatars/a2.svg', '13400005555', 'user', 1, 1, '2026-02-25 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (7, 'rainkid', '12452916022440fd9f6937b048bd74f53634ccdd4d7af0a6a5556c42c02992be', 'f6106d1dc2e22913fd247a1c', '听雨的猫', 'images/avatars/a3.svg', '13300006666', 'user', 0, 1, '2026-02-26 10:00:00');
INSERT INTO fcx_user (id, username, password_hash, salt, nickname, avatar, phone, role, vip, status, created_at) VALUES (8, 'pmplayer', 'ddb4cac7906af93cc95eb092ecd9a26c4c8ea3e361ebd3deadbd1768c9b4dba0', '878e0a227a5d204ef91454df', '深夜播放器', 'images/avatars/a4.svg', '13200007777', 'user', 0, 1, '2026-02-27 10:00:00');

-- ---------------------------------------------------------- fcx_song
DROP TABLE IF EXISTS fcx_song;
CREATE TABLE fcx_song (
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

INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (1, '晚风告白', '林晚星', '晚风来信', '流行', 'images/covers/c01.svg', 'audio/t01.wav', 222, 1284600, 8621, 1, '晚风把心事吹成了信笺
我数着路灯一盏一盏
你从街角走来的时候
整条街忽然安静了一点

如果告白要等一个季节
我选夏天最热的夜晚
把喜欢说得轻一点
别惊动我们之间的分寸感

就让晚风替我说一遍', '2026-02-21 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (2, '城市夜行', '陆恪', '城市底片', '电子', 'images/covers/c02.svg', 'audio/t02.wav', 245, 986300, 6210, 1, '霓虹在玻璃上流动
我在城市的血管里穿行
耳机里低频在震动
把疲惫调成了静音

红绿灯数着秒钟
高架桥把我举向天空
没有人知道我的姓名
这一刻我是自己的英雄

夜行 夜行 到天亮为止', '2026-02-22 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (3, '盛夏光年', '陈屿', '光年之外', '流行', 'images/covers/c03.svg', 'audio/t03.wav', 208, 1562900, 12034, 1, '蝉声把夏天拉得很长
单车铃响过整条小巷
汽水瓶盖落在草地上
谁的名字被写进旧墙

我们说要去看更远的地方
把年少的倔强装进行囊
多年以后回头望
原来的盛夏一直亮着光

那是我们的光年', '2026-02-23 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (4, '山海之间', '苏野', '山谷回声', '民谣', 'images/covers/c04.svg', 'audio/t04.wav', 271, 742100, 5310, 0, '我背着吉他走过山脊
风把云吹成一条小溪
山那边的海还在远处呼吸
木屋的灯亮了一整夜

有人问我要去哪一座城
我说去有海的地方等春天
山海之间 我不赶时间
把剩下的歌都唱给风听', '2026-02-24 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (5, '星轨', '江辰', '轨道', '摇滚', 'images/covers/c05.svg', 'audio/t05.wav', 236, 613400, 4188, 0, '鼓点砸开沉默的墙
电流顺着指尖往上淌
我们沿着星轨奔跑
把噪音唱成理想

不需要谁给方向
自己的影子就是航向
烧到发烫的晚上
才算真正活过一场

星轨 在头顶炸开', '2026-02-25 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (6, '旧巷子', '顾一舟', '巷口', '民谣', 'images/covers/c06.svg', 'audio/t06.wav', 252, 528900, 3902, 0, '青石板还留着昨夜的雨
卖豆花的三轮车摇过巷子
奶奶在门口择一把青菜
光从瓦缝落成一地碎金子

旧巷子 慢日子
我把童年丢在转角的位置
等我攒够了远行的故事
再回来把它重新捡起', '2026-02-26 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (7, '春不晚', '沈知意', '春信', '古风', 'images/covers/c07.svg', 'audio/t07.wav', 230, 1103500, 9930, 1, '一纸春信落在窗前
墨色未干 风已翻篇
你说江南的花开得慢
我便把归期写成四月天

琵琶转 檐铃响
旧时月色照进新窗
春不晚 人未散
我在桥头等一叶归帆', '2026-02-27 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (8, '电子萤火', 'NEO', '霓虹样本', '电子', 'images/covers/c08.svg', 'audio/t08.wav', 200, 452700, 3122, 0, '把心跳采样成鼓点
让萤火在屏幕里繁衍
我们是被数据标记的夏天
在比特流里闪闪发光

关掉灯 让颜色更亮
低频穿过胸腔
电子萤火 一明一暗
照着还没睡的城市边缘', '2026-02-28 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (9, '雨落长安', '白露', '长安雨', '古风', 'images/covers/c09.svg', 'audio/t01.wav', 258, 883200, 7104, 1, '雨落长安 一夜千灯
钟楼影子被风吹得轻轻
我把酒温了又温
等一个不会来的人

青石板上脚步声远去
戏台唱到第几折戏
长安的雨不识愁滋味
只顾落下 打湿我的衣', '2026-02-21 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (10, '逆光飞行', '何亦然', '逆风', '摇滚', 'images/covers/c10.svg', 'audio/t02.wav', 224, 396100, 2874, 0, '我把影子留在原地
向着太阳逆光飞行
风撕开云的声音
像在喊我的姓名

也许会摔得彻底
也许会被嘲笑得彻底
可天空这么大一片
总有一寸属于我的痕迹

逆光 也要飞', '2026-02-22 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (11, '蓝色潮汐', '温禾', '深海', '流行', 'images/covers/c11.svg', 'audio/t03.wav', 242, 671800, 5540, 0, '潮水漫过脚踝的温度
像你说过最温柔的话
贝壳里藏着海的呼吸
我把它贴到耳边听你

蓝色潮汐 一次一次
把想你的话推回岸上
如果海能够替我拥抱你
我就不必再学会遗忘', '2026-02-23 12:00:00');
INSERT INTO fcx_song (id, title, artist, album, category, cover, audio, duration, plays, likes, hot, lyric, created_at) VALUES (12, '凌晨四点', '雾岛', '不眠', '说唱', 'images/covers/c12.svg', 'audio/t04.wav', 192, 288400, 1986, 0, '凌晨四点 城市打烊
只剩便利店的灯在发光
耳机里循环三段verse
把心事压成一排韵脚

没人懂也没关系
我在写我自己的传记
天快亮了 收好笔
把一夜的倔强装进背包里', '2026-02-24 12:00:00');

-- ---------------------------------------------------------- fcx_playlist
DROP TABLE IF EXISTS fcx_playlist;
CREATE TABLE fcx_playlist (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  cover       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  category    TEXT    NOT NULL,
  plays       INTEGER NOT NULL DEFAULT 0,
  creator     TEXT    NOT NULL DEFAULT '番茄音乐',
  created_at  TEXT    NOT NULL
);

INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (1, '深夜情绪电台', 'images/covers/c02.svg', '凌晨两点的城市，需要一点安静的声音陪着你。', '流行', 682400, '番茄编辑部', '2026-02-22 08:30:00');
INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (2, '通勤路上的轻快旋律', 'images/covers/c03.svg', '地铁、公交与耳机，一段好心情从上车开始。', '流行', 512300, '番茄编辑部', '2026-02-23 08:30:00');
INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (3, '国风新势力', 'images/covers/c07.svg', '一笔江南，一曲长安，新国风正在流行。', '古风', 438900, '番茄编辑部', '2026-02-24 08:30:00');
INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (4, '夜跑电子脉冲', 'images/covers/c08.svg', '120 BPM 的低频，陪你跑完最后两公里。', '电子', 356700, '番茄编辑部', '2026-02-25 08:30:00');
INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (5, '独处时光', 'images/covers/c06.svg', '一个人也很好，木吉他和一杯热茶。', '民谣', 298100, '番茄编辑部', '2026-02-26 08:30:00');
INSERT INTO fcx_playlist (id, name, cover, description, category, plays, creator, created_at) VALUES (6, '华语新歌速递', 'images/covers/c01.svg', '本周新鲜上线的华语新歌，第一时间听见。', '流行', 921600, '番茄编辑部', '2026-02-27 08:30:00');

-- ---------------------------------------------------------- fcx_playlist_song
DROP TABLE IF EXISTS fcx_playlist_song;
CREATE TABLE fcx_playlist_song (
  playlist_id INTEGER NOT NULL REFERENCES fcx_playlist(id) ON DELETE CASCADE,
  song_id     INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  sort        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (playlist_id, song_id)
);

INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (1, 1, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (1, 6, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (1, 11, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (1, 2, 3);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (1, 3, 4);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (2, 3, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (2, 8, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (2, 12, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (2, 1, 3);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (3, 7, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (3, 9, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (3, 4, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (4, 2, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (4, 8, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (4, 5, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (5, 4, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (5, 6, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (5, 11, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (6, 1, 0);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (6, 3, 1);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (6, 7, 2);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (6, 9, 3);
INSERT INTO fcx_playlist_song (playlist_id, song_id, sort) VALUES (6, 11, 4);

-- ---------------------------------------------------------- fcx_favorite
DROP TABLE IF EXISTS fcx_favorite;
CREATE TABLE fcx_favorite (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  UNIQUE (user_id, song_id)
);

INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (1, 2, 1, '2026-03-01 21:00:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (2, 2, 3, '2026-03-02 21:00:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (3, 2, 7, '2026-03-03 21:00:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (4, 2, 9, '2026-03-04 21:00:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (5, 3, 2, '2026-03-01 19:30:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (6, 3, 5, '2026-03-02 19:30:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (7, 3, 8, '2026-03-03 19:30:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (8, 3, 10, '2026-03-04 19:30:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (9, 4, 3, '2026-03-01 22:10:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (10, 4, 6, '2026-03-02 22:10:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (11, 4, 11, '2026-03-03 22:10:00');
INSERT INTO fcx_favorite (id, user_id, song_id, created_at) VALUES (12, 4, 12, '2026-03-04 22:10:00');

-- ---------------------------------------------------------- fcx_history
DROP TABLE IF EXISTS fcx_history;
CREATE TABLE fcx_history (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  song_id   INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  played_at TEXT    NOT NULL
);

INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (1, 2, 3, '2026-12-01 08:00:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (2, 2, 1, '2026-12-01 09:07:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (3, 2, 11, '2026-12-01 10:14:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (4, 2, 7, '2026-12-02 11:21:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (5, 2, 2, '2026-12-02 12:28:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (6, 2, 9, '2026-12-02 13:35:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (7, 2, 5, '2026-12-02 14:42:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (8, 2, 8, '2026-12-03 15:49:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (9, 2, 4, '2026-12-03 16:56:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (10, 2, 12, '2026-12-04 17:03:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (11, 2, 6, '2026-12-04 18:10:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (12, 2, 10, '2026-12-04 19:17:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (13, 2, 3, '2026-12-04 08:24:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (14, 2, 1, '2026-12-04 09:31:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (15, 2, 11, '2026-12-05 10:38:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (16, 2, 7, '2026-12-05 11:45:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (17, 2, 2, '2026-12-06 12:52:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (18, 2, 9, '2026-12-06 13:59:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (19, 2, 5, '2026-12-06 14:06:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (20, 2, 8, '2026-12-06 15:13:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (21, 2, 4, '2026-12-07 16:20:00');
INSERT INTO fcx_history (id, user_id, song_id, played_at) VALUES (22, 2, 12, '2026-12-07 17:27:00');

-- ---------------------------------------------------------- fcx_comment
DROP TABLE IF EXISTS fcx_comment;
CREATE TABLE fcx_comment (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id    INTEGER NOT NULL REFERENCES fcx_song(id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES fcx_user(id) ON DELETE SET NULL,
  nickname   TEXT    NOT NULL,
  content    TEXT    NOT NULL,
  created_at TEXT    NOT NULL
);

INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (1, 1, NULL, '番茄小丸子', '晚上听这首歌，路灯都变得温柔了。', '2026-03-01 20:10:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (2, 1, NULL, '夜行列车', '副歌那一下真的顶到了，循环一小时。', '2026-03-02 20:11:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (3, 3, NULL, '夏天的风', '毕业那年单曲循环的就是这首。', '2026-03-03 20:12:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (4, 7, NULL, '江南客', '琵琶一起，整个人就安静下来了。', '2026-03-04 20:13:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (5, 9, NULL, '长安旧梦', '长安的雨，唱到我心里去了。', '2026-03-01 20:14:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (6, 3, NULL, '木吉他小陆', '前奏一响，整个夏天都回来了。', '2026-03-02 20:15:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (7, 4, NULL, '听雨的猫', '民谣就是适合一个人慢慢听。', '2026-03-03 20:16:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (8, 5, NULL, '深夜播放器', '鼓点很扎实，开车时听很带感。', '2026-03-04 20:17:00');
INSERT INTO fcx_comment (id, song_id, user_id, nickname, content, created_at) VALUES (9, 8, NULL, '九零后番茄', '电子萤火这个名字起得太好了。', '2026-03-01 20:18:00');

-- ---------------------------------------------------------- fcx_session
DROP TABLE IF EXISTS fcx_session;
CREATE TABLE fcx_session (
  token      TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES fcx_user(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
);

-- （fcx_session 暂无数据）

COMMIT;
