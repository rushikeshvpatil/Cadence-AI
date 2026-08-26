import os
import json
from pathlib import Path
from typing import List, Union

BASE_DIR = Path(__file__).resolve().parent.parent

# Manually parse .env if dotenv is not available
env_path = BASE_DIR / ".env"
if env_path.exists():
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip()
                if key not in os.environ:
                    os.environ[key] = val

try:
    from pydantic_settings import BaseSettings
    from pydantic import field_validator

    class Settings(BaseSettings):
        BASE_DIR: Path = BASE_DIR
        PROJECT_NAME: str = "Cadence AI"
        VERSION: str = "0.1.0"
        API_V1_STR: str = "/api"
        PORT: int = 8000
        HOST: str = "0.0.0.0"
        CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
        UPLOAD_DIR: Path = BASE_DIR / "uploads"
        TEMP_DIR: Path = BASE_DIR / "temp_audio"
        WHISPER_MODEL: str = "base"
        WHISPER_DEVICE: str = "cpu"
        WHISPER_COMPUTE_TYPE: str = "int8"
        GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
        HF_AUTH_TOKEN: str = os.getenv("HF_AUTH_TOKEN", "")
        MAX_FILE_SIZE_MB: int = 100

        @field_validator("CORS_ORIGINS", mode="before")
        @classmethod
        def parse_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
            if isinstance(v, str):
                v = v.strip()
                if v.startswith("[") and v.endswith("]"):
                    try:
                        return json.loads(v)
                    except Exception:
                        pass
                return [origin.strip() for origin in v.split(",") if origin.strip()]
            return v

        class Config:
            env_file = str(BASE_DIR / ".env")
            extra = "ignore"

    settings = Settings()

except ImportError:
    # Standard library fallback if pydantic_settings is not yet installed
    class StandardSettings:
        BASE_DIR: Path = BASE_DIR
        PROJECT_NAME: str = "Cadence AI"
        VERSION: str = "0.1.0"
        API_V1_STR: str = "/api"
        PORT: int = int(os.getenv("PORT", "8000"))
        HOST: str = os.getenv("HOST", "0.0.0.0")

        @property
        def CORS_ORIGINS(self) -> List[str]:
            raw = os.getenv("CORS_ORIGINS", '["http://localhost:3000","http://127.0.0.1:3000"]')
            raw = raw.strip()
            if raw.startswith("[") and raw.endswith("]"):
                try:
                    return json.loads(raw)
                except Exception:
                    pass
            return [origin.strip() for origin in raw.split(",") if origin.strip()]

        UPLOAD_DIR: Path = BASE_DIR / "uploads"
        TEMP_DIR: Path = BASE_DIR / "temp_audio"
        WHISPER_MODEL: str = os.getenv("WHISPER_MODEL", "base")
        WHISPER_DEVICE: str = os.getenv("WHISPER_DEVICE", "cpu")
        WHISPER_COMPUTE_TYPE: str = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
        GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
        HF_AUTH_TOKEN: str = os.getenv("HF_AUTH_TOKEN", "")
        MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "100"))

    settings = StandardSettings()

# Ensure directories exist
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.TEMP_DIR.mkdir(parents=True, exist_ok=True)
