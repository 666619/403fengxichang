# 番茄音乐（Tomato Music）· 移动端音乐社区 Web 应用

> 《高级网页设计I》三级项目 · 冯玺成 · 24001010403 · 24004 班
> 项目路径：**A（真实后端 + 真实数据库）**　开发时间：2026-12-01 ~ 2026-12-07

模仿对象：**番茄音乐（原「畅听音乐」）Android App**，取其「推荐/歌词大屏 + 音乐频道 + 我的」的信息架构，
用 HTML5 + CSS3 + 原生 JavaScript 重新实现为一个可在浏览器运行的移动端网站，并配套完整的后台管理系统。

---

## 一、项目概况

| 项 | 内容 |
| --- | --- |
| 前台页面 | **10 页**：首页、发现音乐（列表）、歌单详情、播放页（歌曲详情）、搜索、我的、登录、注册、关于与帮助、AI 智能推荐（另含 404 页） |
| 后台页面 | **5 页**：后台登录、数据仪表盘、歌曲管理、歌单管理、用户管理、评论巡查 |
| JavaScript 效果 | **10 个**：焦点轮播（发现音乐页）、tab 选项卡、分类筛选、分页、防抖搜索、搜索历史本地存储、表单校验、滚动监听（吸顶 + 回到顶部）、歌词滚动高亮、播放器队列与进度拖拽 |
| 动画 | **6 处**：canvas 实时频谱、唱片旋转（animation）、轮播指示点呼吸（animation）、播放跳动柱（animation）、卡片/按钮过渡（transition）、聊天打字指示（animation） |
| 接口 | **前台 15 个 + 后台 14 个（共 29 个路径 / 34 个方法组合）**，统一返回 `{ code, msg, data }` |
| 后台实体 | **4 个**：歌曲、歌单、用户（增删改查 + 搜索 + 分页）、评论（只读巡查） |
| 图表 | 4 张 canvas 图表（分类柱状图、近 7 天播放折线图、播放量 Top5 条形图、用户角色环形图），数据全部来自统计接口 |
| LLM | `POST /api/ai/recommend` 调用大模型做心情识别与选歌，未配置 Key 时降级为本地标签算法 |
| 静态资源 | 图片 22 个 SVG、图标 40+ 个 SVG symbol、8 段本地合成音频，**全部本地，零 CDN** |

### 体验账号

| 角色 | 用户名 | 密码 | 说明 |
| --- | --- | --- | --- |
| 前台用户 | `fengxicheng` | `123456` | 已预置 4 首收藏 + 22 条播放历史 |
| 后台管理员 | `admin` | `123456` | 可进入 `/admin/index.html` |

> 密码在数据库中以 **scrypt + 随机盐** 单向加密存储，数据库中不存在明文密码。

---

## 二、技术架构

```
浏览器（移动端页面）
   │  fetch('/api/...')  ← 前后端分离，只传 JSON
   ▼
Node.js HTTP 服务（backend/server.js）
   ├── 静态资源服务（HTML / CSS / JS / SVG / WAV，支持 Range 断点）
   └── 接口路由（backend/api.js，26+ 个接口，统一响应体）
          │  node:sqlite（同步 API）
          ▼
   SQLite 数据库（backend/data/tomato.db，8 张表）
```

**技术选型说明**

| 层 | 选型 | 理由 |
| --- | --- | --- |
| 前端 | 原生 HTML5 / CSS3 / ES6+ | 课程明确禁止 Vue、React、jQuery、Bootstrap 与任何 UI 框架 |
| 布局 | Flex / Grid + 相对单位 | 移动端自适应，不使用 float |
| 图表 | 手写 canvas 图表库（`js/fcx-chart.js`） | 不引入第三方图表库，既避免 CDN 又体现技术深度 |
| 图标 | 自绘 SVG symbol sprite（40+ 图标） | 支持 `currentColor` 变色、任意缩放不失真、无字体文件依赖 |
| 后端 | Node.js 内置 `node:http` + `node:sqlite` + `node:crypto` | 零第三方依赖 → 无需 `npm install`、无 `node_modules`、开箱即跑 |
| 数据库 | SQLite（文件型真实数据库） | 属于课程「路径 A：真实后端 + 真实数据库」，比 mock 更完整 |
| 鉴权 | 随机 token（存 `fcx_session` 表，7 天有效）+ `Authorization: Bearer` | 落库可失效、可审计，刷新页面登录态不丢 |

