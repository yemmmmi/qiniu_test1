# 🎙️ 语音输入法

一个基于 Web 的语音转文字工具，帮助用户通过语音高效输入文本。支持 Web Speech API（实时识别）和 OpenAI Whisper（高精度识别）双引擎，提供按钮录音和快捷键按住说话两种输入模式。

## 演示demo链接
   https://www.bilibili.com/video/BV13YGd6GEMR/?spm_id_from=333.1387.homepage.video_card.click&vd_source=3741d9792c0d42c0c77bab411d78c299
## 功能特性

- 🎙️ **语音录制** — 浏览器内麦克风录音，一键开始/停止
- 🔄 **双引擎支持** — Web Speech API（免费实时）+ Whisper API（高精度，需配置 API Key）
- ⌨️ **快捷键按住说话** — 默认空格键，支持用户自定义快捷键
- 📝 **智能标点插入** — 根据停顿和语气词自动添加中文标点（仅 Web Speech 模式）
- 🗣️ **语音指令** — 说"换行"、"删除"等关键词执行编辑操作
- ✏️ **文本可编辑** — 识别结果可直接用键盘编辑修改
- 📋 **复制与导出** — 一键复制到剪贴板，或导出为 .txt 文件
- 📜 **历史记录** — 自动保存识别会话，支持回溯和恢复
- 🛡️ **错误处理** — 优雅降级，网络异常时自动建议切换引擎
- 📱 **响应式布局** — 适配 320px-1920px 视口宽度
- 👤 **用户系统** — Go 微服务提供注册/登录（JWT 认证），支持多设备配置云同步
- ☁️ **配置云同步** — 登录后快捷键、自定义指令等配置自动同步到云端

## 技术架构

```
┌─────────────────────────────────────────┐
│       Frontend (Vue 3 + Vite)           │
│       部署: Vercel / 本地开发            │
├─────────────────────────────────────────┤
│  Components → Composables → Store       │
│  Web Speech API (浏览器原生)             │
│  HTTP Client → /api proxy               │
└────────┬────────────────┬───────────────┘
         │                │
         │ :8000          │ :8080
┌────────▼────────┐  ┌───▼───────────────┐
│ Whisper Proxy   │  │ User Service (Go) │
│ (Python FastAPI)│  │ JWT + SQLite      │
├─────────────────┤  ├───────────────────┤
│ /api/transcribe │  │ /api/auth/*       │
│ /api/health     │  │ /api/user/config  │
│ Rate Limiter    │  │ bcrypt + JWT      │
└─────────────────┘  └───────────────────┘
```
## 快速开始

### 一键启动（Windows）

在项目根目录下运行：

```bash
.\start.bat
```

也可以在文件管理器中双击 `start.bat`。脚本会自动安装依赖、启动前后端服务并打开浏览器。

### 安装依赖

首次运行或依赖更新后需要执行：

```bash
# 前端依赖
cd frontend
npm install

# 后端依赖
cd backend
pip install -r requirements.txt
```

### 前置要求

- Node.js >= 18
- Python >= 3.10
- Go >= 1.21（用于用户服务）
- 支持 Web Speech API 的浏览器（Chrome）

### 前端

```bash
cd frontend
npm install
npm run dev
```

浏览器打开 http://localhost:5173 即可使用。

> Web Speech 模式无需后端，开箱即用。

### 后端（可选，用于 Whisper 高精度识别）

```bash
cd backend
cp .env.example .env
# 编辑 .env 填入你的 OPENAI_API_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload
```

后端启动在 http://localhost:8000，前端开发服务器会自动代理 `/api` 请求。

### Go 用户服务（可选，用于多设备配置同步）

```bash
cd backend/user-service
go run .
```

用户服务启动在 http://localhost:8080，提供注册/登录和配置云同步功能。

## 项目结构

