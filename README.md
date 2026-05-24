# 🎙️ 语音输入法

一个基于 Web 的语音转文字工具，帮助用户通过语音高效输入文本。支持 Web Speech API（实时识别）和 OpenAI Whisper（高精度识别）双引擎，提供按钮录音和快捷键按住说话两种输入模式。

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

## 技术架构

```
┌─────────────────────────────────────┐
│     Frontend (Vue 3 + Vite)         │
│     部署: Vercel / 本地开发          │
├─────────────────────────────────────┤
│  Components → Composables → Store   │
│  Web Speech API (浏览器原生)         │
│  HTTP Client → /api proxy           │
└──────────────┬──────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────┐
│     Backend (Python FastAPI)        │
│     部署: Railway / 本地开发         │
├─────────────────────────────────────┤
│  /api/transcribe → OpenAI Whisper   │
│  /api/health → 健康检查              │
│  Rate Limiter + CORS                │
└─────────────────────────────────────┘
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
- 支持 Web Speech API 的浏览器（Chrome / Edge）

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
│   │   │   ├── CommandReference.vue   # 语音指令参考
│   │   │   ├── HistoryPanel.vue       # 历史记录面板
│   │   │   ├── Toast.vue             # Toast 通知
│   │   │   └── ToastContainer.vue    # Toast 容器
│   │   ├── composables/         # 组合式函数
│   │   │   ├── useRecorder.ts         # 麦克风录音
│   │   │   ├── useWebSpeech.ts        # Web Speech API 封装
│   │   │   ├── useWhisper.ts          # Whisper API 调用
│   │   │   ├── useHotkey.ts           # 快捷键管理
│   │   │   ├── usePunctuation.ts      # 智能标点
│   │   │   ├── useVoiceCommands.ts    # 语音指令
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
├── backend/                     # Python FastAPI 后端
│   ├── app/
│   │   ├── main.py                    # 应用入口 + 路由注册
│   │   ├── config.py                  # 环境变量配置
│   │   ├── routers/transcribe.py      # 转写端点
│   │   └── middleware/rate_limit.py   # 速率限制
│   ├── requirements.txt
│   └── .env.example
├── README.md
└── .gitignore
```

## API 文档

| 方法 | 路径 | 说明 | 响应 |
|------|------|------|------|
| GET | /api/health | 健康检查 | `{"status":"ok","whisper_available":true}` |
| POST | /api/transcribe | 音频转文字 | `{"text":"识别结果","duration":1.5}` |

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

### 后端
| 依赖 | 版本 |
|------|------|
| FastAPI | 0.115.0 |
| Uvicorn | 0.30.6 |
| OpenAI SDK | 2.38.0 |
| python-multipart | 0.0.12 |
| SlowAPI | 0.1.9 |
| python-dotenv | 1.0.1 |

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
