# 接口文档（Interface Specification）

> 项目：番茄音乐（Tomato Music）　作者：冯玺成　学号：24001010403
> 课程：《高级网页设计I》三级项目　后端路径：**A（Node.js + SQLite 真实后端）**
> 服务地址：`http://127.0.0.1:8403`　更新时间：2026-12-07

---

## 0. 通用约定

### 0.1 统一响应格式

所有接口（无论成功失败）均返回 JSON：

```json
{
  "code": 0,
  "msg": "ok",
  "data": { }
}
```

| code | 含义 | HTTP 状态码 |
| --- | --- | --- |
| 0 | 成功 | 200 |
| 400 | 请求参数错误 / 业务校验失败 | 200（业务码） |
| 401 | 未登录或登录已过期 | 401 |
| 403 | 已登录但无后台权限 | 403 |
| 404 | 资源不存在 / 接口不存在 | 404 |
| 405 | 请求方法不支持 | 405 |
| 409 | 唯一性冲突（用户名已存在） | 200（业务码） |
| 500 | 服务器内部错误 | 500 |

### 0.2 鉴权方式

登录成功后返回 `token`，前端保存到 `localStorage`（键名 `fcx_token`），后续请求通过请求头携带：

```
Authorization: Bearer <token>
```

- token 为 48 位随机十六进制串，写入 `fcx_session` 表，有效期 **7 天**。
- 后台接口（`/api/admin/*`）要求 `role = admin`。
- 前端拦截：任意接口返回 `code = 401` 时，清空本地登录态并跳转 `login.html`。

### 0.3 分页约定

所有列表接口统一支持 `page`（从 1 开始，默认 1）与 `size`（默认 10，最大 50），返回结构固定：

```json
{
  "total": 12,
  "page": 1,
  "size": 6,
  "list": [ ]
}
```

### 0.4 接口总览

| # | 模块 | 方法 | 路径 | 鉴权 |
| --- | --- | --- | --- | --- |
| 1 | 首页聚合 | GET | `/api/home` | 否 |
| 2 | 分类列表 | GET | `/api/categories` | 否 |
| 3 | 轮播图 | GET | `/api/banners` | 否 |
| 4 | 歌曲列表 | GET | `/api/songs` | 否 |
| 5 | 歌曲详情 | GET | `/api/songs/:id` | 否 |
| 6 | 播放计数 | POST | `/api/songs/:id/play` | 否（带 token 则记历史） |
| 7 | 歌单列表 | GET | `/api/playlists` | 否 |
| 8 | 歌单详情 | GET | `/api/playlists/:id` | 否 |
| 9 | 搜索 | GET | `/api/search` | 否 |
| 10 | 评论列表 | GET | `/api/comments` | 否 |
| 11 | 发表评论 | POST | `/api/comments` | **是** |
| 12 | 图形验证码 | GET | `/api/auth/captcha` | 否 |
| 13 | 注册 | POST | `/api/auth/register` | 否 |
| 14 | 登录 | POST | `/api/auth/login` | 否 |
| 15 | 退出登录 | POST | `/api/auth/logout` | 是 |
| 16 | 当前用户 | GET | `/api/auth/me` | **是** |
| 17 | 我的收藏 | GET | `/api/user/favorites` | **是** |
| 18 | 收藏切换 | POST | `/api/user/favorites/:songId` | **是** |
| 19 | 播放历史 | GET | `/api/user/history` | **是** |
| 20 | AI 推荐 | POST | `/api/ai/recommend` | 否 |
| 21 | 仪表盘统计 | GET | `/api/admin/stat/overview` | **管理员** |
| 22 | 后台歌曲列表 | GET | `/api/admin/songs` | **管理员** |
| 23 | 新增歌曲 | POST | `/api/admin/songs` | **管理员** |
| 24 | 修改歌曲 | PUT | `/api/admin/songs/:id` | **管理员** |
| 25 | 删除歌曲 | DELETE | `/api/admin/songs/:id` | **管理员** |
| 26 | 后台歌单增删改查 | GET/POST/PUT/DELETE | `/api/admin/playlists`、`/api/admin/playlists/:id` | **管理员** |
| 27 | 后台用户增删改查 | GET/POST/PUT/DELETE | `/api/admin/users`、`/api/admin/users/:id` | **管理员** |
| 28 | 评论巡查 | GET | `/api/admin/comments` | **管理员** |

