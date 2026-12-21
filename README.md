# 潘潘的小站 · panpan-station 2.0

潘潘的个人博客与技术社区，使用 React 19、Vite、Tailwind CSS 和 Go + SQLite 同源服务。

## 站点体验

- 首次打开首页会播放问候语和海浪开场。从内页返回时直接播放下水视频，随后进入循环画面。可以手动跳过或暂停，启用系统的“减少动态效果”时会使用静态海报。
- 搜索可用 ⌘ K 或 Ctrl K 打开，支持文章、讨论和页面。博客支持标签、年份与正文搜索。条件和页码保存在 URL 中。
- 博客和首页用首段正文作为文章简介，搜索时显示命中位置附近的文字。要指定封面，可在正文前 360 个字符内插入站内图片，如 `![封面](/art/rainy.webp)`。没有配图时，列表根据标题和标签选择技术示意图或插画。
- 社区的「活跃」按最近一次发帖或回复的时间排序，「待回复」只显示尚无人回复的帖子。列表展示最近三位不同的回复者，点回复入口可以直达讨论区。
- 阅读页提供章节导航、阅读进度、字号调整、代码复制和换行。页脚的 RSS 地址为 `/feed.xml`，收录最近 30 篇公开文章的摘要。
- 小潘使用 [Arch-chan 看板娘](frontend/public/live2d/arch-chan/SOURCE.md)。桌面端可以折叠，窄屏、减少动态效果或模型加载失败时保留静态入口。对话和站内检索不依赖 WebGL。
- 写作草稿按账号、内容类型和已有文章 ID 在本机分别暂存。临时保存受浏览器存储和设备限制，重要文章可使用编辑器内的“保存草稿”同步到服务器。

## 项目结构

```text
panpan-station/
├── backend/              Go + SQLite 后端服务
│   ├── main.go           同源 HTTP 服务、路由与安全响应头
│   ├── assets.go         静态文件的 Brotli 和 gzip 协商
│   ├── publication.go    分享预览与 RSS 订阅
│   ├── summaries.go      公开内容摘要、检索与分页
│   ├── guide.go          本地关键词检索、原文摘录与章节目录
│   ├── store.go          SQLite 数据层、博客、社区、回复与点赞
│   ├── auth.go           用户名/密码鉴权（PBKDF2）、头像上传、站长密钥与 QQ OAuth
│   ├── agent.go          小潘 AI 助手（DeepSeek SSE 工具循环 + 本地向导回退）
│   ├── moderation.go     论坛发帖与评论 AI 安全审核（DeepSeek fail-closed）
│   ├── legacy.go         旧站 MDX 文章幂等导入器
│   └── server_test.go    后端集成测试
├── frontend/             React 19 + Vite + Tailwind v3 前端
│   ├── public/           同源媒体、字体、波浪与插画资源
│   └── src/              页面（Home / Blog / Forum / EntryDetail / About / Dashboard）与组件
├── deploy/               systemd 与 Caddy 部署配置
└── start.sh              服务器服务启停辅助脚本
```

## 本地开发

使用 Go 1.25 或更高版本和 Node.js 22.12 或更高版本。以下命令从仓库根目录执行。

```bash
# 1. 构建前端
cd frontend
npm ci
npm run build
cd ..

# 2. 启动后端并使用刚刚构建的前端
PANPAN_STATIC=../frontend/dist PANPAN_DATA=../.data go -C backend run .
```

访问 `http://127.0.0.1:18080`。未配置 `DEEPSEEK_API_KEY` 时，小潘自动运行在本地检索模式，不消耗 Token。

## 测试与检查

```bash
# 后端
(cd backend && go vet ./... && go test -v ./...)

# 前端
(cd frontend && npm run format:check && npm test && npm run build)
```

## 环境配置

复制 `.env.example` 为 `.env`（仅保存在服务器，切勿提交到 Git）：

- `PANPAN_SITE_URL`：线上 HTTPS 域名（如 `https://panpan-station.top`）。
- `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`：配置后同时启用小潘智能助手与社区发帖/回复的 AI 安全审核。
- `PANPAN_ADMIN_KEY`：可选站长密钥；留空时首次启动自动生成 `.data/admin.key`。
- `QQ_APP_ID`、`QQ_APP_SECRET`、`QQ_ADMIN_OPENID`：可选 QQ 互联 OAuth。

## 服务器部署

请将 `PANPAN_SITE_URL` 设置为实际站点地址，避免分享卡片和订阅源生成本机链接。构建会为脚本、样式和模型数据生成 `.br` 与 `.gz` 副本。发布时应保留原文件及这些压缩副本。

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
