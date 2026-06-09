# AI 创作平台

AI 驱动的在线图像和视频生成平台，支持多种 AI 模型的文生图、图生图、文生视频、图生视频、AI 对话和工作流编排功能。

## 技术栈

| 层级 | 技术 |
|------|------|
| **后端** | Python 3.10+ / FastAPI / SQLAlchemy / SQLite (aiosqlite) |
| **前端** | React 18 / TypeScript / Ant Design 5 / Zustand / Vite 6 |
| **认证** | JWT (python-jose) / bcrypt 密码加密 |
| **存储** | 本地文件存储 / AI API 代理 |

---

## Docker 部署（飞牛OS / 通用）

### 1. 环境要求

- Docker 20.10+
- Docker Compose V2

### 2. 配置

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env，必须修改以下项：
# - JWT_SECRET_KEY   → openssl rand -hex 32 生成
# - MASTER_KEY       → 32 字节随机字符串
# - AI_API_BASE_URL  → AI API 中转站地址
# - CORS_ORIGINS     → 你的 NAS IP:端口
```

### 3. 构建并启动

```bash
docker compose up -d --build
```

### 4. 访问

| 服务 | 地址 |
|------|------|
| 用户端 | http://NAS-IP:4000 |
| 管理后台 | http://NAS-IP:4001 |
| API 文档 | http://NAS-IP:4000/api/v1/docs |

管理员默认账号：`admin`，默认密码：`admin123`（请务必在生产环境中修改）

### 5. 常用命令

```bash
# 查看日志
docker compose logs -f

# 重启服务
docker compose restart

# 停止服务
docker compose down

# 停止并删除数据
docker compose down -v

# 更新代码后重新构建
docker compose up -d --build
```

### 6. 数据持久化

Docker 使用 named volumes 持久化数据：

| Volume | 容器内路径 | 说明 |
|--------|-----------|------|
| ai-creative-data | /app/data | SQLite 数据库 |
| ai-creative-uploads | /app/uploads | 上传文件 |
| ai-creative-results | /app/storage/results | 工作流结果 |

数据不会因容器重启丢失。如需备份：

```bash
# 备份数据库
docker cp ai-creative-backend:/app/data/ai_creation.db ./backup/

# 恢复数据库
docker cp ./backup/ai_creation.db ai-creative-backend:/app/data/
docker compose restart backend
```

---

## 开发环境启动

### 1. 环境要求

- Python 3.10+
- Node.js 18+

### 2. 后端启动

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

首次启动会自动创建数据库和初始化管理员账号。

### 3. 前端启动

```bash
cd frontend
npm install
npm run dev          # 用户端（端口 3000）
npm run dev:admin    # 管理后台（端口 3001）
npm run dev:all      # 同时启动两端
```

### 4. 访问地址

| 服务 | 地址 |
|------|------|
| 用户前端 | http://localhost:3000 |
| 管理后台 | http://localhost:3001 |
| 后端 API | http://127.0.0.1:8000 |
| API 文档 | http://127.0.0.1:8000/docs |

---

## 核心功能

### 用户端
- **图片生成**：文生图 / 图生图，支持多种模型和分辨率
- **视频生成**：文生视频 / 图生视频
- **工作流**：我的应用、运行历史
- **账户管理**：个人信息、积分明细

### 管理后台
- **数据概览**：用户数、生成数、积分消耗
- **用户管理**：搜索、编辑、改密、删除、启用/禁用
- **模型管理**：AI 模型配置、启用/禁用、主备线路配置
- **API Key 管理**：加密存储和管理
- **积分管理**：充值、流水查看
- **邀请码管理**：生成、查看状态
- **工作流管理**：模板、定价、权限
- **系统设置**：运行时配置、数据库备份恢复
- **生成记录**：详细错误日志、任务状态追踪

---

## 核心特性

### 🚀 高可用性设计
- **主备线路自动切换**：模型配置支持主备 URL/Key，主线路失败超过 2 次自动切换备用，30 分钟后自动恢复
- **全局并发控制**：最大 50 个并发生成任务，超限自动排队，前端实时显示排队状态
- **完整数据备份**：ZIP 格式备份（数据库 + 上传文件），支持一键恢复

### 🔧 生产级特性
- **详细错误追踪**：生成记录包含完整错误类型和堆栈信息，便于故障诊断
- **超时优化**：独立的连接/读/写超时配置（connect 30s / read 300s / write 300s），支持大文件上传
- **连接池管理**：100 最大连接 / 20 保活连接，避免资源耗尽

### 🎨 设计系统
- **OpenCode 风格**：JetBrains Mono 等宽字体，奶油色背景（#fdfcfc），无阴影设计，4px 圆角
- **双前端统一**：用户端和管理后台共享设计语言，保持视觉一致性

---

## 详细文档

完整项目文档请参阅 [PROJECT.md](./PROJECT.md)。
