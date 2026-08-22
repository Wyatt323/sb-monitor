# SB Monitor

基于原 `nodeseeker-docker` 改造的通用 RSS 关键词监听器，面向 `sb.sb` 使用，也支持任何标准 RSS 2.0 或 Atom Feed。

## 功能

- 自定义 RSS/Atom 地址、抓取间隔和 HTTP/HTTPS 代理
- 标题、摘要、作者、分类关键词匹配
- 支持 AND、OR、正则表达式规则
- Web 控制台管理订阅和 RSS 配置
- Telegram 多用户独立推送
- Telegram Mini App：无需白名单即可管理自己的关键词
- SQLite 数据持久化
- 保留 RSS 原始文章链接，兼容没有统一数字帖子 ID 的论坛

## Docker Compose 部署

```bash
mkdir -p sb-monitor/data
cd sb-monitor
curl -fsSL -o docker-compose.yml https://raw.githubusercontent.com/Wyatt323/sb-monitor/main/docker-compose.yml
# 可选：创建 .env，设置 SB_MONITOR_IMAGE、RSS_URL、CORS_ORIGINS
mkdir -p data
docker compose up -d
```

### Telegram Mini App

Mini App 地址为 `https://你的域名/mini-app`，必须使用 HTTPS。配置 Bot Token 后，用管理员 Session 调用以下接口设置 Bot 菜单按钮：

```bash
curl -X POST https://你的域名/api/webhook/setup-mini-app \
  -H 'Authorization: Bearer 管理员SessionID' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://你的域名/mini-app"}'
```

用户从 Telegram Bot 菜单打开 Mini App 后，可以添加和删除自己的关键词，不需要加入管理员白名单。服务端使用 Telegram Bot Token 校验 `initData`，每个用户只能访问自己的规则。

访问 `http://服务器IP:3010`，首次创建管理员后，在“设置 -> RSS 配置”中填入 sb.sb 实际 RSS 地址，点击“测试连接”，然后保存。

> 由于 sb.sb 当前对本机网页访问返回 403，项目不硬编码未经确认的 RSS 路径。只要 Feed 返回标准 RSS 2.0 或 Atom XML，即可直接使用。

## 本地开发

需要 Bun：

```bash
bun install
bun run db:migrate
bun run dev
```

测试和构建：

```bash
bun test
bun run build
```

# SB Monitor Docker 多用户版