---

## 1. 首页聚合

### GET /api/home

一次返回首页所需的全部数据，减少首屏请求数。

**请求参数**：无

**响应示例**（截取）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "banners": [
      {
        "id": 1,
        "title": "夏日热浪歌单上新",
        "subtitle": "24 首盛夏限定 · 一起跳进光里",
        "image": "images/banners/b1.svg",
        "link": "discover.html?category=流行"
      }
    ],
    "categories": [
      { "name": "流行", "count": 3 },
      { "name": "电子", "count": 2 }
    ],
    "dailyRecommend": [
      {
        "id": 3, "title": "盛夏光年", "artist": "陈屿", "album": "光年之外",
        "category": "流行", "cover": "images/covers/c03.svg", "audio": "audio/t03.wav",
        "duration": 208, "durationText": "03:28",
        "plays": 1562900, "likes": 12034, "hot": true, "createdAt": "2026-02-23 12:00:00"
      }
    ],
    "newest": [ ],
    "playlists": [
      {
        "id": 6, "name": "华语新歌速递", "cover": "images/covers/c01.svg",
        "description": "本周新鲜上线的华语新歌，第一时间听见。",
        "category": "流行", "plays": 921600, "creator": "番茄编辑部", "songCount": 5
      }
    ],
    "ranking": [ ],
    "stats": { "songs": 12, "playlists": 6, "users": 4 }
  }
}
```

---

## 2. 分类与轮播

### GET /api/categories

**响应示例**：

```json
{ "code": 0, "msg": "ok",
  "data": [
    { "name": "流行", "count": 3 }, { "name": "电子", "count": 2 },
    { "name": "民谣", "count": 2 }, { "name": "摇滚", "count": 2 },
    { "name": "古风", "count": 2 }, { "name": "说唱", "count": 1 }
  ] }
```

### GET /api/banners

**响应示例**：

```json
{ "code": 0, "msg": "ok",
  "data": [
    { "id": 1, "title": "夏日热浪歌单上新", "subtitle": "24 首盛夏限定 · 一起跳进光里",
      "image": "images/banners/b1.svg", "link": "discover.html?category=流行" }
  ] }
```

---

## 3. 歌曲

### GET /api/songs

**请求参数**

| 参数 | 必填 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| page | 否 | int | 1 | 页码 |
| size | 否 | int | 10 | 每页条数（≤50） |
| category | 否 | string | — | 分类名（流行/电子/民谣/摇滚/古风/说唱） |
| sort | 否 | string | hot | `hot` 按播放量、`new` 按 id 倒序、`likes` 按收藏 |

**请求示例**

```
GET /api/songs?page=1&size=6&category=流行&sort=hot
```

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 3, "page": 1, "size": 6,
    "list": [
      { "id": 3, "title": "盛夏光年", "artist": "陈屿", "album": "光年之外",
        "category": "流行", "cover": "images/covers/c03.svg", "audio": "audio/t03.wav",
        "duration": 208, "durationText": "03:28", "plays": 1562900, "likes": 12034,
        "hot": true, "createdAt": "2026-02-23 12:00:00" }
    ]
  }
}
```

### GET /api/songs/:id

按 id 返回歌曲详情（含歌词数组、评论、相似歌曲、当前用户是否收藏）。

