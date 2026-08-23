# Docker 部署指南

本文是 SB Monitor 的完整生产部署手册。项目推荐使用 Docker Compose，直接拉取 Docker Hub 镜像，不需要在服务器安装 Bun，也不需要克隆源代码。

## 部署前检查

服务器需要：

- Linux VPS 或其他能运行 Docker 的主机。
- Docker Engine 20.10+。
- Docker Compose V2，命令为 `docker compose`。
- 服务器开放或反代应用端口。
- Telegram Bot Token（需要 Telegram 推送时）。
- RSS/Atom Feed URL。

检查版本：

```bash
docker --version
docker compose version
```

## 标准部署

```bash
mkdir -p /root/sb-monitor/data
cd /root/sb-monitor
curl -fsSL -o docker-compose.yml \
  https://raw.githubusercontent.com/Wyatt323/sb-monitor/main/docker-compose.yml
mkdir -p data
docker compose config
docker compose pull
docker compose up -d
```

服务名称为 `sb-monitor`，默认镜像为：

```text
wyatt323/sb-monitor:latest
```

默认端口：

```text
127.0.0.1:3010 -> 容器 3010
```

验证：

```bash
docker compose ps
curl http://127.0.0.1:3010/health
```

## Compose 配置说明

```yaml
services:
  sb-monitor:
    image: wyatt323/sb-monitor:latest
    ports:
      - "3010:3010"
    volumes:
      - ./data:/usr/src/app/data
```

关键点：

- `pull_policy: always`：启动时检查最新镜像。
- `restart: unless-stopped`：服务器重启后自动恢复。
- `./data`：保存 SQLite 数据库，不能删除。
- 健康检查：访问容器内 `/health`。
- 日志：每个日志文件最大 10 MB，最多 3 个文件。

## 首次初始化

打开：

```text
http://服务器IP:3010/
```

首次启动会进入初始化页面：

1. 创建管理员用户名和密码。
2. 登录 Web 后台。
3. 在 Telegram 设置中填写 Bot Token。
4. 在 RSS 配置中填写 RSS/Atom 地址。
5. 点击测试连接并保存。
6. 手动抓取一次 RSS，确认文章和原帖 URL。

## Nginx Proxy Manager

创建 Proxy Host：

| 字段 | 值 |
|---|---|
| Domain Names | `sbm.example.com` |
| Scheme | `http` |
| Forward Hostname/IP | `127.0.0.1` 或宿主机内网 IP |
| Forward Port | `3010` |
| Websockets Support | 开启 |

SSL：

1. 申请 Let's Encrypt Certificate。
2. 开启 `Force SSL`。
3. 确认 `https://你的域名/health` 返回健康状态。

应用页面：

```text
https://你的域名/
https://你的域名/mini-app
```

## Telegram 配置

### Bot Token

通过 [@BotFather](https://t.me/BotFather) 创建 Bot，复制 Token 到后台 Telegram 设置。

### Polling

Polling 不需要公网 HTTPS，适合内网或测试环境。不要同时使用 Webhook。

### Webhook

Webhook 需要公网 HTTPS，常见地址：

```text
https://你的域名/telegram/webhook
```

如果使用 Webhook，建议设置 `TELEGRAM_WEBHOOK_SECRET`，避免未授权请求伪造 Telegram 回调。

### 白名单

管理员在后台填写 Telegram ID 白名单。白名单用户可以通过 Bot 命令管理自己的订阅。

未在白名单中的用户发送命令时，Bot 会提示使用 Mini App，不会通过命令写入关键词。

## Mini App 配置

Mini App 页面路径：

```text
https://你的域名/mini-app
```

要求：

- 必须 HTTPS。
- 必须从 Telegram Bot 菜单打开。
- 普通浏览器没有 Telegram `initData`，不能操作 API。
- 用户不需要加入管理员白名单。

配置 Bot 菜单按钮：

```bash
curl -X POST https://你的域名/api/webhook/setup-mini-app \
  -H 'Authorization: Bearer 管理员SessionID' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://你的域名/mini-app"}'
```

也可以登录后台后在浏览器 Console 执行：

```javascript
fetch('/api/webhook/setup-mini-app', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('sessionId')}`
  },
  body: JSON.stringify({ url: 'https://你的域名/mini-app' })
}).then(r => r.json()).then(console.log)
```

## RSS 配置

后台 RSS 配置支持：

- RSS 2.0。
- Atom。
- 标准 XML `<link>https://sb.sb/t/556/</link>`。
- Atom `<link href="https://sb.sb/t/556/" />`。
- 自定义抓取间隔。
- HTTP/HTTPS 代理。

正确的 RSS 条目必须有真实帖子 URL。项目会保存到 `posts.source_url`，并传递到 Telegram 待推送队列。不会用论坛首页替代文章链接。

配置后建议：

```bash
curl -X POST https://你的域名/api/rss/fetch \
  -H 'Authorization: Bearer 管理员SessionID'
```

## 升级

```bash
cd /root/sb-monitor
docker compose pull
docker compose up -d
docker compose ps
curl http://127.0.0.1:3010/health
```

启动时会自动执行数据库迁移，迁移记录保存在数据库 `migrations` 表。

## 固定镜像版本

```bash
SB_MONITOR_IMAGE=wyatt323/sb-monitor:latest docker compose up -d
```

也可以复制 `.env.example` 为 `.env`，设置：

```env
SB_MONITOR_IMAGE=wyatt323/sb-monitor:latest
```

## 备份

```bash
cd /root/sb-monitor
docker compose stop sb-monitor
tar czf sb-monitor-data-$(date +%Y%m%d-%H%M%S).tar.gz data/
docker compose start sb-monitor
```

备份内容包含：

- 管理员账号和加密密码。
- Telegram Bot Token 和模式配置。
- Telegram 白名单和用户状态。
- 关键词订阅。
- RSS 文章和真实原帖 URL。
- 推送状态和失败重试记录。

## 恢复

```bash
cd /root/sb-monitor
docker compose down
mv data data.before-restore-$(date +%Y%m%d-%H%M%S)
mkdir -p data
tar xzf sb-monitor-data-YYYYMMDD-HHMMSS.tar.gz
docker compose up -d
```

## 故障排查

### 容器状态

```bash
docker compose ps
docker compose logs --tail=200 sb-monitor
```

### 端口

```bash
ss -ltnp | grep ':3010'
```

### NPM 502

```bash
curl http://127.0.0.1:3010/health
```

如果本机健康检查正常，检查 NPM Forward Port 是否填写 `3010`，以及 NPM 是否运行在独立容器网络中。

### Bot 不响应

确认 Bot Token、Polling/Webhook 模式和白名单。不要同时启用 Polling 和 Webhook。

### Mini App 身份验证失败

确认用户从 Telegram Bot 菜单进入，域名使用 HTTPS，Bot Token 已保存，并且 `/api/mini-app/*` 没有被其他反代规则覆盖。

### RSS 能抓取但推送没有原帖链接

确认后台文章列表有真实 URL，然后更新到最新镜像：

```bash
docker compose pull
docker compose up -d
docker compose images
```

当前版本会把 `source_url` 从文章表传递到待推送 JSON 和 Telegram 消息。

## 卸载

只删除容器和网络、保留数据：

```bash
docker compose down
```

彻底删除数据前先备份：

```bash
tar czf sb-monitor-final-backup.tar.gz data/
rm -rf data
```
