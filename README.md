# 潘潘的小站 · panpan-station 2.0

个人内容站与技术社区：前端采用 React 19 + Vite + Tailwind v3 + shadcn/ui（参考《女神异闻录3 Reload》官网编辑视觉、腾讯云风格非模态悬浮 AI 助手、现代工程博客与 V2EX 风格讨论看板）；后端采用单一 Go + SQLite 同源服务，提供博客、社区、注册登录、用户头像、AI 内容安全审核与 DeepSeek 智能助手。

## 项目结构

```text
panpan-station/
├── backend/              Go + SQLite 后端服务
│   ├── main.go           同源 HTTP 服务、路由与安全响应头
│   ├── store.go          SQLite 数据层、博客、社区、回复与点赞
│   ├── auth.go           用户名/密码鉴权（PBKDF2）、头像上传、站长密钥与 QQ OAuth
│   ├── agent.go          小潘 AI 助手（DeepSeek SSE 工具循环 + 本地向导回退）
│   ├── moderation.go     论坛发帖与评论 AI 安全审核（DeepSeek fail-closed）
│   ├── legacy.go         旧站 MDX 文章幂等导入器
│   └── server_test.go    后端完整单元测试
├── frontend/             React 19 + Vite + Tailwind v3 前端
│   ├── public/           同源媒体、字体、波浪与插画资源
│   └── src/              页面（Home / Blog / Forum / EntryDetail / About / Dashboard）与组件
├── legacy-content/       从旧博客复制的 19 篇 MDX 文章快照
├── deploy/               systemd 与 Caddy 部署配置
└── start.sh              服务器服务启停辅助脚本
```

## 本地开发

```bash
# 1. 构建前端
cd frontend
npm install
npm run build
cd ..

# 2. 启动 Go 后端（在项目根目录运行，默认读取 frontend/dist）
PANPAN_IMPORT_DIR=legacy-content go -C backend run .
```

访问 `http://127.0.0.1:18080`。未配置 `DEEPSEEK_API_KEY` 时，小潘自动运行在本地检索模式，不消耗 Token。

## 测试与检查

```bash
# 后端
cd backend && go vet ./... && go test -v ./...

# 前端
cd frontend && npm run format:check && npm run build
```

## 环境配置

复制 `.env.example` 为 `.env`（仅保存在服务器，切勿提交到 Git）：

- `PANPAN_SITE_URL`：线上 HTTPS 域名（如 `https://panpan-station.top`）。
- `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`：配置后同时启用小潘智能助手与社区发帖/回复的 AI 安全审核。
- `PANPAN_ADMIN_KEY`：可选站长密钥；留空时首次启动自动生成 `.data/admin.key`。
- `QQ_APP_ID`、`QQ_APP_SECRET`、`QQ_ADMIN_OPENID`：可选 QQ 互联 OAuth。

## 服务器部署

```bash
# 交叉编译 Linux 静态二进制
cd backend && GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o ../bin/panpan-station .
cd ../frontend && npm run build
```

上传 `bin/panpan-station` 与 `frontend/dist/` 到服务器 `/home/ubuntu/workspace/panpan-station` 后：

```bash
sudo install -D -m 0644 deploy/panpan-station.service /etc/systemd/system/panpan-station.service
sudo systemctl daemon-reload
sudo systemctl enable --now panpan-station
./start.sh status
```