**请求示例**：`GET /api/songs/1`

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "id": 1, "title": "晚风告白", "artist": "林晚星", "album": "晚风来信",
    "category": "流行", "cover": "images/covers/c01.svg", "audio": "audio/t01.wav",
    "duration": 222, "durationText": "03:42", "plays": 1284600, "likes": 8621,
    "hot": true, "createdAt": "2026-02-21 12:00:00",
    "lyric": "晚风把心事吹成了信笺\n我数着路灯一盏一盏\n...",
    "lyricLines": ["晚风把心事吹成了信笺", "我数着路灯一盏一盏", "..."],
    "favorited": false,
    "comments": [
      { "id": 2, "song_id": 1, "user_id": null, "nickname": "夜行列车",
        "content": "副歌那一下真的顶到了，循环一小时。", "created_at": "2026-03-02 20:11:00" }
    ],
    "related": [ { "id": 3, "title": "盛夏光年", "artist": "陈屿" } ],
    "inPlaylists": [ { "id": 2, "name": "通勤路上的轻快旋律" } ]
  }
}
```

**错误示例**

```json
{ "code": 404, "msg": "歌曲不存在", "data": null }
```

### POST /api/songs/:id/play

播放量 +1；若携带有效 token，同时写入该用户的播放历史。

**请求体**：无（或 `{}`）

**响应示例**

```json
{ "code": 0, "msg": "播放量 +1", "data": { "id": 1 } }
```

---

## 4. 歌单

### GET /api/playlists

**请求参数**：`page`、`size`、`category`（同歌曲列表）

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 6, "page": 1, "size": 4,
    "list": [
      { "id": 6, "name": "华语新歌速递", "cover": "images/covers/c01.svg",
        "description": "本周新鲜上线的华语新歌，第一时间听见。",
        "category": "流行", "plays": 921600, "creator": "番茄编辑部", "songCount": 5 }
    ]
  }
}
```

### GET /api/playlists/:id

**请求示例**：`GET /api/playlists/3`

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "playlist": {
      "id": 3, "name": "国风新势力", "cover": "images/covers/c07.svg",
      "description": "一笔江南，一曲长安，新国风正在流行。",
      "category": "古风", "plays": 438900, "creator": "番茄编辑部",
      "songCount": 3, "createdAt": "2026-02-24 08:30:00"
    },
    "songs": [
      { "id": 7, "title": "春不晚", "artist": "沈知意", "duration": 230, "durationText": "03:50" },
      { "id": 9, "title": "雨落长安", "artist": "白露", "duration": 258, "durationText": "04:18" },
      { "id": 4, "title": "山海之间", "artist": "苏野", "duration": 271, "durationText": "04:31" }
    ]
  }
}
```

---

## 5. 搜索

### GET /api/search

同时匹配歌名、歌手、专辑、分类，并附带歌单结果与热搜词。

**请求参数**

| 参数 | 必填 | 类型 | 说明 |
| --- | --- | --- | --- |
| kw | 是 | string | 关键词（空字符串时只返回热搜词） |
| page / size | 否 | int | 分页 |

**请求示例**：`GET /api/search?kw=晚风&page=1&size=20`

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "kw": "晚风", "total": 1, "page": 1, "size": 20,
    "songs": [ { "id": 1, "title": "晚风告白", "artist": "林晚星", "durationText": "03:42" } ],
    "playlists": [ { "id": 1, "name": "深夜情绪电台", "songCount": 5 } ],
    "hotWords": ["晚风告白", "国风", "夜跑", "林晚星", "古风", "电子", "民谣", "通勤"]
  }
}
```

---

## 6. 评论

### GET /api/comments?songId=1

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 2,
    "list": [
      { "id": 2, "song_id": 1, "nickname": "夜行列车", "content": "副歌那一下真的顶到了，循环一小时。",
        "created_at": "2026-03-02 20:11:00" }
    ]
  }
}
```

### POST /api/comments（需要登录）

**请求头**：`Authorization: Bearer <token>`

**请求体**

```json
{ "songId": 1, "content": "晚上听这首歌，路灯都变得温柔了。" }
```

**响应示例**

```json
{ "code": 0, "msg": "评论成功", "data": null }
```

**错误示例**

```json
{ "code": 401, "msg": "未登录或登录已过期，请重新登录", "data": null }
{ "code": 400, "msg": "评论长度需在 2 ~ 200 字之间", "data": null }
```

---

## 7. 登录注册与鉴权

### GET /api/auth/captcha

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "id": "9f3c1a7e6b2d4f80a1c5e9d3b7f2a6c8",
    "image": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmci..."
  }
}
```

> 验证码 5 分钟有效、一次性使用；前端点击图片即可刷新。

### POST /api/auth/register

**请求体**

