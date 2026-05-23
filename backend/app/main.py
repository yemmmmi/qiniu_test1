from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

app = FastAPI(
    title="语音输入法 API",
    description="语音转文字后端服务，代理 OpenAI Whisper API",
    version="0.1.0",
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check():
    """健康检查端点，前端用于检测后端可用性"""
    whisper_available = bool(settings.OPENAI_API_KEY)
    return {"status": "ok", "whisper_available": whisper_available}
