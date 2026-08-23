# CI/CD 与镜像发布

SB Monitor 的 GitHub Actions 工作流位于：

```text
.github/workflows/docker-build.yml
```

## 工作流触发

当前工作流支持：

- Pull Request：执行测试和构建检查，不推送镜像。
- 推送到 `main`：执行测试、构建并发布镜像。
- 推送 `v*` 标签：构建版本镜像并发布。
- 手动 `workflow_dispatch`：从 GitHub Actions 页面手动运行。

## 构建步骤

工作流按以下顺序执行：

1. 检出 GitHub 仓库。
2. 安装 Bun 1.3.14。
3. 使用 `bun install --frozen-lockfile` 安装依赖。
4. 执行 `bun test`。
5. 执行 `bun run build`。
6. 设置 Docker Buildx 和 QEMU。
7. 登录 Docker Hub。
8. 构建 `linux/amd64` 和 `linux/arm64`。
9. 推送 Docker Hub 镜像。

测试或构建失败时不会发布镜像。

## Docker Hub Secrets

在 GitHub 仓库打开：

```text
Settings -> Secrets and variables -> Actions
```

添加：

| Secret | 说明 |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub Access Token |

不要把 Docker Hub 密码、Bot Token、RSS 代理账号密码写入仓库。

## 镜像地址

当前镜像：

```text
wyatt323/sb-monitor:latest
```

Docker Hub：

```text
https://hub.docker.com/r/wyatt323/sb-monitor
```

## 标签策略

- `main`：`latest` 和 `sha-*`。
- `v1.2.3`：`1.2.3`、`1.2` 等版本标签，具体以 metadata action 输出为准。
- Pull Request：只验证，不发布生产镜像。

## 本地构建

```bash
bun install --frozen-lockfile
bun test
bun run build
docker build -t wyatt323/sb-monitor:latest .
```

## 本地推送

```bash
docker login
docker push wyatt323/sb-monitor:latest
```

建议使用 Docker Hub Access Token 而不是账号密码。

## 发布后验证

```bash
docker pull wyatt323/sb-monitor:latest
docker image inspect wyatt323/sb-monitor:latest \
  --format '{{index .RepoDigests 0}}'
```

启动验证容器：

```bash
docker run -d --rm \
  --name sb-monitor-check \
  -p 33010:3010 \
  wyatt323/sb-monitor:latest

curl http://127.0.0.1:33010/health
docker rm -f sb-monitor-check
```

## 服务器升级

```bash
cd /root/sb-monitor
docker compose pull
docker compose up -d
docker compose ps
curl http://127.0.0.1:3010/health
```

## 回滚

如果使用版本标签：

```bash
SB_MONITOR_IMAGE=wyatt323/sb-monitor:previous-tag docker compose up -d
```

回滚应用版本前必须确认数据库迁移兼容性。生产环境建议升级前备份 `data/`。

## GitHub Actions 排查

查看最近运行：

```bash
gh run list --repo Wyatt323/sb-monitor --limit 10
```

查看失败日志：

```bash
gh run view RUN_ID --repo Wyatt323/sb-monitor --log-failed
```

常见问题：

- `DOCKERHUB_TOKEN` 缺失或过期：重新生成 Access Token 并更新 Secret。
- Docker Hub 仓库权限不足：确认账号有权推送 `wyatt323/sb-monitor`。
- Bun lockfile 不一致：本地运行 `bun install` 后提交 `bun.lock`。
- 测试失败：先在本地运行 `bun test`。
- Docker build 失败：本地运行 `docker build -t sb-monitor-check .`。

## 发布安全

- Actions 只申请必要的 `contents: read` 权限。
- 运行时数据库通过 Compose volume 持久化，不打包进镜像。
- `.env`、数据库和日志不提交到 Git。
- Bot Token、管理员 Session ID 和 Webhook Secret 不能出现在 issue、日志或 README 示例中。
