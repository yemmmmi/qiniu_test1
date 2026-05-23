"""Transcribe router - POST /api/transcribe endpoint."""

import time

from fastapi import APIRouter, File, Request, UploadFile
from fastapi.responses import JSONResponse
from openai import OpenAI

from app.config import settings
from app.middleware.rate_limit import limiter

router = APIRouter()


@router.post("/api/transcribe")
@limiter.limit(settings.RATE_LIMIT)
async def transcribe(request: Request, audio: UploadFile = File(None)):
    """
    接收音频文件并调用 OpenAI Whisper API 进行转写。

    - 验证文件存在性和大小（≤25MB）
    - 调用 Whisper API
    - 返回转写结果 { text, duration }
    """
    # 验证文件存在
    if audio is None or audio.filename == "":
        return JSONResponse(
            status_code=400,
            content={"error": "invalid_input", "detail": "No audio file provided"},
        )

    # 读取文件内容并验证大小
    content = await audio.read()
    if len(content) > settings.MAX_FILE_SIZE:
        return JSONResponse(
            status_code=413,
            content={
                "error": "file_too_large",
                "detail": "Audio file exceeds 25MB limit",
            },
        )

    # 调用 OpenAI Whisper API
    try:
        client = OpenAI(api_key=settings.OPENAI_API_KEY)

        start_time = time.time()
        transcription = client.audio.transcriptions.create(
            model="whisper-1",
            file=(audio.filename, content),
        )
        duration = round(time.time() - start_time, 2)

        return {"text": transcription.text, "duration": duration}

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": "transcription_failed", "detail": str(e)},
        )
