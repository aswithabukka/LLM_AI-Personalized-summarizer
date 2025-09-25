from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    # API Keys
    OPENAI_API_KEY: str
    COHERE_API_KEY: Optional[str] = None
    
    # Database
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/personatutor"
    
    # Storage Paths
    VIDEO_STORAGE_PATH: str = "./videos"
    AUDIO_STORAGE_PATH: str = "./audio"
    TRANSCRIPT_STORAGE_PATH: str = "./transcripts"
    CHROMA_PERSIST_DIRECTORY: str = "./chroma_db"
    
    # Development
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"
    
    class Config:
        env_file = ".env"
        case_sensitive = True


def get_settings() -> Settings:
    return Settings()