```json
{
  "username": "tomatofan",
  "password": "abc123456",
  "nickname": "番茄迷",
  "phone": "13900001234",
  "captchaId": "9f3c1a7e6b2d4f80a1c5e9d3b7f2a6c8",
  "captchaCode": "K7QD"
}
```

**响应示例**

```json
{
  "code": 0, "msg": "注册成功",
  "data": {
    "token": "3f8a1c9e5b7d2a4c6e8f0a1b3c5d7e9f2a4b6c8d",
    "user": {
      "id": 5, "username": "tomatofan", "nickname": "番茄迷",
      "avatar": "images/avatars/a2.svg", "phone": "13900001234",
      "role": "user", "vip": false, "status": 1, "createdAt": "2026-12-07 10:20:31"
    }
  }
}
```

**错误示例**

```json
{ "code": 400, "msg": "用户名需以字母开头，3~18 位字母数字下划线", "data": null }
{ "code": 400, "msg": "密码长度需为 6~20 位", "data": null }
{ "code": 400, "msg": "图形验证码不正确", "data": null }
{ "code": 409, "msg": "该用户名已被注册", "data": null }
```

### POST /api/auth/login

**请求体**（验证码字段可选，携带 `captchaId` 时校验）

```json
{ "username": "admin", "password": "123456", "captchaId": "…", "captchaCode": "K7QD" }
```

**响应示例**

```json
{
  "code": 0, "msg": "登录成功",
  "data": {
    "token": "9c1e3f5a7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a",
    "user": { "id": 1, "username": "admin", "nickname": "番茄管理员",
              "role": "admin", "vip": true, "status": 1 }
  }
}
```

**错误示例**

```json
{ "code": 400, "msg": "用户名或密码不正确", "data": null }
{ "code": 403, "msg": "该账号已被禁用", "data": null }
```

### POST /api/auth/logout（需要登录）

删除当前 token 对应的会话记录。

```json
{ "code": 0, "msg": "已退出登录", "data": null }
```

### GET /api/auth/me（需要登录）

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "id": 2, "username": "fengxicheng", "nickname": "番茄小冯",
    "avatar": "images/avatars/a2.svg", "phone": "13900001111",
    "role": "user", "vip": true, "status": 1,
    "createdAt": "2026-02-21 10:00:00",
    "favoriteCount": 4, "historyCount": 22
  }
}
```

**未登录示例**

```json
{ "code": 401, "msg": "未登录或登录已过期，请重新登录", "data": null }
```

---

## 8. 个人中心

### GET /api/user/favorites（需要登录）

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 4,
    "list": [
      { "id": 9, "title": "雨落长安", "artist": "白露", "durationText": "04:18" },
      { "id": 7, "title": "春不晚", "artist": "沈知意", "durationText": "03:50" }
    ]
  }
}
```

### POST /api/user/favorites/:songId（需要登录，切换收藏）

**请求示例**：`POST /api/user/favorites/2`

```json
{ "code": 0, "msg": "收藏成功", "data": { "favorited": true } }
```

再次调用：

```json
{ "code": 0, "msg": "已取消收藏", "data": { "favorited": false } }
```

### GET /api/user/history（需要登录）

按最近播放时间倒序返回，最多 20 条（同一首歌去重）。

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 10,
    "list": [ { "id": 3, "title": "盛夏光年", "played_at": "2026-12-07 09:12:00" } ]
  }
}
```

---

## 9. AI 智能推荐

### POST /api/ai/recommend

**请求体**

```json
{ "text": "加班到很晚有点累" }
```

**响应示例（已配置大模型）**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "mode": "llm",
    "category": null,
    "reply": "忙到这个点辛苦了，给你挑了三首偏安静的民谣，先把节奏放慢。",
    "songs": [
      { "id": 6, "title": "旧巷子", "artist": "顾一舟", "durationText": "04:12" },
      { "id": 4, "title": "山海之间", "artist": "苏野", "durationText": "04:31" }
    ],
    "model": "qwen-plus",
    "note": "已调用大模型 qwen-plus 完成意图理解与曲库匹配"
  }
}
```