```
├── frontend/                    # Vue 3 前端
│   ├── src/
│   │   ├── components/          # UI 组件
│   │   │   ├── RecordButton.vue       # 录音按钮（三态视觉反馈）
│   │   │   ├── TextDisplay.vue        # 可编辑文本显示区
│   │   │   ├── EngineSelector.vue     # 引擎切换选择器
│   │   │   ├── HotkeySettings.vue     # 快捷键设置
│   │   │   ├── StatusIndicator.vue    # 录音状态指示器
│   │   │   ├── CommandSettings.vue    # 语音指令管理（内置 + 自定义）
│   │   │   ├── LoginPanel.vue         # 登录/注册面板
│   │   │   ├── HistoryPanel.vue       # 历史记录面板
│   │   │   ├── Toast.vue             # Toast 通知
│   │   │   └── ToastContainer.vue    # Toast 容器
│   │   ├── composables/         # 组合式函数
│   │   │   ├── useRecorder.ts         # 麦克风录音
│   │   │   ├── useWebSpeech.ts        # Web Speech API 封装
│   │   │   ├── useWhisper.ts          # Whisper API 调用
│   │   │   ├── useHotkey.ts           # 快捷键管理
│   │   │   ├── usePunctuation.ts      # 智能标点
│   │   │   ├── useVoiceCommands.ts    # 语音指令（内置 + 自定义）
│   │   │   ├── useAuth.ts            # 用户认证（JWT）
│   │   │   ├── useConfigSync.ts      # 配置云同步
│   │   │   └── useToast.ts           # Toast 通知
│   │   ├── stores/              # Pinia 状态管理
│   │   │   └── app.ts
│   │   ├── utils/               # 工具函数
│   │   │   └── history.ts            # 历史记录 localStorage
│   │   ├── plugins/             # 插件
│   │   │   └── errorHandler.ts       # 全局错误处理
│   │   └── types/               # 类型声明
│   │       └── speech-recognition.d.ts
│   ├── vite.config.ts
│   └── package.json
├── backend/                     # 后端服务
│   ├── app/                     # Python Whisper 代理
│   │   ├── main.py                    # 应用入口 + 路由注册
│   │   ├── config.py                  # 环境变量配置
│   │   ├── routers/transcribe.py      # 转写端点
│   │   └── middleware/rate_limit.py   # 速率限制
│   ├── user-service/            # Go 用户微服务
│   │   ├── main.go                    # 入口，路由注册
│   │   ├── handler/auth.go            # 注册/登录
│   │   ├── handler/config.go          # 配置 CRUD
│   │   ├── middleware/jwt.go          # JWT 认证中间件
│   │   ├── model/user.go             # 用户模型 + SQLite
│   │   └── go.mod
│   ├── requirements.txt
│   └── .env.example
├── README.md
└── .gitignore
```

## API 文档

### Whisper 代理（Python，端口 8000）

| 方法 | 路径 | 说明 | 响应 |
|------|------|------|------|
| GET | /api/health | 健康检查 | `{"status":"ok","whisper_available":true}` |
| POST | /api/transcribe | 音频转文字 | `{"text":"识别结果","duration":1.5}` |

### 用户服务（Go，端口 8080）

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | /api/auth/register | 用户注册 | 无 |
| POST | /api/auth/login | 用户登录（返回 JWT） | 无 |
| GET | /api/user/config | 获取用户配置 | Bearer Token |
| PUT | /api/user/config | 保存用户配置 | Bearer Token |
| GET | /api/health | 健康检查 | 无 |

后端启动后访问 http://localhost:8000/docs 查看完整 Swagger 文档。

## 依赖版本

### 前端
| 依赖 | 版本 |
|------|------|
| Vue | ^3.5.34 |
| Pinia | ^3.0.4 |
| Vue Router | ^5.0.7 |
| Axios | ^1.16.1 |
| Vite | ^8.0.12 |
| TypeScript | ~6.0.2 |

### 后端（Python Whisper 代理）
| 依赖 | 版本 |
|------|------|
| FastAPI | 0.115.0 |
| Uvicorn | 0.30.6 |
| OpenAI SDK | 2.38.0 |
| python-multipart | 0.0.12 |
| SlowAPI | 0.1.9 |
| python-dotenv | 1.0.1 |

### 后端（Go 用户服务）
| 依赖 | 用途 |
|------|------|
| go-chi/chi | 路由框架 |
| go-chi/cors | CORS 中间件 |
| golang-jwt/jwt | JWT 认证 |
| golang.org/x/crypto | bcrypt 密码哈希 |
| modernc.org/sqlite | 纯 Go SQLite 驱动 |

## 部署

### 前端部署（Vercel）

1. 在 [Vercel](https://vercel.com) 导入 GitHub 仓库
2. 设置 Root Directory 为 `frontend`
3. Framework Preset 选择 `Vite`
4. 在 Environment Variables 中添加：
   - `VITE_API_BASE_URL` = 你的后端生产 URL（如 `https://your-backend.railway.app`）
5. 点击 Deploy


### 部署后验证

- 访问 Vercel 前端 URL，确认页面正常加载
- 使用 Web Speech 模式录音，验证基础功能
- 检查浏览器控制台无 CORS 错误

## 开发说明

- 前端 dev server 自动将 `/api` 请求代理到后端 `http://localhost:8000`
- 后端支持热重载（`--reload` 参数）
- Web Speech 模式不需要后端，可独立使用
- Whisper 模式需要有效的 OpenAI API Key 和后端服务

## 声明

本项目在 AI 辅助编程工具（Kiro）协助下开发完成，产品设计、需求定义、测试验收和项目管理由开发者主导。使用的第三方库：

- **Vue 3** — MIT License
- **FastAPI** — MIT License
- **OpenAI Python SDK** — Apache 2.0 License
- **SlowAPI** — MIT License

语音识别能力由浏览器 Web Speech API 和 OpenAI Whisper API 提供。
