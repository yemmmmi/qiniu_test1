from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.middleware.rate_limit import limiter
from app.routers.transcribe import router as transcribe_router
from app.routers.polish import router as polish_router

app = FastAPI(
    title="语音输入法 API",
    description="语音转文字后端服务，代理 OpenAI Whisper API",
    version="0.1.0",
)


# 自定义速率限制超出处理器
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={
            "error": "rate_limited",
            "detail": "Too many requests, try again later",
        },
    )


# 注册速率限制器
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(transcribe_router)
app.include_router(polish_router)


@app.get("/api/health")
async def health_check():
    """健康检查端点，前端用于检测后端可用性"""
    whisper_available = bool(settings.OPENAI_API_KEY)
    return {"status": "ok", "whisper_available": whisper_available}