**目录结构**

```
tomato-music/
├── frontend/                   ← 前端全部静态资源（原生 HTML/CSS/JS，禁止框架与 CDN）
├── index.html                 首页（音乐频道：五宫格功能卡 / 分类 chips / 歌曲列表）
├── discover.html              发现音乐（tab 选项卡 + 分类筛选 + 分页）
├── playlist.html              歌单详情（URL 传参 ?id=）
├── player.html                播放页 / 歌曲详情（唱片、歌词、频谱、评论，URL 传参 ?id=）
├── search.html                搜索（防抖搜索 + 搜索历史）
├── mine.html                  个人中心（收藏 / 播放历史 / 设置）
├── login.html                 登录（图形验证码 + 校验）
├── register.html              注册（六项校验 + 验证码）
├── about.html                 关于与帮助（手风琴）
├── ai.html                    AI 智能推荐（LLM 对话）
├── 404.html                   404 页
├── admin/
│   ├── login.html             后台登录
│   ├── index.html             数据仪表盘（4 张图表）
│   ├── songs.html             歌曲管理
│   ├── playlists.html         歌单管理
│   ├── users.html             用户管理
│   └── comments.html          评论巡查（只读）
├── css/
│   ├── fengxicheng.css        前台全局样式（设计系统）
│   └── fengxicheng-admin.css  后台样式
├── js/
│   ├── fcx-api.js             接口访问层（token 注入 / 统一错误 / 401 拦截）
│   ├── fcx-common.js          公共工具（DOM / Toast / 弹窗 / 底部导航 / 滚动监听 / 校验）
│   ├── fcx-player.js          全局播放器内核（队列 / 模式 / 记忆 / 迷你播放条）
│   ├── fcx-chart.js           canvas 图表库
│   ├── fcx-admin.js           后台外壳 + 通用增删改查组件
│   └── fcx-*.js               各页面脚本
├── images/                    封面 / 横幅 / 头像 / logo / 图标 sprite
├── audio/                     8 段本地合成示范音轨
├── data/                      种子数据 JSON（便于查看数据结构）
├── backend/
│   ├── server.js              HTTP 服务（静态资源 + 路由分发）
│   ├── api.js                 全部接口实现
│   ├── db.js                  建表 + 种子数据
│   └── data/tomato.db         SQLite 数据库文件（运行时生成）
├── AGENTS.md                  项目公约（结构 / 命名 / 记录文件 / 响应格式 / 验收清单）
├── README.md                  本文件
├── fengxicheng_prompt.md      提示词记录（12 条）
├── backend/fcx_interface.md   接口文档
├── backend/fcx_database.md    数据库文档
├── 24001010403-冯玺成.sql            数据库导出（建表 + 测试数据）
├── .gitignore
└── package.json
```

---

## 三、本地运行步骤

### 1. 环境要求

- **Node.js ≥ 22.5.0**（本项目使用内置 `node:sqlite`，Node 22.5 起提供；实测 Node 24.21 通过）
- 任意现代浏览器（Chrome / Edge）

> 无需 `npm install`：项目零第三方依赖。

### 2. 启动

```bash
# 进入项目根目录
cd tomato-music

# 启动（默认 http://127.0.0.1:8403）
node backend/server.js

# 或使用 npm 脚本
npm start

# 换端口
PORT=8500 node backend/server.js     # Windows PowerShell: $env:PORT=8500; node backend/server.js
```

首次启动会自动创建 `backend/data/tomato.db` 并写入 12 首歌曲、6 个歌单、8 个用户、9 条评论、22 条播放历史、12 条收藏。

### 3. 访问地址

| 页面 | 地址 |
| --- | --- |
| 前台首页 | http://127.0.0.1:8403/ |
| 后台管理 | http://127.0.0.1:8403/admin/index.html |
| 接口示例 | http://127.0.0.1:8403/api/home |

### 4. 可选：启用真实大模型

AI 智能推荐默认使用本地标签算法兜底。若要接入真实大模型（任意 OpenAI 兼容接口，如阿里云通义千问）：

