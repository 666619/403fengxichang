# AGENTS.md — 番茄音乐项目公约

> 姓名：冯玺成　|　学号：24001010403　|　时间：2026-12-07　|　大模型：DeepSeek-V3
> 本文件是项目的「宪法」。AI 每次新开对话都是失忆的，它不知道我们的命名习惯、目录结构、端口规则；
> 把规则写进项目根目录的 `AGENTS.md`，任何人（包括 AI 编程助手）动手前**必须先读本文件**，避免
> 一会儿叫 `userList`、一会儿叫 `users`。规则先行 → 骨架落地 → 全链路打通。

---

## 一、项目结构与技术栈

### 1.1 前端：`frontend/` 目录

- 原生 **HTML + CSS + JavaScript（ES6+）**，禁止使用任何第三方库、框架（Vue / React / jQuery / Bootstrap）与 **CDN 链接**。
- 子目录约定：

```
frontend/
├── index.html  discover.html  playlist.html  player.html  search.html
├── mine.html   login.html     register.html  about.html   ai.html   404.html
├── admin/      后台管理页面（登录、仪表盘、歌曲、歌单、用户、评论）
├── css/        样式表：fengxicheng.css（前台）、fengxicheng-admin.css（后台）
├── js/         脚本：公共模块 + 每页一个页面脚本
├── fonts/      iconfont 图标字体（本项目改用自绘 SVG symbol sprite，见 images/feng-icons.svg）
├── images/     图片与图标（covers/ banners/ avatars/ reference/）
└── audio/      音频素材
```

### 1.2 后端：`backend/` 目录

- **Node.js**，RESTful 风格，**所有接口以 `/api/` 为前缀**，统一响应体见 §四。
- 静态资源：由后端托管 `frontend/`（等价于 `express.static('frontend')`），页面与接口同源，前端只写相对路径 `/api/xxx`。
- 跨域：后端开放 **全部跨域访问（CORS）**，本配置仅用于课程作业与 Live Server 调试。
- 依赖安装（本项目按零依赖实现，若后续需要引入包）：
  ```bash
  npm config set registry https://registry.npmmirror.com   # 先换国内镜像
  npm i 包名
  ```

### 1.3 端口

- 端口固定 **8xxx**：学号 `24001010403` 后三位为 `403`，故本项目端口为 **8403**。
- 启动后访问 `http://127.0.0.1:8403/`；接口示例 `http://127.0.0.1:8403/api/home`。

### 1.4 数据库

- 数据库选用 **SQLite**（Node.js 24 内置 `node:sqlite`，文件型真实数据库，免安装、免账号密码，
  满足课程「路径 A：真实后端 + 真实数据库」的要求）。
- 数据库文件：`backend/data/tomato.db`；建表与种子数据在 `backend/db.js`，重置用 `node backend/reset-db.js`。
- **凭据与运行配置一律写入 `backend/.env`**（变量名：`PORT`、`HOST`、`DB_FILE`、`LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`），
  **不得出现在代码或本文件中**；`.env` 已加入 `.gitignore`，仓库里只保留 `backend/.env.example` 作为示例。
- 每张表建好后，**插入至少 8 条有真实业务意义的测试数据**（当前：用户 8、歌曲 12、歌单 6、
  歌单歌曲 23、收藏 12、播放历史 22、评论 9）。

---

## 二、命名与注释

### 2.1 命名

- **CSS 类名**：`fcx-` 开头，BEM 风格 `block__element--modifier`，例：`.fcx-tabbar`、`.fcx-cover-card__img`、`.fcx-btn--primary`。
- **数据库表名**：`fcx_` 开头；字段小写下划线，例：`fcx_song`、`fcx_playlist_song`、`created_at`。
- **JS 全局对象**：`FCX` / `FCX_API` / `FCX_PLAYER` / `FCX_CHART` / `FCX_ADMIN`（全大写前缀）。
- **JS 变量名、函数名**：局部变量一律驼峰，且**只在 IIFE 内部使用、不外泄**；需要跨文件共享的必须挂到 `FCX*`
  命名空间上。对外暴露的函数用动词开头：`renderSongs()`、`loadSong()`、`playAt()`、`seekByRatio()`。
- **HTML 数据属性**：`data-fcx-*`，例：`data-fcx-tabbar`、`data-fcx-mini`。
- **文件命名**：全小写英文，单词用 `-` 连接；禁止中文文件名与中文目录名。

