# import os

# from dotenv import load_dotenv

# load_dotenv()


# class Settings:
#     """Application configuration loaded from environment variables."""

#     OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
#     DEEPSEEK_API_KEY: str = os.getenv("DEEPSEEK_API_KEY", "")
#     ALLOWED_ORIGINS: list[str] = os.getenv(
#         "ALLOWED_ORIGINS", "http://localhost:5173"
#     ).split(",")
#     RATE_LIMIT: str = os.getenv("RATE_LIMIT", "10/minute")
#     MAX_FILE_SIZE: int = 25 * 1024 * 1024  # 25MB


# settings = Settings()

import os
from pathlib import Path
from dotenv import load_dotenv

# 获取 config.py 所在目录的父目录（即 backend 目录）
BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / ".env"

print(f"📁 Config 文件位置: {Path(__file__).resolve()}")
print(f"📁 Backend 目录: {BASE_DIR}")
print(f"📄 .env 文件路径: {ENV_PATH}")
print(f"✅ .env 文件存在: {ENV_PATH.exists()}")

# 显式加载 .env 文件
load_dotenv(dotenv_path=ENV_PATH)

class Settings:
    """Application configuration loaded from environment variables."""

    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    DEEPSEEK_API_KEY: str = os.getenv("DEEPSEEK_API_KEY", "")
    ALLOWED_ORIGINS: list[str] = os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173"
    ).split(",")
    RATE_LIMIT: str = os.getenv("RATE_LIMIT", "10/minute")
    MAX_FILE_SIZE: int = 25 * 1024 * 1024  # 25MB


settings = Settings()