```bash
# PowerShell
$env:LLM_API_KEY  = "sk-xxxxxx"
$env:LLM_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
$env:LLM_MODEL    = "qwen-plus"
node backend/server.js
```

接口返回中的 `mode` 字段会显示 `llm`（已调用大模型）或 `local`（本地兜底）。

### 5. 用 Live Server 打开（可选）

前端会自动探测端口：若页面不在 3000 端口打开，会向 `http://127.0.0.1:8403` 请求接口。
因此可以「Live Server 打开页面 + 单独运行后端」，前后端仍能连通（后端已开启 CORS）。

---

## 四、功能清单（对照评分项）

### 网站总体设计
首页（一级）→ 发现音乐（二级）→ 歌单详情 / 播放页（三级），另有搜索、我的、登录、注册、关于、AI 六页；
每页均有页头、主体、页脚，`viewport` 统一为 `width=device-width, initial-scale=1.0, viewport-fit=cover`。

### 列表与详情
- 首页（音乐频道）：搜索 + 识曲/分类入口、频道切换、五宫格功能卡（每日推荐 / 听过的歌 / 分类找歌 / 喜欢的歌 / 排行榜）、分类 chips、歌曲列表与大封面歌曲行，底部迷你播放条
- 列表页：分类 chips 筛选 + 排序 + 分页，Grid/Flex 布局，卡片式歌曲行
- 详情页：`playlist.html?id=3`、`player.html?id=5`，用 `new URLSearchParams(location.search)` 取 id 后请求详情接口
- 详情内容远多于列表：歌单简介、创建者、全部歌曲、相似歌单 / 歌词全文、专辑、播放量与收藏、评论、相似歌曲

### JavaScript 效果（10 个）

| # | 效果 | 用途 | 触发方式 | 文件 |
| --- | --- | --- | --- | --- |
| 1 | 焦点轮播 | 发现音乐页运营位自动切换 | 自动 3.6s + 指示点点击 + 手势滑动 | `fcx-discover.js` |
| 2 | tab 选项卡 | 发现音乐三个频道切换 | 点击标签 | `fcx-discover.js` |
| 3 | 分类筛选 | 按风格过滤歌曲 | 点击 chips | `fcx-discover.js` |
| 4 | 分页 | 列表翻页 | 点击页码 | `fcx-discover.js` |
| 5 | 防抖搜索 | 输入即搜 | input 事件（380ms 防抖）+ 回车 | `fcx-search.js` |
| 6 | 本地存储 | 搜索历史、播放记忆、缓存统计 | localStorage 读写 | `fcx-search.js` / `fcx-player.js` |
| 7 | 表单校验 | 登录 / 注册 / 后台表单 | blur 实时校验 + submit 汇总校验 | `fcx-auth.js` / `fcx-admin.js` |
| 8 | 滚动监听 | 页头吸顶、回到顶部、进入视口渐显 | scroll + IntersectionObserver | `fcx-common.js` |
| 9 | 歌词滚动 | 歌词逐行高亮滚动 | timeupdate 事件 | `fcx-player-page.js` |
| 10 | 播放器与进度拖拽 | 队列、播放模式、进度拖动 | pointerdown/move/up | `fcx-player.js` |

### 动画（6 处）

| # | 类型 | 位置 | 触发条件 | 时长 / 缓动 |
| --- | --- | --- | --- | --- |
| 1 | **canvas** | 播放页实时频谱（WebAudio + requestAnimationFrame） | 播放中持续 | 逐帧 |
| 2 | **animation** | 唱片封面旋转 `fcx-spin` | 播放中 | 18s linear infinite |
| 3 | **animation** | 轮播指示点呼吸 `fcx-breathe` | 当前页指示点 | 1.8s ease-in-out infinite |
| 4 | **animation** | 播放中跳动柱 `fcx-eq` | 列表项正在播放 | 1s ease-in-out infinite |
| 5 | **transition** | 卡片悬停上浮 + 阴影、按钮按压回弹 | hover / active | 0.28~0.3s cubic-bezier |
| 6 | **animation** | AI 对话打字指示 `fcx-bounce` | 等待接口返回 | 1.1s ease-in-out infinite |