### 2.2 文件头注释（每个 `.html` / `.css` / `.js` 必须有）

```
姓名：冯玺成 | 学号：24001010403 | 时间：2026-12-07 | 大模型：DeepSeek-V3
```

HTML 用 `<!-- … -->`，CSS/JS 用 `/** … */`，并另起一行写明「文件」与「说明」。

---

## 三、记录文件（**一律追加写入，禁止覆盖已有内容**）

| 文件 | 位置 | 追加内容 |
| --- | --- | --- |
| `fengxicheng_prompt.md` | 项目根目录 | 每次向 AI 发出开发指令后：`时间 \| 提示词全文 \| 大模型名称 \| 产出 \| 人工修改` |
| `fcx_interface.md` | `backend/` | 每次创建或修改接口后：`接口路径 \| HTTP 方法 \| 请求参数（含示例）\| 响应格式（含 JSON 示例）\| 修改时间` |
| `fcx_database.md` | `backend/` | 每次建表 / 改表 / 插入数据后：按执行顺序追加 SQL（含 INSERT），**仅凭此文件即可在新机器上完整重建数据库** |

> 为什么强调「追加写入」？`fcx_database.md` 要求能凭它重建数据库，覆盖一次就等于把建表历史删了，换台电脑就恢复不出来。

---

## 四、统一 JSON 响应格式

```json
{ "code": 0, "msg": "ok", "data": { } }
{ "code": 401, "msg": "未登录或登录已过期，请重新登录", "data": null }
```

- `code = 0` 表示成功，非 0 表示失败；`msg` 是可直接展示给用户的提示；`data` 为业务数据（失败时为 `null`）。
- 错误码约定：`400` 参数/业务校验失败、`401` 未登录、`403` 无权限、`404` 不存在、`405` 方法不支持、`409` 唯一性冲突、`500` 服务器错误。
- 所有列表接口统一分页返回：`{ "total": 12, "page": 1, "size": 10, "list": [ ] }`。

---

## 五、前端约定

1. **服务器返回的数据和错误信息必须输出到浏览器控制台**（`console.log` / `console.error`），便于联调与答辩演示。
2. **新建 HTML 页面后，必须在 `frontend/index.html` 的「全部页面」区块追加超链接入口**（页面本身就是列表/详情类的除外）。
3. 每个页面必须包含 `viewport` 声明、页头、主体、页脚；所有页面引用同一个外部样式表 `css/fengxicheng.css`。
4. 数据一律通过 `fetch` 调 `/api/*` 获取，**禁止把业务数据写死在 HTML/JS 里**。
5. 详情页必须通过 URL 传参（`playlist.html?id=3`、`player.html?id=5`），用 `URLSearchParams` 解析后请求详情接口。
6. 登录态：token 存 `localStorage`（键 `fcx_token`），请求头带 `Authorization: Bearer <token>`；接口返回 `401` 时统一清登录态并跳登录页。

---

## 六、安全与提交

1. `.env`、`node_modules/`、`backend/data/*.db`、`_tools/` 一律进 `.gitignore`，**不得提交**。
2. 密码在数据库中只存 **scrypt + 随机盐** 的哈希；任何日志、文档、截图里都不得出现明文密码。
3. Git 提交使用 Conventional Commits 前缀（`feat:` / `fix:` / `docs:` / `style:` / `refactor:` / `chore:`），
   一次提交只做一件事，**禁止一次性 push 全部代码**。
4. 大模型 API Key 只能放在 `backend/.env`、由后端读取，**严禁写进前端代码**。

---

## 七、验收清单（提交前逐项打钩）

- [ ] 根目录有 `AGENTS.md`，端口（8403）、姓名学号、前缀（fcx）均已按本项目填写
- [ ] 目录为 `frontend/` + `backend/`，`.env` 未被提交，`backend/.env.example` 存在
- [ ] 首页 `frontend/index.html` 含姓名、学号、项目名称与「全部页面」入口
- [ ] 12 个前台页面 + 6 个后台页面均可打开，`viewport` 正确，无控制台报错
- [ ] 统一响应体为 `{ code, msg, data }`，列表接口带 `total/page/size/list`
- [ ] 每张表测试数据 ≥ 8 条，`backend/fcx_database.md` 可独立重建数据库
- [ ] 未登录访问 `/api/admin/*` 返回 401，普通用户返回 403
- [ ] 三个记录文件都在**追加写入**且内容与代码一致
- [ ] 无 CDN、无框架、无中文文件名、无 `node_modules`
