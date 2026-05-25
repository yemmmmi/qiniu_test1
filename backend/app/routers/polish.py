"""AI 润色路由 - POST /api/polish 端点"""

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from openai import OpenAI
from pydantic import BaseModel

from app.config import settings
from app.middleware.rate_limit import limiter

router = APIRouter()

POLISH_PROMPT = """请对以下语音识别文本进行润色：
1. 添加合适的标点符号（句号、逗号、问号等）
2. 修正明显的错别字和语音识别错误
3. 保持原意不变，不要改写或扩写内容
4. 直接返回润色后的文本，不要添加任何解释

原始文本：
{text}"""


class PolishRequest(BaseModel):
    text: str
    model: str = "deepseek-v4-flash"  # deepseek-v4-flash（快速）或 deepseek-v4-pro（高质量）


@router.post("/api/polish")
@limiter.limit(settings.RATE_LIMIT)
async def polish_text(request: Request, body: PolishRequest):
    """
    使用 DeepSeek AI 对语音识别文本进行润色。
    添加标点、修正错别字、保持原意。
    """
    if not body.text or not body.text.strip():
        return JSONResponse(
            status_code=400,
            content={"error": "invalid_input", "detail": "文本不能为空"},
        )

    if not settings.DEEPSEEK_API_KEY:
        return JSONResponse(
            status_code=500,
            content={"error": "config_error", "detail": "未配置 DeepSeek API Key"},
        )

    try:
        client = OpenAI(
            api_key=settings.DEEPSEEK_API_KEY,
            base_url="https://api.deepseek.com",
        )

        response = client.chat.completions.create(
            model=body.model,
            messages=[
                {"role": "system", "content": "你是一个文本润色助手，专门处理语音识别产生的原始文本。"},
                {"role": "user", "content": POLISH_PROMPT.format(text=body.text)},
            ],
            temperature=0.3,
            max_tokens=2000,
            extra_body={
                "thinking": {"type": "disabled"},
                "search": {"enabled": False},
            },
        )

        polished = response.choices[0].message.content.strip()

        return {
            "polished_text": polished,
            "original_text": body.text,
            "model": body.model,
        }

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": "polish_failed", "detail": str(e)},
        )