### 登录与注册
- 图形验证码（后端 SVG 随机生成、5 分钟有效、一次性使用）
- 正则校验：用户名、昵称、密码长度、确认密码、手机号
- 密码 **scrypt 加盐哈希** 存储（高阶功能 1）
- token 存 localStorage，7 天有效；刷新页面登录态保持；401 统一跳登录页

### 后台管理
- 3 个实体完整增删改查 + 关键词搜索 + 分页：歌曲（10 个字段）、歌单（6 个字段）、用户（8 个字段）
- 第 4 个实体评论只读巡查
- 拦截：未登录访问 `/api/admin/*` → 401；普通用户 → 403；后台页面加载即校验角色
- 仪表盘 4 张图表全部由 `/api/admin/stat/overview` 驱动

### LLM 调用
- 目的：用自然语言描述心情 → 自动推荐 3 首歌（搜索意图识别 + 内容推荐）
- 方式：`POST /api/ai/recommend { text }` → 后端拼装 system prompt 与曲库 JSON → 调用大模型 → 解析 `{reply, songIds}` → 回查数据库返回完整歌曲
- 效果：见 `ai.html` 页面；无 Key 时使用标签匹配 + 热度加权的本地算法，功能不中断

---

## 五、接口一览（详见 `backend/fcx_interface.md`）

| 分类 | 方法 | 路径 | 说明 |
| --- | --- | --- | --- |
| 首页 | GET | `/api/home` | 分类、每日推荐、歌单、榜单、新歌、热词 |
| 列表 | GET | `/api/songs?page=&size=&category=&sort=` | 歌曲分页列表 |
| 详情 | GET | `/api/songs/:id` | 歌曲详情（歌词、评论、相似歌曲） |
| 播放 | POST | `/api/songs/:id/play` | 播放量 +1，登录用户写播放历史 |
| 歌单 | GET | `/api/playlists` `/api/playlists/:id` | 歌单列表 / 详情 |
| 搜索 | GET | `/api/search?kw=&page=` | 歌曲 + 歌单搜索 |
| 评论 | GET/POST | `/api/comments` | 评论查询 / 发表（需登录） |
| 验证码 | GET | `/api/auth/captcha` | 图形验证码（SVG DataURI） |
| 登录注册 | POST | `/api/auth/login` `/api/auth/register` | 返回 token 与用户信息 |
| 当前用户 | GET | `/api/auth/me` | 用户资料 + 收藏数 + 历史数 |
| 收藏 | GET/POST | `/api/user/favorites` `/api/user/favorites/:songId` | 收藏列表 / 切换收藏 |
| 历史 | GET | `/api/user/history` | 最近播放 |
| AI | POST | `/api/ai/recommend` | LLM 智能推荐 |
| 统计 | GET | `/api/admin/stat/overview` | 仪表盘指标与图表数据 |
| 后台 CRUD | GET/POST/PUT/DELETE | `/api/admin/songs` `/api/admin/playlists` `/api/admin/users` | 三实体增删改查（需管理员 token） |
| 评论巡查 | GET | `/api/admin/comments` | 评论只读列表 |

统一响应格式：

```json
{ "code": 0, "msg": "ok", "data": { } }
{ "code": 401, "msg": "未登录或登录已过期，请重新登录", "data": null }
```

---

## 六、素材与合规说明

- 图片：全部为项目内用脚本生成的 **SVG 矢量图**（封面 / 横幅 / 头像 / logo），无版权风险，无文字截图充当图片。
- 图标：`images/feng-icons.svg` 为自绘 SVG symbol sprite（40+ 图标），通过 `<use>` 复用，颜色随 `currentColor`。
- 音频：`audio/t01.wav ~ t08.wav` 为项目脚本合成的 PCM 示例音轨（加法合成 + 包络 + 鼓点），仅用于演示播放器功能，
  真实项目中应替换为已授权音频。
- 歌词：全部为项目原创文本，不使用任何已发行歌曲的歌词。
- 参考截图：`images/reference/`（如存在）为报告用的真实 App 参考截图，仅作页面相似度对照，不参与页面渲染。
- **项目中不存在任何 CDN 链接、外链字体或在线图标服务。**

---

