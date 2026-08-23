# SB Monitor

SB Monitor 是一个面向 `sb.sb`、也兼容标准 RSS 2.0/Atom Feed 的关键词监听与 Telegram 推送系统。它使用 Bun + Hono.js + SQLite，提供 Web 管理后台、管理员白名单订阅、Telegram Mini App 个人关键词管理、RSS 代理和持久化数据库。

## 目录

- [功能概览](#功能概览)
- [推荐部署：Docker Compose](#推荐部署docker-compose)
- [首次初始化](#首次初始化)
- [Nginx Proxy Manager 反向代理](#nginx-proxy-manager-反向代理)
- [Telegram Bot 配置](#telegram-bot-配置)
- [Telegram Mini App](#telegram-mini-app)
- [RSS 配置](#rss-配置)
- [数据、备份和恢复](#数据备份和恢复)
- [升级和回滚](#升级和回滚)
- [故障排查](#故障排查)
- [本地开发](#本地开发)
- [发布镜像](#发布镜像)

## 功能概览

- 定时抓取自定义 RSS/Atom Feed，默认每 60 秒执行一次。
- 支持 RSS URL、抓取间隔和 HTTP/HTTPS 代理在 Web 后台动态配置。
- 关键词匹配标题、摘要、正文、作者和分类。
- 支持普通关键词、正则表达式、`AND`、`OR` 和括号组合。
- 管理员可通过 Web 后台管理白名单用户和全局配置。
- 白名单用户可通过 Bot 命令管理自己的规则。
- 非白名单用户通过 Telegram Mini App 管理自己的关键词，不需要加入白名单。
- 推送使用 RSS 中的真实原帖 URL；没有有效原帖 URL 的 Feed 条目会跳过，不会伪造官网首页链接。
- SQLite 数据库持久化，容器更新不会丢失关键词、文章和 Telegram 配置。

## 推荐部署：Docker Compose

### 1. 准备部署目录

在服务器上执行：

```bash
mkdir -p /root/sb-monitor/data
cd /root/sb-monitor
curl -fsSL -o docker-compose.yml \
  https://raw.githubusercontent.com/Wyatt323/sb-monitor/main/docker-compose.yml
mkdir -p data
```

### 2. 查看 Compose 配置

```bash
docker compose config
```

默认使用 Docker Hub 镜像：

```text
wyatt323/sb-monitor:latest
```

默认端口映射：

```text
宿主机 3010 -> 容器 3010
```

### 3. 启动服务

```bash
docker compose pull
docker compose up -d
docker compose ps
```

### 4. 验证服务

```bash
curl http://127.0.0.1:3010/health
```

正常返回：

```json
{"status":"healthy"}
```

后台地址：

```text
http://服务器IP:3010/
```

Mini App 页面：

```text
http://服务器IP:3010/mini-app
```

> Mini App 真正运行必须使用 HTTPS，并且必须从 Telegram Bot 内打开。直接浏览器访问只能查看页面，API 会拒绝没有 Telegram `initData` 的请求。

## 首次初始化

1. 打开后台地址。
2. 在初始化页创建管理员账号。
3. 登录后台。
4. 进入 Telegram 设置并填写 Bot Token。
5. 进入 RSS 配置，填写实际 Feed URL。
6. 点击“测试连接”。
7. 设置抓取间隔和代理（如需要）。
8. 手动执行一次 RSS 抓取，确认文章列表中的原帖地址正确。

Bot Token 只保存在数据库中，不建议写入 Git 仓库、Compose 文件或公开日志。

## Nginx Proxy Manager 反向代理

如果使用 Nginx Proxy Manager，创建一个 Proxy Host：

| 配置项 | 值 |
|---|---|
| Domain Names | 你的域名，例如 `sbm.example.com` |
| Scheme | `http` |
| Forward Hostname/IP | `127.0.0.1` 或宿主机内网 IP |
| Forward Port | `3010` |
| Websockets Support | 开启 |

在 SSL 选项中：

1. 申请 Let's Encrypt 证书。
2. 开启 `Force SSL`。
3. 确认 HTTPS 可访问。

完成后：

```text
后台：https://你的域名/
Mini App：https://你的域名/mini-app
健康检查：https://你的域名/health
```

Cloudflare 代理可以使用，但必须确保 Telegram 能通过 HTTPS 访问 Mini App 页面和 API。

## Telegram Bot 配置

### 创建 Bot

1. 打开 [@BotFather](https://t.me/BotFather)。
2. 发送 `/newbot` 创建 Bot。
3. 保存 Bot Token。
4. 在 SB Monitor 后台 Telegram 设置中填写 Token。
5. 选择 Polling 或 Webhook 模式。

### Polling 模式

适合没有公网 HTTPS 的环境。Bot 主动连接 Telegram，不需要配置 Webhook 域名。

### Webhook 模式

适合已有 HTTPS 域名的生产环境。Webhook 地址通常为：

```text
https://你的域名/telegram/webhook
```

设置后检查：

```bash
curl https://你的域名/health
```

### 白名单用户

管理员在后台填写允许使用 Bot 命令的 Telegram ID，多个 ID 可以用逗号、空格或换行分隔。

白名单用户可以使用：

```text
/start
/list
/add
/del
/post
/stop
/resume
```

非白名单用户发送这些命令时，Bot 会引导其使用 Mini App，不会允许通过命令直接写入关键词。

## Telegram Mini App

Mini App 允许任何 Telegram 用户管理属于自己的关键词，不需要管理员白名单。

### 设置 Bot 菜单按钮

先确保：

- 域名已经 HTTPS 反代到宿主机 `3010`。
- 后台已保存 Bot Token。
- `https://你的域名/mini-app` 可以打开。

登录后台后，在浏览器开发者工具 Console 执行：

```javascript
fetch('/api/webhook/setup-mini-app', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('sessionId')}`
  },
  body: JSON.stringify({
    url: 'https://你的域名/mini-app'
  })
}).then(r => r.json()).then(console.log)
```

也可以直接调用：

```bash
curl -X POST https://你的域名/api/webhook/setup-mini-app \
  -H 'Authorization: Bearer 管理员SessionID' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://你的域名/mini-app"}'
```

成功后，Bot 菜单会出现“关键词管理”。用户点击后可以：

- 添加个人关键词。
- 查看自己的关键词。
- 删除自己的关键词。
- 接收命中后的 Telegram 推送。

服务端使用 Bot Token 验证 Telegram `initData`，并使用 Telegram 用户 ID 隔离数据。普通浏览器没有这段签名数据，因此不能直接操作 API。

## RSS 配置

RSS 配置在后台动态保存到 SQLite，不需要修改 Compose 文件：

- RSS 源地址：标准 RSS 2.0 或 Atom Feed URL。
- 抓取间隔：10 到 3600 秒。
- 代理：可选 HTTP/HTTPS 代理。

配置后：

1. 点击“测试连接”。
2. 保存配置。
3. 点击“重启 RSS 任务”。
4. 点击手动抓取。
5. 在文章列表确认标题、时间和原帖链接。

### 原帖链接要求

每个 RSS 条目必须提供真实文章 URL：

```xml
<link>https://sb.sb/t/556/</link>
```

Atom 也支持：

```xml
<link href="https://sb.sb/t/556/" />
```

项目会把真实 URL 保存到 `posts.source_url`，并沿着待推送队列传递到 Telegram。没有真实 URL 的条目会被跳过并记录日志，不会使用 `https://sb.sb/` 作为替代链接。

## 数据、备份和恢复

### 持久化目录

Compose 默认挂载：

```text
./data:/usr/src/app/data
```

数据库文件：

```text
./data/sb-monitor.db
```

不要删除 `data/`，否则会丢失管理员账号、Bot Token、关键词、历史文章和推送状态。

### 备份

```bash
cd /root/sb-monitor
docker compose stop sb-monitor
tar czf sb-monitor-data-$(date +%Y%m%d-%H%M%S).tar.gz data/
docker compose start sb-monitor
```

### 恢复

```bash
cd /root/sb-monitor
docker compose down
mv data data.before-restore-$(date +%Y%m%d-%H%M%S)
mkdir -p data
tar xzf sb-monitor-data-YYYYMMDD-HHMMSS.tar.gz
docker compose up -d
```

### 日志

Docker 默认保留 JSON 日志，限制为每个文件 10 MB、最多 3 个文件。查看日志：

```bash
docker compose logs -f --tail=200 sb-monitor
```

## 升级和回滚

### 升级到最新版本

```bash
cd /root/sb-monitor
docker compose pull
docker compose up -d
docker compose ps
curl http://127.0.0.1:3010/health
```

数据库迁移会在启动时自动执行，迁移是幂等的。

### 固定版本

生产环境可以在 `.env` 中固定镜像标签：

```env
SB_MONITOR_IMAGE=wyatt323/sb-monitor:latest
```

也可以使用指定版本标签或 SHA 标签，避免每次启动自动变化。

### 回滚

```bash
cd /root/sb-monitor
SB_MONITOR_IMAGE=wyatt323/sb-monitor:previous-tag docker compose up -d
```

回滚前先备份 `data/`。不要使用旧版本覆盖已经执行的新数据库迁移，除非确认旧版本兼容当前 schema。

## 故障排查

### 容器未启动

```bash
docker compose ps
docker compose logs --tail=200 sb-monitor
```

### 端口冲突

```bash
ss -ltnp | grep ':3010'
```

修改宿主机端口映射，例如：

```yaml
ports:
  - "3011:3010"
```

反向代理也要改成 `3011`。

### Nginx 502

检查：

```bash
curl http://127.0.0.1:3010/health
docker compose ps
```

NPM 的 Forward Port 必须是宿主机映射端口，而不是容器内部端口以外的随机端口。

### Mini App 身份验证失败

确认：

- 用户是从 Telegram Bot 菜单打开 Mini App。
- Bot Token 已保存到当前运行容器使用的数据库。
- Mini App URL 使用 HTTPS。
- NPM 没有把 `/mini-app` 或 `/api/mini-app/*` 代理到其他服务。
- 更新镜像后已经执行 `docker compose pull && docker compose up -d`。

### Bot 无响应

```bash
docker compose logs --tail=200 sb-monitor | grep -i telegram
```

检查 Bot Token、Polling/Webhook 模式是否冲突。Polling 和 Webhook 不应同时使用。

### RSS 能抓取但 Telegram 没有原帖链接

先确认后台文章列表中的原帖链接，再手动抓取一次：

```bash
curl -X POST https://你的域名/api/rss/fetch \
  -H 'Authorization: Bearer 管理员SessionID'
```

如果后台有真实 URL，最新版本会把 `source_url` 传入待推送队列和 Telegram 消息。更新镜像后仍看到旧行为，先确认：

```bash
docker compose pull
docker compose up -d
docker compose images
```

### RSS 抓取失败

检查 RSS URL 是否可访问、代理是否正确、服务端 DNS 和 HTTPS 是否正常：

```bash
curl -I '你的RSS地址'
```

### 重置数据库

这是破坏性操作，会删除管理员、关键词、文章和 Telegram 配置。执行前必须备份：

```bash
cp -a data data.before-reset-$(date +%Y%m%d-%H%M%S)
docker compose exec sb-monitor bun run db:reset
```

## 本地开发

需要 Bun 1.3.x 或兼容版本：

```bash
git clone https://github.com/Wyatt323/sb-monitor.git
cd sb-monitor
bun install
cp .env.example .env
bun run db:migrate
bun run dev
```

开发地址：

```text
http://127.0.0.1:3010
```

测试和构建：

```bash
bun test
bun run build
```

## 发布镜像

本地构建并推送 Docker Hub：

```bash
docker login
docker build -t wyatt323/sb-monitor:latest .
docker push wyatt323/sb-monitor:latest
```

GitHub Actions 会在推送到 `main` 或版本标签时执行测试和构建。若需要自动推送 Docker Hub，在仓库 Secrets 中配置：

| Secret | 说明 |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub Access Token，不要使用密码 |

当前默认发布镜像：

```text
wyatt323/sb-monitor:latest
```

## 相关文档

- [Docker 详细部署指南](docs/Docker.md)
- [CI/CD 说明](docs/CI-CD.md)
- [API 文档](API.md)
- [图标目录说明](public/icons/README.md)
- [GitHub 仓库](https://github.com/Wyatt323/sb-monitor)
- [Docker Hub](https://hub.docker.com/r/wyatt323/sb-monitor)

## 许可证

MIT