**响应示例（未配置 Key，本地兜底）**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "mode": "local",
    "category": "民谣",
    "reply": "听你说「加班到很晚有点累」，我判断你此刻更适合听「民谣」类的歌。辛苦一天了，让木吉他把节奏放慢。为你挑了《旧巷子》、《山海之间》、《晚风告白》，是按分类匹配度、播放量与收藏数综合排序后选出的 3 首，点开就能直接播。",
    "songs": [ ],
    "note": "未配置 LLM_API_KEY，当前使用本地标签推荐算法兜底"
  }
}
```

**错误示例**

```json
{ "code": 400, "msg": "请先描述一下你的心情或场景", "data": null }
{ "code": 400, "msg": "描述请控制在 120 字以内", "data": null }
```

---

## 10. 后台接口（均需管理员 token）

### GET /api/admin/stat/overview

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "cards": { "songs": 12, "playlists": 6, "users": 4, "comments": 5, "plays": 9513900, "favorites": 4 },
    "categoryDist": [
      { "name": "流行", "value": 3 }, { "name": "电子", "value": 2 },
      { "name": "民谣", "value": 2 }, { "name": "摇滚", "value": 2 },
      { "name": "古风", "value": 2 }, { "name": "说唱", "value": 1 }
    ],
    "trend7d": {
      "dates": ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"],
      "values": [3, 4, 2, 5, 2, 4, 2]
    },
    "topSongs": [
      { "name": "盛夏光年", "value": 1562900 },
      { "name": "晚风告白", "value": 1284600 }
    ],
    "userRoles": [ { "name": "管理员", "value": 1 }, { "name": "普通用户", "value": 3 } ],
    "latestSongs": [ { "id": 12, "title": "凌晨四点", "artist": "雾岛", "plays": 288400 } ]
  }
}
```

> 图表数据全部来自该接口（`trend7d` 按 `fcx_history.played_at` 逐日统计，`categoryDist` 按 `fcx_song` 分组统计），前端未写死任何数值。

### GET /api/admin/songs

**请求参数**：`page`、`size`、`kw`（匹配歌名/歌手/专辑）、`category`

**请求示例**：`GET /api/admin/songs?page=1&size=8&kw=晚风`

**响应示例**

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 1, "page": 1, "size": 8,
    "list": [
      { "id": 1, "title": "晚风告白", "artist": "林晚星", "album": "晚风来信",
        "category": "流行", "cover": "images/covers/c01.svg", "audio": "audio/t01.wav",
        "duration": 222, "durationText": "03:42", "plays": 1284600, "likes": 8621, "hot": true }
    ]
  }
}
```

### POST /api/admin/songs

**请求体**

```json
{
  "title": "接口自测歌曲",
  "artist": "测试歌手",
  "album": "自测专辑",
  "category": "电子",
  "duration": 200,
  "plays": 0,
  "likes": 0,
  "hot": 0,
  "cover": "images/covers/c02.svg",
  "audio": "audio/t02.wav",
  "lyric": "第一行歌词\n第二行歌词"
}
```

**响应示例**

```json
{ "code": 0, "msg": "新增成功",
  "data": { "id": 13, "title": "接口自测歌曲", "durationText": "03:20", "category": "电子" } }
