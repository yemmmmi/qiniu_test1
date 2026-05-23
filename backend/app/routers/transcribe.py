"""Transcribe router - will be fully implemented in Task 5."""

from fastapi import APIRouter

router = APIRouter()


@router.post("/api/transcribe")
async def transcribe():
    """Placeholder - full implementation in Task 5."""
    return {"text": "", "duration": 0.0}
