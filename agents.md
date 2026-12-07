# agents.md — 番茄音乐项目规则（AI 与人类协作者共同遵守）

> 作者：冯玺成　学号：24001010403　班级：24004
> 课程：《高级网页设计I》三级项目　更新时间：2026-12-07
> 本文件是项目的「规则说明书」。任何人（包括 AI 编程助手）在修改本项目之前，必须先读本文件。

---

## 1. 项目定位

| 项 | 内容 |
| --- | --- |
| 项目名称 | 番茄音乐 的模仿与制作 |
| 选题来源 | 自拟题目（参考真实 App「番茄音乐（原畅听音乐）」） |
| 所选端 | 移动端（基准设计宽度 375px，容器最大 480px，不要求响应式，但做了桌面居中适配） |
| 后端路径 | **路径 A：真实后端 + 真实数据库**（Node.js 内置 `node:http` + `node:sqlite`，零第三方依赖） |
| 禁止项 | 禁止 Vue / React / jQuery / Bootstrap / 任何 UI 框架、CSS 框架、CDN 远程资源 |

---

## 2. 命名约定（强制）

### 2.1 前缀

所有自定义类名、变量、函数、表名、接口字段 **统一以本人姓名拼音首字母 `fcx`（冯玺成）开头**：

- CSS 类名：`fcx-` + 语义，例：`.fcx-tabbar`、`.fcx-song__cover`、`.fcx-player__mask`
- JavaScript 全局对象：`FCX`（公共工具）、`FCX_API`（接口层）、`FCX_PLAYER`（播放器）、`FCX_CHART`（图表）、`FCX_ADMIN`（后台）
- HTML 数据属性：`data-fcx-*`，例：`data-fcx-tabbar`、`data-fcx-mini`
- 数据库表名：`fcx_` + 实体，例：`fcx_user`、`fcx_song`、`fcx_playlist`
- 数据库字段：小写下划线，例：`created_at`、`password_hash`

### 2.2 其它命名规范

| 类型 | 规范 | 示例 |
| --- | --- | --- |
| HTML 文件 | 小写英文，单词用 `-` 连接 | `index.html`、`playlist.html` |
| CSS 文件 | 姓名全拼 | `fengxicheng.css`、`fengxicheng-admin.css` |
| JS 文件 | `fcx-` + 模块名 | `fcx-api.js`、`fcx-admin-songs.js` |
| CSS 类 | BEM 风格：`block__element--modifier` | `.fcx-cover-card__img`、`.fcx-btn--primary` |
| 函数 | 小驼峰，动词开头 | `renderSongs()`、`loadSong()`、`playAt()` |
| 常量 | 全大写 + 下划线 | `PAGE_SIZE`、`TOKEN_KEY`、`MOOD_MAP` |
| 接口路径 | 小写英文复数名词 | `/api/songs`、`/api/playlists/:id` |

---

## 3. 目录约定

```
tomato-music/
├── index.html ... ai.html, 404.html   前台页面（禁止放在子目录）
├── admin/                             后台管理页面（5 个）
├── css/                               样式（全局一个前台样式表 + 一个后台样式表）
├── js/                                脚本（每页一个页面脚本 + 公共模块）
├── images/                            图片与图标（covers/ banners/ avatars/ + 图标 sprite）
├── audio/                             音频素材
├── data/                              种子 JSON（仅用于初始化数据库，页面不直接读）
├── backend/                           后端源码与 SQLite 数据库文件
├── agents.md  README.md               项目规则与说明
├── 24001010403-冯玺成-*.md            三份过程文档（提示词 / 接口 / 数据库）
└── .gitignore  package.json
```

**规则**

1. 前端页面只调用 `/api/*`，**不得**在前端写死业务数据；数据一律来自接口。
2. 后端只通过 `backend/db.js` 访问数据库，其它模块不得直接 `new DatabaseSync()`。
3. 新增静态资源必须放进 `images/`、`audio/`，**不得**引用任何外链。
4. 所有文件名、目录名使用英文，禁止中文文件名。

---

## 4. 代码风格

1. **HTML**：语义化标签（`header/main/section/footer/nav`），每个页面必须有 `viewport`、`页头`、`主体`、`页脚`，图片必须有 `alt`。
2. **CSS**：移动端优先；使用 Flex / Grid 布局，**禁止 float**；颜色、圆角、阴影统一用 `:root` 自定义属性；不使用 `id` 选择器写样式；`transition` / `animation` 必须写明时长与缓动。
3. **JavaScript**：使用 `'use strict'`；每个文件用 IIFE 包裹避免全局污染；DOM 查询统一走 `FCX.$` / `FCX.$$`；事件绑定统一用 `addEventListener`；异步统一用 `fetch` + `Promise`；禁止 `document.write`、禁止行内 `onclick`。
4. **文件头注释**：每个 `.html` / `.css` / `.js` 文件顶部必须写「文件、作者、学号、时间、说明」五项。
5. **后端**：统一响应体 `{ code, message, data }`；`code=0` 成功、`400` 参数错误、`401` 未登录、`403` 无权限、`404` 不存在、`500` 服务器错误；所有写操作必须校验 token。

---

## 5. AI 使用约定

1. 使用 AI 编程助手时，**先在本文件中确认规范，再让 AI 生成代码**；生成结果必须人工逐行读懂并实测。
2. 每次向 AI 提问后，把「时间 + 模型 + 提示词 + 产出 + 人工修改」追加到 `24001010403-冯玺成-prompt.md`，**只追加不覆盖**，总数不少于 10 条。
3. AI 生成的代码在提交前必须自查：
   - 是否出现 CDN 链接（禁止）
   - 是否使用了框架（禁止）
   - 命名是否符合第 2 节（必须）
   - 是否能在 `node backend/server.js` 下真实跑通（必须）
4. 密钥（如 `LLM_API_KEY`）**只允许放在环境变量或 `.env`（不入库）**，禁止写进前端。

---

## 6. 提交约定

1. `git commit` 使用 Conventional Commits 前缀：`feat:` 新功能、`fix:` 修复、`docs:` 文档、`style:` 样式、`refactor:` 重构、`chore:` 杂项。
2. 一次提交只做一件事，提交信息示例：`feat: 完成首页轮播与每日推荐渲染`。
3. **禁止一次性 push 全部代码**，禁止提交 `node_modules/`、`.env`、`backend/data/*.db`。

---

## 7. 自查清单（提交前逐项打勾）

- [ ] 10 个前台页面（含 404 页）+ 5 个后台页面均可打开，无 404、无控制台报错
- [ ] `viewport` 正确，页面在 390px 宽度下排版正常
- [ ] 至少 1 个页面高精度还原参考 App（本项目的播放页）
- [ ] 6 个以上 JS 效果、3 处以上动画可用
- [ ] 列表页 → 详情页通过 URL 传参（`?id=`）加载
- [ ] 未登录访问 `/api/admin/*` 返回 401，普通用户返回 403
- [ ] 图表数据来自 `/api/admin/stat/overview`，无写死
- [ ] 无 CDN、无框架、无中文文件名、无 `node_modules`
- [ ] 三份过程文档齐全（提示词 / 接口 / 数据库）