[![Docker Build](https://github.com/Wyatt323/nodeseeker-docker/actions/workflows/docker-build.yml/badge.svg)](https://github.com/Wyatt323/nodeseeker-docker/actions/workflows/docker-build.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Docker Hub](https://img.shields.io/docker/v/wyatt323/nodeseeker?label=Docker%20Hub)](https://hub.docker.com/r/wyatt323/nodeseeker)
[![Bun](https://img.shields.io/badge/Bun-1.0+-ff69b4.svg)](https://bun.sh/)

基于 **Bun + Hono.js + SQLite** 的 NodeSeek 社区 RSS 监控与 Telegram 推送系统。

## ✨ 功能特性

| 功能 | 说明 |
|------|------|
| 🔄 自动 RSS 抓取 | 定时抓取 NodeSeek 社区 RSS，支持自定义间隔与代理 |
| 🎯 智能关键词匹配 | 多关键词组合 + 正则表达式，按创建者/分类过滤 |
| 📱 Telegram 多用户推送 | 白名单内每位用户独立关键词、暂停状态、失败重试与单独推送 |
| 🤖 Bot 关键词管理 | 用户可通过 `/add`、`/list`、`/del` 管理自己的关键词 |
| 🧩 布尔关键词规则 | 支持独立关键词、显式 `AND`、括号内 `OR` 组合匹配 |
| 📨 富文本帖子推送 | 标题、命中规则、原帖链接和 NodeSeek 网页预览卡片 |
| 🌐 Web 控制台 | RESTful API + 可视化管理界面 |
| 🔐 安全认证 | JWT 认证 + 密码加密存储 |
| 📊 实时统计 | 推送统计与系统监控 |
| 📲 PWA 支持 | 离线访问、安装到桌面、推送通知 |

## 🚀 快速开始

### Docker 部署（推荐）

```bash
docker run -d \
  --name nodeseeker \
  -p 3010:3010 \
  -v "$(pwd)/data:/usr/src/app/data" \
  wyatt323/nodeseeker:latest
```

访问 http://localhost:3010，首次使用时创建管理员账户即可。

### Docker Compose

只需要创建部署目录并下载一个 `docker-compose.yml`，无需克隆整个仓库。Compose 会直接拉取 GitHub Actions 构建的多架构镜像 `wyatt323/nodeseeker:latest`。

```bash
mkdir -p nodeseeker
cd nodeseeker
curl -fsSL -o docker-compose.yml \
  https://raw.githubusercontent.com/Wyatt323/nodeseeker-docker/main/docker-compose.yml
mkdir -p data
docker compose up -d
```

数据库会持久化到当前项目目录的 `./data/nodeseeker.db`，删除或更新容器不会丢失数据。备份时直接备份 `data/` 目录即可。

> 生产环境请使用 `docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d`，详见 [Docker 部署文档](docs/Docker.md)。

### 本地开发

```bash
# 安装依赖（需要 Bun 1.0+）
bun install

# 配置环境变量
cp .env.example .env

# 启动开发服务器（热重载）
bun run dev
```

<details>
<summary>更多开发命令</summary>

```bash
bun run dev          # 开发模式（热重载）
bun run build        # 构建项目
bun run start        # 生产模式
bun run db:migrate   # 数据库迁移
bun test             # 运行测试
```

</details>

## ⚙️ 配置

无需任何环境变量即可运行，**开箱即用**。可选配置见 [.env.example](.env.example)：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3010` | 服务端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `CORS_ORIGINS` | `http://localhost:3010` | 允许的跨域源 |
| `RSS_CHECK_ENABLED` | `true` | 是否启用定时抓取 |
| `RSS_TIMEOUT` | `10000` | RSS 请求超时（ms） |

> **RSS 源地址、抓取间隔、代理** 等配置已迁移到数据库，可在 Web 控制台 → **基础设置** 中动态修改。

## 🔧 初始化配置

1. 访问 http://localhost:3010，创建管理员账户
2. **配置 Telegram Bot 与用户白名单**（可选）：
   - 在 Telegram 中通过 [@BotFather](https://t.me/BotFather) 创建 Bot 并获取 Token
   - 控制台 → Telegram：填写 Bot Token
   - 在“允许使用 Bot 的 Telegram ID”中填写多个 ID（逗号、空格或换行分隔）
   - 推荐选择 **Polling**，不需要公网 HTTPS 域名；服务重启后会自动恢复 Polling
   - 使用 Webhook 时，建议在 `.env` 设置 `TELEGRAM_WEBHOOK_SECRET`，系统会校验 Telegram secret token
   - 每位白名单用户私聊 Bot 发送 `/start`，之后只能看到和修改自己的关键词
3. **配置 RSS 源**（可选）：
   - 控制台 → 基础设置 → RSS 抓取设置
   - 可修改源地址、间隔、代理，支持 **测试连接**

## 🤖 Telegram Bot 命令

Bot 启动时会自动注册以下命令到 Telegram 命令菜单；发送 `/commands` 或 `/help` 也会返回完整功能说明。

| 命令 | 说明 |
|------|------|
| `/start` | 白名单用户启用自己的独立订阅空间 |
| `/getme` | 查看自己的 Telegram ID 和授权状态 |
| `/commands` / `/help` | 显示 Bot 的全部命令 |
| `/list` | 按规则列出自己的关键词；每条规则使用 Telegram 代码格式，点击即可复制，不显示内部 ID |
| `/add 关键词1 关键词2 关键词3` | 分别添加多条独立规则，匹配任意一个就会推送 |
| `/add 关键词1 AND 关键词2` | 添加一条 AND 组合规则，所有关键词都要匹配 |
| `/add 关键词1 AND (选项1 OR 选项2)` | 添加 AND + OR 组合规则，括号内任意一个匹配即可 |
| `/del 具体关键词` | 按关键词删除，只影响自己的订阅 |
| `/post` | 查看最近文章 |
| `/stop` / `/resume` | 只暂停 / 恢复自己的推送 |
| `/unbind` | 清除自己的运行时绑定 |

<details>
<summary>关键词匹配格式</summary>

**普通字符串**：`JavaScript` — 匹配包含该文本的内容

**正则表达式**：
- `/javascript/i` — 不区分大小写
- `/\d{4}年/` — 匹配 4 位数字 + "年"
- `regex:新特性|特性` — `regex:` 前缀

```bash
# 示例
/add 你好 我好 大家好
# 分别添加“你好”“我好”“大家好”三条独立规则，任意一个匹配就会推送

/add 你好 AND 我好 AND 大家好
# 添加一条组合规则，三个关键词必须同时匹配才会推送

/del 我好                     # 删除具体关键词
/add 重置 AND (chatgpt OR gpt OR codex)
# 上一条表示：必须出现“重置”，并且还要出现 chatgpt、gpt、codex 中任意一个
/add /javascript/i React       # 混合使用
/add regex:AI|人工智能 深度学习    # regex: 前缀
/add /\d+\.?\d*GB/ 内存         # 匹配规格
```

</details>

## 📨 Telegram 推送样式

匹配成功后，Bot 使用 Telegram HTML 富文本发送消息：

```text
🔔 标题：帖子标题

📌 匹配：重置 AND (chatgpt OR gpt OR codex)

🔗 点击查看原帖 →
```

- “标题”和“匹配”只使用粗体，不使用下划线。
- “匹配”显示完整的人类可读规则，不会暴露数据库 ID 或内部 `or:` 编码。
- “点击查看原帖”是可点击链接。
- Telegram 会在消息底部自动生成 NodeSeek 网页预览卡片，并优先使用右侧小缩略图布局。
- 标题和规则会进行 HTML 转义，避免 RSS 内容破坏消息格式。
- 网页预览最终样式由 Telegram 客户端和 NodeSeek 页面元数据决定，不同客户端可能略有差异。

## 🐳 GitHub Actions 发布到 Docker Hub

仓库已包含 `.github/workflows/docker-build.yml`：Pull Request 会执行测试和构建；推送到 `main` 或 `v*` 标签时，会构建 `linux/amd64` 与 `linux/arm64` 镜像并推送 Docker Hub。

在 GitHub 仓库 **Settings → Secrets and variables → Actions** 添加：

| Secret | 值 |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub 的 Access Token（不要使用账号密码） |

默认镜像名是 `<DOCKERHUB_USERNAME>/nodeseeker`。`main` 会发布 `latest` 和 `sha-*`；`v1.2.3` 标签还会发布 `v1.2.3`、`1.2.3`、`1.2`。

## 📁 项目结构

```
src/
├── config/          # 配置文件
├── components/      # React 组件
├── database/        # 数据库迁移
├── routes/          # API 路由
├── services/        # 业务逻辑服务
├── types/           # TypeScript 类型
└── utils/           # 工具函数
```

## 🔧 故障排除

| 问题 | 解决方案 |
|------|----------|
| 端口冲突 | 修改 `.env` 中的 `PORT` |
| 数据库权限 | 确保 `data/` 目录有写权限 |
| Telegram Bot 无响应 | 检查 Token 并发送 `/start` 绑定 |
| RSS 抓取失败 | 检查网络 / RSS 源可用性 / 代理设置 |
| RSS 配置不生效 | 修改间隔后点击 **重启任务** |

```bash
# 诊断命令
docker-compose logs nodeseeker    # 查看日志
curl http://localhost:3010/health # 健康检查
```

## 📚 更多文档

| 文档 | 说明 |
|------|------|
| [Docker 部署指南](docs/Docker.md) | 详细的 Docker / Compose / 生产部署说明 |
| [API 文档](API.md) | 完整的 RESTful API 接口文档 |
| [PWA 文档](PWA.md) | PWA 功能、离线缓存、推送通知 |
| [PWA 快速入门](PWA-QUICKSTART.md) | PWA 安装与验证 |

## 🙏 技术栈

[Bun](https://bun.sh/) · [Hono.js](https://hono.dev/) · [SQLite](https://sqlite.org/) · [grammY](https://grammy.dev/)

## 📄 许可证

[MIT](LICENSE)