## 七、发布地址

- Git 仓库：https://github.com/666619/403fengxichang.git
- 在线访问网址（部署后填写）：`https://tomato-music-XXXX.onrender.com`

### 7.1 部署到 Render（免费实例，推荐）

仓库里已经放好 `render.yaml`（Blueprint）和 `.node-version`，**不需要改任何代码**：

1. 打开 <https://dashboard.render.com/>，右上角 **New +** → **Blueprint**
2. 选择 GitHub 仓库 `666619/403fengxichang`，Branch 填 `main` → **Connect**
3. 页面会读出 `render.yaml`，直接点 **Apply**
4. 等 1~2 分钟构建完成，访问 `https://<服务名>.onrender.com` 即为线上地址
5. （可选）在该服务的 **Environment** 里填 `LLM_API_KEY`，AI 智能推荐就会真实调用大模型；不填则自动降级为本地算法

> 关于免费实例的三点说明：
> 1. **休眠**：15 分钟无请求会休眠，再次访问需等约 30 秒唤醒，属正常现象；
> 2. **数据**：SQLite 文件在容器内，重新部署或重启后会重新执行种子数据（12 首歌、6 个歌单、8 个用户、22 条播放历史）；
> 3. **监听地址**：容器内必须监听 `0.0.0.0`（`render.yaml` 已通过 `HOST` 环境变量固定），端口由 Render 注入 `PORT`，`backend/server.js` 会自动读取。

### 7.2 部署到 Netlify（静态预览站）

⚠️ Netlify 只能托管静态文件与 Serverless 函数，**跑不了常驻的 Node 服务器**，所以这里部署的是「静态预览站」：
`preview/` 目录用真实后端的数据快照渲染，页面结构、样式、交互（轮播 / tab / 搜索 / 歌词 / 播放 / 登录）与真实版本一致，
但**写操作（后台新增/修改/删除、发表评论）与真实鉴权不可用**，页面底部有「静态预览版」提示条。

1. 打开 <https://app.netlify.com/> → **Add new site** → **Import an existing project**
2. 授权 GitHub，选择仓库 `666619/403fengxichang`，Branch 选 `main`
3. Build command 留空、Publish directory 填 `preview`（`netlify.toml` 已写好，直接 Deploy 即可）
4. 几十秒后得到 `https://<站点名>.netlify.app`

预览站体验账号：`admin / 123456`、`fengxicheng / 123456`；验证码随便输入 4 位即可。

> 想要「登录 + 后台增删改查 + 图表全部真实可用」的完整版，请走 7.1 的 Render 部署（真实 Node + SQLite），
> 或本地执行 `node backend/server.js`。命令 `npm run preview:build` 可重新生成预览站的接口快照。

### 7.3 部署到 Railway（备选）

1. 打开 <https://railway.app/> → **New Project** → **Deploy from GitHub repo** → 选 `666619/403fengxichang`
2. 在 **Settings → Deploy** 把 Start Command 设为 `node backend/server.js`
3. **Variables** 里加 `HOST=0.0.0.0`（`PORT` 由 Railway 自动注入）
4. **Settings → Networking → Generate Domain**，得到 `https://<项目>.up.railway.app`

> 两个平台都是「读取仓库 → 执行 `node backend/server.js`」的模式，本项目零依赖，不需要构建步骤。

---

## 八、更新日志

| 日期 | 内容 |
| --- | --- |
| 2026-12-01 | 建立 Git 仓库、编写 AGENTS.md 项目公约，完成页面清单与接口规划 |
| 2026-12-02 | 完成 SQLite 数据库设计、8 张表与种子数据，后端接口全部跑通 |
| 2026-12-03 | 完成首页、发现音乐、歌单详情、播放页（歌词 / 频谱 / 评论） |
| 2026-12-04 | 完成登录注册、图形验证码、个人中心与 token 登录态 |
| 2026-12-05 | 完成后台 5 个页面、4 张 canvas 图表、三实体增删改查与鉴权拦截 |
| 2026-12-06 | 完成 AI 智能推荐、动画与交互打磨，按 AGENTS.md 重构目录与响应格式 |
| 2026-12-07 | 接口自测、数据与文档整理、项目报告与演示视频 |