```

### PUT /api/admin/songs/:id

请求体同「新增歌曲」，**未传的字段会按默认值覆盖**（前端编辑弹窗会带全字段）。

```json
{ "code": 0, "msg": "修改成功", "data": { "id": 13, "title": "接口自测歌曲（已改）" } }
```

### DELETE /api/admin/songs/:id

```json
{ "code": 0, "msg": "删除成功", "data": { "id": 13 } }
```

### 歌单 / 用户增删改查

| 接口 | 方法 | 路径 | 说明 |
| --- | --- | --- | --- |
| 歌单列表 | GET | `/api/admin/playlists?page=&size=&kw=` | `kw` 匹配名称/简介/创建者 |
| 新增歌单 | POST | `/api/admin/playlists` | body：`name, category, cover, description, creator, plays` |
| 修改歌单 | PUT | `/api/admin/playlists/:id` | 同上 |
| 删除歌单 | DELETE | `/api/admin/playlists/:id` | 级联删除关联歌曲关系 |
| 用户列表 | GET | `/api/admin/users?page=&size=&kw=` | `kw` 匹配用户名/昵称/手机号 |
| 新增用户 | POST | `/api/admin/users` | body：`username, password, nickname, phone, role, vip, status, avatar` |
| 修改用户 | PUT | `/api/admin/users/:id` | 不含密码（密码不通过后台修改） |
| 删除用户 | DELETE | `/api/admin/users/:id` | 不允许删除当前登录管理员 |

**歌单修改响应示例**

```json
{ "code": 0, "msg": "修改成功", "data": { "id": 3 } }
```

**权限错误示例**

```json
{ "code": 401, "msg": "未登录或登录已过期，请重新登录", "data": null }
{ "code": 403, "msg": "当前账号无后台管理权限", "data": null }
{ "code": 400, "msg": "不能删除当前登录的管理员账号", "data": null }
```

### GET /api/admin/comments

**请求参数**：`page`、`size`、`kw`（匹配评论内容/昵称）

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "total": 5, "page": 1, "size": 8,
    "list": [
      { "id": 5, "songId": 9, "songTitle": "雨落长安", "nickname": "长安旧梦",
        "content": "长安的雨，唱到我心里去了。", "createdAt": "2026-03-05 20:14:00" }
    ]
  }
}
```

---

## 11. 接口测试记录

使用 `_tools/api-test.js` 对全部接口做了一次自动化回归（开发自测脚本，不随源码提交），结果如下：

| 接口 | 方法 | HTTP | code | 耗时 | 结果 |
| --- | --- | --- | --- | --- | --- |
| 首页聚合 | GET | 200 | 0 | 51ms | OK |
| 分类列表 | GET | 200 | 0 | 3ms | OK |
| 歌曲分页列表 | GET | 200 | 0 | 1ms | OK |
| 歌曲详情 | GET | 200 | 0 | 2ms | OK |
| 歌单列表 | GET | 200 | 0 | 2ms | OK |
| 歌单详情 | GET | 200 | 0 | 2ms | OK |
| 关键词搜索 | GET | 200 | 0 | 2ms | OK |
| 评论列表 | GET | 200 | 0 | 1ms | OK |
| 播放计数 | POST | 200 | 0 | 4ms | OK |
| 图形验证码 | GET | 200 | 0 | 3ms | OK |
| 密码错误登录 | POST | 200 | 400 | 35ms | 预期拒绝 ✓ |
| 未登录访问后台 | GET | 401 | 401 | 2ms | 预期拒绝 ✓ |
| 管理员登录 | POST | 200 | 0 | 43ms | OK |
| 普通用户登录 | POST | 200 | 0 | 30ms | OK |
| 普通用户访问后台 | GET | 403 | 403 | 1ms | 预期拒绝 ✓ |
| 仪表盘统计 | GET | 200 | 0 | 2ms | OK |
| 后台歌曲列表 | GET | 200 | 0 | 1ms | OK |
| 后台歌单列表 | GET | 200 | 0 | 1ms | OK |
| 后台用户列表 | GET | 200 | 0 | 1ms | OK |
| 后台评论列表 | GET | 200 | 0 | 1ms | OK |
| 新增歌曲 | POST | 200 | 0 | 2ms | OK |
| 修改歌曲 | PUT | 200 | 0 | 3ms | OK |
| 删除歌曲 | DELETE | 200 | 0 | 2ms | OK |
| 当前用户信息 | GET | 200 | 0 | 0ms | OK |
| 我的收藏 | GET | 200 | 0 | 1ms | OK |
| 收藏切换 | POST | 200 | 0 | 4ms | OK |
| 取消收藏 | POST | 200 | 0 | 4ms | OK |
| 播放历史 | GET | 200 | 0 | 1ms | OK |
| AI 智能推荐 | POST | 200 | 0 | 2ms | OK |
| 验证码错误注册 | POST | 200 | 400 | 2ms | 预期拒绝 ✓ |

**结论**：28 条用例通过，4 条「预期拒绝」用例按设计返回 400/401/403，鉴权与参数校验均生效。
