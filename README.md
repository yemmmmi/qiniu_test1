# 语音输入法

一个基于 Web 的语音转文字工具，支持 Web Speech API 和 OpenAI Whisper 双引擎。

## 技术栈

### 前端
- Vue 3 + TypeScript + Vite
- Pinia（状态管理）
- Vue Router
- Axios（HTTP 客户端）

### 后端
- Python FastAPI
- OpenAI Whisper API
- Uvicorn（ASGI 服务器）
- SlowAPI（速率限制）

## 功能特性

- 🎙️ 浏览器内语音录制
- 🔄 双引擎支持：Web Speech API（实时）+ Whisper（高精度）
- ⌨️ 空格键按住说话模式
- 📝 智能标点插入与语音指令
- 📋 文本复制与导出
- 📜 历史记录管理
- 📱 响应式布局，支持移动端

## 本地运行

### 前端

```bash
cd frontend
npm install
npm run dev
```

前端将在 http://localhost:5173 启动。

### 后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

后端将在 http://localhost:8000 启动。

### 环境变量

后端需要配置以下环境变量：

```
OPENAI_API_KEY=your_openai_api_key
ALLOWED_ORIGINS=http://localhost:5173
```

## 项目结构

```
├── frontend/          # Vue 3 前端项目
│   ├── src/
│   │   ├── components/    # Vue 组件
│   │   ├── composables/   # 组合式函数
│   │   ├── stores/        # Pinia 状态管理
│   │   └── utils/         # 工具函数
│   ├── vite.config.ts
│   └── package.json
├── backend/           # Python FastAPI 后端
│   ├── app/
│   │   ├── main.py        # 应用入口
│   │   ├── config.py      # 配置管理
│   │   ├── routers/       # 路由模块
│   │   └── middleware/    # 中间件
│   └── requirements.txt
├── README.md
└── .gitignore
```

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/health | 健康检查 |
| POST | /api/transcribe | 音频转文字 |

## 开发说明

- 前端开发服务器会自动将 `/api` 请求代理到后端 `http://localhost:8000`
- 后端支持热重载（`--reload` 参数）
- 使用 `http://localhost:8000/docs` 查看 API 文档（Swagger UI）
