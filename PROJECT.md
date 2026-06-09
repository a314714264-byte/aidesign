# AI 创作平台 - 完整项目文档

> AI 驱动的在线图像和视频生成平台，支持多种 AI 模型的文生图、图生图、文生视频、图生视频、AI 对话和工作流编排功能。

## 目录

- [架构设计](#架构设计)
- [技术栈](#技术栈)
- [核心功能](#核心功能)
- [部署指南](#部署指南)
- [开发指南](#开发指南)
- [API 文档](#api-文档)
- [数据库设计](#数据库设计)
- [配置说明](#配置说明)
- [故障排查](#故障排查)

---

## 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户前端 (3000)                        │
│                      管理后台 (3001)                          │
│              React 18 + TypeScript + Ant Design 5             │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP/WebSocket
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   FastAPI 后端 (8000)                         │
│                 JWT 认证 + 异步任务调度                       │
└──────┬──────────────────┬──────────────────┬────────────────┘
       │                  │                  │
       ▼                  ▼                  ▼
┌──────────┐      ┌──────────────┐    ┌──────────────┐
│  SQLite  │      │  NewAPI      │    │  ComfyUI     │
│  数据库  │      │  AI 网关     │    │  工作流引擎  │
└──────────┘      └──────────────┘    └──────────────┘
```

### 双前端架构

- **用户前端** (`frontend/src/main.tsx`): 面向终端用户的图像/视频生成界面
- **管理后台** (`frontend/src/admin/main.tsx`): 面向管理员的系统管理界面
- **共享模块**: `src/api/`, `src/store/`, `src/types/`, `src/utils/`
- **独立配置**: `vite.config.ts` (用户端) / `vite.admin.config.ts` (管理端)

### 后端核心模块

```
backend/
├── app/
│   ├── api/              # API 路由
│   │   ├── auth.py       # 认证（登录/注册/刷新）
│   │   ├── generate.py   # 图片/视频生成
│   │   ├── admin.py      # 管理后台接口
│   │   └── workflow.py   # 工作流编排
│   ├── models/           # SQLAlchemy ORM 模型
│   ├── schemas/          # Pydantic 数据模式
│   ├── services/         # 业务逻辑层
│   │   ├── ai_provider/  # AI 提供商适配器
│   │   ├── generate_service.py  # 生成服务（主备切换）
│   │   ├── credit_service.py    # 积分服务
│   │   └── workflow_runner.py   # 工作流执行器
│   └── core/             # 核心配置和依赖
└── data/                 # SQLite 数据库文件
```

## 技术栈

### 后端技术

| 组件 | 技术 | 说明 |
|------|------|------|
| **Web 框架** | FastAPI 0.100+ | 高性能异步 API 框架 |
| **数据库** | SQLite (aiosqlite) | 异步 SQLite，WAL 模式支持并发读 |
| **ORM** | SQLAlchemy 2.0 | 异步 ORM，支持迁移到 PostgreSQL |
| **认证** | python-jose + bcrypt | JWT Token + bcrypt 密码加密 |
| **HTTP 客户端** | httpx | 异步 HTTP 客户端，支持连接池 |
| **任务调度** | asyncio.create_task() | 原生异步任务，无需 Redis/Celery |
| **加密** | Cryptography (AES-GCM) | API Key 加密存储 |

### 前端技术

| 组件 | 技术 | 版本约束 |
|------|------|----------|
| **框架** | React 18 | 并发模式 |
| **语言** | TypeScript 5 | 严格模式 |
| **UI 框架** | Ant Design 5 | ≤ 5.24.8 (5.29+ Vite 预构建问题) |
| **状态管理** | Zustand | 轻量级状态管理 |
| **构建工具** | Vite 6 | 快速 HMR |
| **HTTP 客户端** | Axios | 拦截器自动刷新 Token |
| **工作流编辑器** | @xyflow/react | 节点图编辑器 |

### 关键依赖版本约束

- **bcrypt ≤ 4.0.1**: 5.x 与 passlib 1.7.4 不兼容
- **antd ≤ 5.24.8**: 5.29.3 破坏 Vite 6 预构建
- **Python 3.10+**: 使用 match/case 语法
- **Node.js 18+**: 原生 fetch API

---

## 核心功能

### 1. 用户端功能

#### 图片生成
- **文生图**: 支持 Midjourney、DALL-E、Stable Diffusion 等模型
- **图生图**: 上传参考图片进行二次创作
- **参数配置**: 分辨率、步数、风格、负面提示词
- **批量生成**: 固定单次生成 1 张（积分成本优化）
- **实时预览**: 生成过程中显示进度和状态

#### 视频生成
- **文生视频**: 纯文本描述生成视频
- **图生视频**: 上传参考图片生成动画
- **视频转视频**: 上传参考视频进行风格转换
- **多模态输入**: 支持图片、视频、音频组合输入
- **异步轮询**: 自动轮询任务状态，完成后通知

#### 积分系统
- **按需计费**: 每次生成根据模型和参数扣除积分
- **原子扣款**: `UPDATE users SET credits = credits - amount WHERE id = ? AND credits >= amount`
- **充值记录**: 完整的积分明细和消费记录
- **余额不足提示**: 生成前检查余额

#### 工作流编排
- **我的应用**: 保存和管理自定义工作流
- **运行历史**: 查看工作流执行记录
- **ComfyUI 集成**: 通过 WebSocket 连接 ComfyUI 服务器

### 2. 管理后台功能

#### 用户管理
- **搜索过滤**: 按用户名/邮箱/手机号搜索
- **账户操作**: 编辑信息、重置密码、启用/禁用
- **批量操作**: 批量删除、批量启用
- **角色权限**: 区分普通用户和管理员

#### 模型管理
- **模型配置**: 名称、描述、类型（图片/视频）
- **积分定价**: 基础价格 + 参数选项价格
- **主备线路**: 配置主 URL/Key 和备用 URL/Key
- **启用控制**: 前端仅显示已启用模型
- **参数配置**: `config.supported_params` 定义前端表单

#### 生成记录管理
- **详细日志**: 完整的错误类型和堆栈信息（格式：`[ErrorType] ErrorMessage`）
- **状态追踪**: pending → queued → processing → completed/failed
- **图片预览**: 点击查看生成结果
- **批量操作**: 批量删除记录（自动清理文件）

#### 积分管理
- **手动充值**: 为用户充值积分
- **充值记录**: 查看所有充值流水
- **消费统计**: 数据概览展示总消费

#### 邀请码管理
- **批量生成**: 一次生成多个邀请码
- **状态查看**: 已使用/未使用/使用者
- **注册控制**: 必须使用邀请码才能注册

#### 系统设置
- **NewAPI 配置**: AI API Base URL 和全局 API Key
- **ComfyUI 配置**: ComfyUI 服务器地址
- **数据库备份**: ZIP 格式备份（数据库 + 上传文件）
- **数据库恢复**: 支持 `.zip` 和 `.db` 格式导入
- **欢迎积分**: 新用户注册赠送积分数量

---

## 部署指南

### Docker 部署（推荐）

适用于飞牛 OS、群晖 NAS 或任何 Docker 环境。

#### 1. 环境准备

```bash
# 克隆代码
git clone <repository-url>
cd zaixianpingtai-g

# 复制环境变量模板
cp backend/env.production.example backend/env.production
```

#### 2. 配置环境变量

编辑 `backend/env.production`，必须修改以下关键配置：

```bash
# JWT 密钥（生成方式：openssl rand -hex 32）
JWT_SECRET_KEY=your_jwt_secret_key_here
JWT_REFRESH_SECRET_KEY=your_refresh_secret_key_here

# AES 加密密钥（32 字节）
MASTER_KEY=your_32_character_master_key_here

# AI API 配置（可在管理后台动态修改）
AI_API_BASE_URL=https://your-newapi-gateway.com

# CORS 配置（NAS 部署设置为 *）
CORS_ORIGINS=*

# 管理员初始账号
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-admin-password
ADMIN_EMAIL=admin@example.com

# ComfyUI 配置（可选）
COMFYUI_URL=http://your-comfyui-server:8188
```

#### 3. 构建并启动

```bash
docker compose up -d --build
```

#### 4. 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 用户前端 | http://NAS-IP:4000 | 终端用户界面 |
| 管理后台 | http://NAS-IP:4001 | 管理员界面 |
| API 文档 | http://NAS-IP:4000/api/v1/docs | Swagger 文档（生产环境关闭） |

#### 5. 常用命令

```bash
# 查看日志
docker compose logs -f backend
docker compose logs -f frontend

# 重启服务
docker compose restart

# 停止服务
docker compose down

# 停止并删除数据
docker compose down -v

# 更新代码后重新构建
git pull
docker compose up -d --build
```

#### 6. 数据持久化

Docker 使用 named volumes 持久化数据，不会因容器重启丢失：

| Volume | 容器路径 | 说明 |
|--------|----------|------|
| ai-creative-data | /app/data | SQLite 数据库 |
| ai-creative-uploads | /app/uploads | 用户上传的图片/视频 |
| ai-creative-results | /app/storage/results | 工作流生成结果 |

手动备份数据：

```bash
# 备份数据库
docker cp ai-creative-backend:/app/data/ai_creation.db ./backup/

# 恢复数据库
docker cp ./backup/ai_creation.db ai-creative-backend:/app/data/
docker compose restart backend
```

推荐使用管理后台的 ZIP 备份功能，会自动打包数据库和上传文件。

### 本地开发部署

#### 1. 环境要求

- Python 3.10+
- Node.js 18+
- pip 和 npm

#### 2. 后端启动

```bash
cd backend

# 创建虚拟环境（推荐）
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 复制环境变量
cp .env.example .env
# 编辑 .env 填写必要配置

# 启动后端（使用 127.0.0.1 避免 Windows IPv6 问题）
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

首次启动会自动创建数据库和管理员账号。

#### 3. 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动用户前端（端口 3000）
npm run dev

# 或启动管理后台（端口 3001）
npm run dev:admin

# 或同时启动两端
npm run dev:all
```

#### 4. 访问地址

| 服务 | 地址 |
|------|------|
| 用户前端 | http://localhost:3000 |
| 管理后台 | http://localhost:3001 |
| 后端 API | http://127.0.0.1:8000 |
| API 文档 | http://127.0.0.1:8000/docs |

---

## 开发指南

### 项目结构

```
zaixianpingtai-g/
├── backend/                    # 后端 FastAPI 项目
│   ├── app/
│   │   ├── api/               # API 路由
│   │   ├── models/            # 数据库模型
│   │   ├── schemas/           # Pydantic 数据模式
│   │   ├── services/          # 业务逻辑
│   │   │   ├── ai_provider/  # AI 提供商适配器
│   │   │   │   ├── factory.py           # 提供商工厂
│   │   │   │   ├── newapi_image.py      # 图片生成适配器
│   │   │   │   ├── newapi_video.py      # 视频生成适配器
│   │   │   │   └── http_client.py       # HTTP 客户端封装
│   │   │   ├── generate_service.py      # 生成服务（主备切换）
│   │   │   ├── credit_service.py        # 积分服务
│   │   │   └── workflow_runner.py       # 工作流执行器
│   │   ├── core/              # 核心配置
│   │   │   ├── config.py      # Pydantic Settings
│   │   │   ├── database.py    # 数据库连接
│   │   │   └── security.py    # JWT 和加密
│   │   └── main.py            # FastAPI 应用入口
│   ├── data/                  # SQLite 数据库
│   ├── uploads/               # 用户上传文件
│   ├── requirements.txt       # Python 依赖
│   └── .env                   # 环境变量（开发）
├── frontend/                   # 前端 React 项目
│   ├── src/
│   │   ├── admin/             # 管理后台入口
│   │   │   └── main.tsx
│   │   ├── api/               # API 客户端
│   │   │   ├── client.ts      # Axios 实例
│   │   │   ├── auth.ts        # 认证接口
│   │   │   ├── generate.ts    # 生成接口
│   │   │   └── admin.ts       # 管理接口
│   │   ├── components/        # 共享组件
│   │   ├── pages/             # 页面组件
│   │   │   ├── Admin/         # 管理后台页面
│   │   │   ├── Auth/          # 登录/注册
│   │   │   └── Home/          # 用户端页面
│   │   ├── store/             # Zustand 状态管理
│   │   ├── types/             # TypeScript 类型
│   │   ├── utils/             # 工具函数
│   │   └── main.tsx           # 用户端入口
│   ├── index.html             # 用户端 HTML
│   ├── admin-index.html       # 管理端 HTML
│   ├── vite.config.ts         # 用户端 Vite 配置
│   ├── vite.admin.config.ts   # 管理端 Vite 配置
│   └── package.json
├── docker-compose.yml         # Docker 编排
├── AGENTS.md                  # AI 开发规则
├── README.md                  # 快速入门
└── PROJECT.md                 # 完整文档（本文件）
```

### 关键开发模式

#### 1. 后端异步任务

所有 AI 生成任务使用 `asyncio.create_task()` 后台执行：

```python
async def create_generation_task(generation_id: str, db: AsyncSession):
    task = asyncio.create_task(_generate_background(generation_id))
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)
```

**注意事项**：
- 后台任务使用独立 `async_session()`，不能使用请求范围的 `db`
- 必须添加到 `_background_tasks` 集合防止 GC 取消
- 所有写操作必须显式 `await db.commit()`

#### 2. 主备线路切换

`generate_service.py` 实现自动故障切换：

```python
_fail_counter: dict[str, int] = {}
_fail_timestamp: dict[str, float] = {}
_FAILOVER_THRESHOLD = 2
_RECOVERY_SECONDS = 1800

def _is_degraded(base_url: str) -> bool:
    with _fail_counter_lock:
        if _fail_counter.get(base_url, 0) < _FAILOVER_THRESHOLD:
            return False
        degraded_at = _fail_timestamp.get(base_url, 0)
        if time.time() - degraded_at >= _RECOVERY_SECONDS:
            _fail_counter.pop(base_url, None)
            _fail_timestamp.pop(base_url, None)
            return False
        return True
```

**工作流程**：
1. 主线路失败 → 计数器 +1
2. 失败次数 ≥2 → 标记降级，切换备用
3. 30 分钟后 → 自动清除计数器，恢复主线路

#### 3. 全局并发控制

`generate.py` 使用信号量限制并发：

```python
MAX_GLOBAL_CONCURRENT = 50
_global_semaphore = asyncio.Semaphore(MAX_GLOBAL_CONCURRENT)

async def _generate_background(generation_id: str):
    generation.status = GenerationStatus.queued
    await db.commit()
    
    async with _global_semaphore:
        generation.status = GenerationStatus.processing
        await db.commit()
        # 执行实际生成
```

**状态流转**：`pending` → `queued`（排队中）→ `processing`（生成中）→ `completed`/`failed`

#### 4. 积分计算

`credit_service.py` 计算成本：

```python
def calculate_cost(model: AIModel, params: dict) -> int:
    base_cost = model.base_cost
    max_option_cost = base_cost
    
    for param_key, options in model.config.get("supported_params", {}).items():
        for option in options.get("options", []):
            if params.get(param_key) == option.get("value"):
                max_option_cost = max(max_option_cost, option.get("cost", 0))
    
    return max_option_cost
```

**注意**：选项的 `cost` 是总价，不是增量价格。最终成本取 `max(base_cost, 所有选项cost)`。

#### 5. 前端状态管理

使用 Zustand 管理全局状态：

```typescript
interface GenerateStore {
  tasks: Task[];
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  startPolling: (taskId: string) => void;
}

const useGenerateStore = create<GenerateStore>((set, get) => ({
  tasks: [],
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  // ...
}));
```

**轮询机制**：任务创建后自动启动轮询，状态为 `completed`/`failed` 时停止。

#### 6. API 客户端

Axios 拦截器自动刷新 Token：

```typescript
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return client(originalRequest);
    }
    return Promise.reject(error);
  }
);
```

### 编码规范

#### 后端规范

1. **异步优先**：所有 I/O 操作使用 `async/await`
2. **显式提交**：写操作必须 `await db.commit()`，不依赖自动提交
3. **错误处理**：捕获具体异常类型，记录完整堆栈
4. **类型注解**：函数参数和返回值必须有类型注解
5. **Pydantic 模型**：API 请求体使用 Pydantic 模式，访问字段用点号不用 `.get()`

#### 前端规范

1. **TypeScript 严格模式**：所有组件和函数必须有类型
2. **Hooks 规范**：遵循 React Hooks 依赖规则
3. **状态最小化**：避免冗余状态，优先派生状态
4. **组件拆分**：单文件不超过 300 行，复杂组件拆分
5. **样式隔离**：优先使用 Tailwind，复杂样式用 CSS Modules

#### 共同规范

1. **命名约定**：
   - 变量/函数：`camelCase`（前端）/ `snake_case`（后端）
   - 组件/类：`PascalCase`
   - 常量：`UPPER_SNAKE_CASE`
2. **代码注释**：复杂逻辑必须注释，简单代码不写无意义注释
3. **错误信息**：前端友好提示 + 后端详细日志
4. **安全性**：
   - 密钥不入库，使用环境变量
   - API Key 必须 AES-GCM 加密存储
   - 用户输入必须验证和转义

---

## API 文档

### 认证接口

#### POST /api/v1/auth/login
用户登录

**请求体**：
```json
{
  "username": "admin",
  "password": "your-password"
}
```

**响应**：
```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "username": "admin",
    "role": "user"
  }
}
```

#### POST /api/v1/auth/admin-login
管理员登录（独立端点，拒绝普通用户）

#### POST /api/v1/auth/register
用户注册

**请求体**：
```json
{
  "username": "user123",
  "email": "user@example.com",
  "password": "password123",
  "invite_code": "INVITE123"
}
```

#### POST /api/v1/auth/refresh
刷新 Access Token

### 生成接口

#### POST /api/v1/generate/image
创建图片生成任务

**请求体**：
```json
{
  "model_id": "midjourney-v6",
  "prompt": "a beautiful sunset",
  "params": {
    "size": "1024x1024",
    "steps": 50,
    "style": "vivid"
  }
}
```

**响应**：
```json
{
  "id": "task-uuid",
  "status": "pending",
  "model": "Midjourney v6",
  "cost": 10
}
```

#### POST /api/v1/generate/video
创建视频生成任务

**请求体**：
```json
{
  "model_id": "runway-gen3",
  "prompt": "a cat walking",
  "params": {
    "duration": 5,
    "fps": 24
  },
  "images": ["http://..."],
  "videos": ["http://..."]
}
```

#### GET /api/v1/generate/tasks
查询用户的生成任务列表

**查询参数**：
- `status`: `pending` | `queued` | `processing` | `completed` | `failed`
- `skip`: 分页偏移
- `limit`: 每页数量

#### GET /api/v1/generate/tasks/{task_id}
查询单个任务详情

### 上传接口

#### POST /api/v1/upload/image
上传图片（最大 30MB）

**请求体**：`multipart/form-data`
- `file`: 图片文件

**响应**：
```json
{
  "url": "http://127.0.0.1:8000/api/v1/upload/files/images/{filename}"
}
```

#### POST /api/v1/upload/video
上传视频（最大 100MB）

#### GET /api/v1/upload/files/images/{filename}
获取上传的图片（无需认证，文件名校验防止路径遍历）

#### GET /api/v1/upload/files/videos/{filename}
获取上传的视频（无需认证）

### 管理接口

#### GET /api/v1/admin/users
用户列表（分页、搜索）

#### PUT /api/v1/admin/users/{user_id}
编辑用户信息

#### POST /api/v1/admin/users/{user_id}/credits
为用户充值积分

#### GET /api/v1/admin/models
模型列表

#### PUT /api/v1/admin/models/{model_id}
更新模型配置（包括 base_cost 和 config）

#### GET /api/v1/admin/generations
所有用户的生成记录

#### POST /api/v1/admin/invite-codes
批量生成邀请码

#### GET /api/v1/admin/config
获取系统配置

#### PUT /api/v1/admin/config
更新系统配置（支持 `comfyui_url`, `ai_api_base_url`, `ai_api_key`, `ai_api_base_url_backup`, `ai_api_key_backup`）

#### POST /api/v1/admin/database/export
导出数据库（ZIP 格式，包含数据库和上传文件）

#### POST /api/v1/admin/database/import
导入数据库（支持 `.zip` 和 `.db` 格式）

## 数据库设计

### 核心表结构

#### users（用户表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| username | VARCHAR(50) | 用户名（唯一） |
| email | VARCHAR(100) | 邮箱（唯一，可空） |
| phone | VARCHAR(20) | 手机号（唯一，可空） |
| hashed_password | VARCHAR(255) | bcrypt 加密密码 |
| role | VARCHAR(20) | `user` / `admin` |
| credits | INTEGER | 积分余额（默认 100） |
| is_active | BOOLEAN | 启用状态 |
| created_at | DATETIME | 创建时间 |

#### ai_models（AI 模型表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| name | VARCHAR(100) | 模型名称 |
| description | TEXT | 模型描述 |
| type | VARCHAR(20) | `image` / `video` / `chat` |
| provider | VARCHAR(50) | 提供商（如 `midjourney_image`） |
| base_cost | INTEGER | 基础积分成本 |
| is_enabled | BOOLEAN | 是否启用 |
| config | JSON | 模型配置（参数选项、UI 配置） |
| sort_order | INTEGER | 排序权重 |

**config 字段结构**：
```json
{
  "supported_params": {
    "size": {
      "label": "分辨率",
      "type": "select",
      "default": "1024x1024",
      "options": [
        {"label": "1024x1024", "value": "1024x1024", "cost": 10}
      ]
    }
  },
  "supported_modes": ["text2img", "img2img"],
  "max_images": 1,
  "max_videos": 0
}
```

#### generations（生成记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| user_id | VARCHAR(36) | 外键 → users.id |
| model_id | VARCHAR(36) | 外键 → ai_models.id |
| prompt | TEXT | 提示词 |
| params | JSON | 生成参数 |
| status | VARCHAR(20) | `pending`/`queued`/`processing`/`completed`/`failed` |
| result_url | TEXT | 生成结果 URL |
| error_message | TEXT | 错误信息（格式：`[ErrorType] message`） |
| cost | INTEGER | 扣除积分 |
| metadata | JSON | 扩展元数据 |
| created_at | DATETIME | 创建时间 |
| completed_at | DATETIME | 完成时间 |

#### credit_transactions（积分流水表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| user_id | VARCHAR(36) | 外键 → users.id |
| amount | INTEGER | 变动金额（正数充值，负数消费） |
| type | VARCHAR(20) | `recharge`/`consume`/`refund`/`system` |
| description | TEXT | 流水描述 |
| related_id | VARCHAR(36) | 关联记录 ID（如 generation_id） |
| created_at | DATETIME | 创建时间 |

#### invite_codes（邀请码表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| code | VARCHAR(20) | 邀请码（唯一） |
| is_used | BOOLEAN | 是否已使用 |
| used_by | VARCHAR(36) | 使用者 user_id |
| used_at | DATETIME | 使用时间 |
| created_at | DATETIME | 创建时间 |

#### system_config（系统配置表）
| 字段 | 类型 | 说明 |
|------|------|------|
| key | VARCHAR(100) | 配置键（主键） |
| value | TEXT | 配置值 |
| updated_at | DATETIME | 更新时间 |

**关键配置项**：
- `comfyui_url`: ComfyUI 服务器地址
- `ai_api_base_url`: NewAPI Base URL
- `ai_api_key`: 全局 API Key（AES-GCM 加密）
- `ai_api_base_url_backup`: 备用 API URL
- `ai_api_key_backup`: 备用 API Key（加密）
- `welcome_credits`: 新用户赠送积分

#### workflows（工作流表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) | UUID 主键 |
| name | VARCHAR(100) | 工作流名称 |
| description | TEXT | 描述 |
| workflow_data | JSON | ComfyUI 节点图数据 |
| is_public | BOOLEAN | 是否公开 |
| creator_id | VARCHAR(36) | 创建者 user_id |
| base_cost | INTEGER | 基础运行成本 |

---

## 配置说明

### 环境变量

#### 必需配置

```bash
# JWT 认证
JWT_SECRET_KEY=your_jwt_secret_key_32_chars
JWT_REFRESH_SECRET_KEY=your_refresh_secret_32_chars
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440  # 开发模式 24 小时
REFRESH_TOKEN_EXPIRE_DAYS=30

# 加密
MASTER_KEY=your_32_character_master_key_here

# 数据库
DATABASE_URL=sqlite+aiosqlite:///./data/ai_creation.db

# AI API
AI_API_BASE_URL=https://your-newapi-gateway.com
AI_API_KEY=your_api_key  # 可选，优先使用数据库配置

# CORS
CORS_ORIGINS=*  # 生产环境改为具体域名
```

#### 可选配置

```bash
# 管理员账号
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-admin-password
ADMIN_EMAIL=admin@example.com

# ComfyUI
COMFYUI_URL=http://127.0.0.1:8188

# 上传限制
MAX_IMAGE_SIZE_MB=30
MAX_VIDEO_SIZE_MB=100

# 开发模式
DEV_MODE=true  # 允许空密钥，输出警告日志
```

### 运行时配置（SystemConfig 表）

可通过管理后台"系统设置"页面动态修改：

- **NewAPI 配置**：
  - `ai_api_base_url`：主 API Base URL
  - `ai_api_key`：主 API Key（加密存储，界面显示掩码）
  - `ai_api_base_url_backup`：备用 URL
  - `ai_api_key_backup`：备用 Key（加密存储）
- **ComfyUI 配置**：
  - `comfyui_url`：ComfyUI 服务器地址
- **用户配置**：
  - `welcome_credits`：新用户注册赠送积分（默认 100）

### 主备切换配置

主备切换在代码中硬编码（`generate_service.py`）：

```python
_FAILOVER_THRESHOLD = 2        # 失败 2 次触发切换
_RECOVERY_SECONDS = 1800       # 30 分钟后恢复主线路
```

全局并发限制（`generate.py`）：

```python
MAX_GLOBAL_CONCURRENT = 50     # 最大并发 50 个任务
```

---

## 故障排查

### 常见问题

#### 1. 连接后端失败（ERR_CONNECTION_REFUSED）

**原因**：后端未启动或端口占用

**解决**：
```bash
# 检查后端进程
ps aux | grep uvicorn

# 检查端口占用
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# 重启后端
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**注意**：必须使用 `127.0.0.1`，不能用 `localhost`（Windows IPv6 问题）

#### 2. 图片生成失败（HTTP 504）

**原因**：上传大图片时写超时

**解决**：已在 `http_client.py` 和提供商适配器中配置粒度超时：
```python
timeout = httpx.Timeout(
    connect=30.0,
    read=300.0,
    write=300.0,
    pool=30.0
)
```

检查上游 NewAPI 日志确认是否真正超时。

#### 3. 数据库锁定（database is locked）

**原因**：SQLite WAL 模式未启用或并发写冲突

**解决**：
```python
# database.py 已配置
engine = create_async_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=settings.DEV_MODE,
)

# 确保 WAL 模式（首次启动自动设置）
```

如持续出现，考虑迁移到 PostgreSQL。

#### 4. Token 无效（401 Unauthorized）

**原因**：Token 过期或 JWT 密钥更改

**解决**：
- 前端会自动尝试 refresh token
- 如 refresh 也失败，需重新登录
- 检查 `.env` 中 `JWT_SECRET_KEY` 未变更

#### 5. 主备切换未生效

**检查步骤**：
1. 确认管理后台已配置备用 URL/Key
2. 查看后端日志中的故障计数器：
   ```
   主线路失败，计数器 1/2
   主线路失败，计数器 2/2，切换到备用线路
   ```
3. 30 分钟后应看到：
   ```
   主线路已恢复，清除降级标记
   ```

#### 6. 排队机制不显示

**检查**：
- 确认 `GenerationStatus.queued` 已添加到 `models/__init__.py`
- 前端 `types/index.ts` 的 `TaskStatus` 包含 `'queued'`
- `TaskCard.tsx` 和管理页面状态映射包含 queued 配置

#### 7. 备份恢复后图片显示 404

**原因**：旧版 `.db` 备份未包含上传文件

**解决**：
- 使用管理后台 ZIP 备份功能（包含数据库 + 文件）
- 手动备份时同时复制 `uploads/` 目录：
  ```bash
  docker cp ai-creative-backend:/app/uploads ./backup/
  docker cp ./backup/uploads ai-creative-backend:/app/
  ```

### 日志查看

#### Docker 部署

```bash
# 查看后端日志
docker compose logs -f backend

# 查看最近 100 行
docker compose logs --tail=100 backend

# 查看前端构建日志
docker compose logs frontend
```

#### 本地开发

后端日志直接输出到控制台，前端日志在浏览器 Console。

### 性能监控

关键指标：
- **并发任务数**：当前 `_global_semaphore` 占用数（日志中显示"请求排队"）
- **平均响应时间**：从 `pending` 到 `completed` 的时长
- **失败率**：`failed` 任务占比
- **主备切换频率**：故障计数器触发次数

建议添加 Prometheus + Grafana 监控（当前未集成）。

---

## 安全最佳实践

### 1. 密钥管理
- **禁止硬编码**：密钥必须通过环境变量传递
- **AES 加密存储**：数据库中的 API Key 使用 AES-GCM 加密
- **密钥轮换**：定期更换 `JWT_SECRET_KEY` 和 `MASTER_KEY`

### 2. 认证授权
- **JWT 有效期**：生产环境缩短 Access Token 到 15 分钟
- **Token 撤销**：使用 `jti` (JWT ID) 实现 Token 黑名单
- **管理员隔离**：管理员使用独立 `/auth/admin-login` 端点

### 3. 输入验证
- **Pydantic 验证**：所有 API 请求体必须通过 Pydantic 模式验证
- **文件上传**：限制文件大小（图片 30MB / 视频 100MB）和类型
- **文件名校验**：上传文件使用 UUID 命名，访问时校验正则 `^[a-f0-9]{32}$`

### 4. SQL 注入防护
- **ORM 查询**：全部使用 SQLAlchemy ORM，避免原始 SQL
- **参数化查询**：即使原始 SQL 也必须使用参数绑定

### 5. CORS 配置
- **生产环境**：`CORS_ORIGINS` 设置为具体域名，禁止 `*`
- **Cookie 安全**：HTTPS 下启用 `SameSite=Strict`

### 6. 速率限制
- **IP 限流**：已在 `rate_limiter.py` 实现（读取 `X-Forwarded-For` 支持反向代理）
- **用户限流**：通过积分系统间接限制

---

## 更新日志

### 最新特性（2026-06）

- ✅ **主备线路自动切换**：失败 2 次切换备用，30 分钟自动恢复
- ✅ **全局并发控制**：50 并发上限 + 排队机制
- ✅ **ZIP 数据备份**：备份包含数据库和上传文件
- ✅ **增强错误日志**：`[ErrorType] message` 格式，完整堆栈信息
- ✅ **超时优化**：connect/read/write/pool 独立超时配置
- ✅ **OpenCode 设计系统**：全平台统一设计语言

### 技术债务

- [ ] 迁移到 PostgreSQL（提升并发写能力）
- [ ] 添加 Prometheus 监控
- [ ] 实现分布式任务队列（Redis + Celery）
- [ ] 添加单元测试和集成测试
- [ ] WebSocket 实时推送（替代轮询）

---

## 许可证

本项目为私有项目，未指定开源许可证。

---

## 联系方式

如有问题，请联系项目维护者。
