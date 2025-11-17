from pathlib import Path
import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv
from typing import Optional

# Correctly load the .env file from the backend directory
load_dotenv(dotenv_path=Path(__file__).resolve().parent / '.env')

class Settings(BaseSettings):
    model_config = SettingsConfigDict(case_sensitive=True)

    # Global settings - directly fetch with defaults to avoid NoneType issues
    SECRET_KEY: str = os.getenv("SECRET_KEY", "supersecretdevkey")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

    # Initial Admin User Settings
    INITIAL_ADMIN_EMAIL: str = os.getenv("INITIAL_ADMIN_EMAIL", "admin@a2ztest.com")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "password123")

    # Mail settings (will be set in __init__)
    MAIL_USERNAME: Optional[str] = None
    MAIL_PASSWORD: Optional[str] = None
    MAIL_FROM: Optional[str] = None
    MAIL_PORT: Optional[int] = None
    MAIL_SERVER: Optional[str] = None
    MAIL_STARTTLS: Optional[bool] = None
    MAIL_SSL_TLS: Optional[bool] = None

    # Logging Settings
    LOG_FILE_NAME: str = os.getenv("LOG_FILE_NAME", "app.log")

    # Environment-specific settings - will be dynamically overridden in __init__
    DB_TYPE: Optional[str] = None
    DB_USER: Optional[str] = None
    DB_PASSWORD: Optional[str] = None
    DB_HOST: Optional[str] = None
    DB_PORT: Optional[int] = None
    DB_NAME: Optional[str] = None
    DATABASE_URL: Optional[str] = None
    EXAM_FRONTEND_URL: Optional[str] = None
    API_BASE_URL: Optional[str] = None
    CORS_ORIGINS: list[str] = [] # New setting

    def __init__(self, **data):
        super().__init__(**data)
        
        # Determine prefix based on APP_ENV
        app_env = os.getenv("APP_ENV", "development").upper()
        print(f"DEBUG: APP_ENV is set to: {app_env}") # Add this line to debug APP_ENV
        # Correctly derive the prefix based on common conventions
        if app_env == "DEVELOPMENT":
            prefix = "DEV_"
        elif app_env == "QA":
            prefix = "QA_"
        elif app_env == "PRODUCTION":
            prefix = "PROD_"
        else:
            prefix = "" # Fallback for unknown environments, or no prefix

        # Dynamically assign values for environment-specific settings with prefix
        self.DB_TYPE = os.getenv(f"{prefix}DB_TYPE", self.DB_TYPE)
        self.DB_USER = os.getenv(f"{prefix}DB_USER", self.DB_USER)
        self.DB_PASSWORD = os.getenv(f"{prefix}DB_PASSWORD", self.DB_PASSWORD)
        self.DB_HOST = os.getenv(f"{prefix}DB_HOST", self.DB_HOST)
        self.DB_PORT = int(os.getenv(f"{prefix}DB_PORT")) if os.getenv(f"{prefix}DB_PORT") else None
        self.DB_NAME = os.getenv(f"{prefix}DB_NAME", self.DB_NAME)
        self.DATABASE_URL = os.getenv(f"{prefix}DATABASE_URL", self.DATABASE_URL)
        self.EXAM_FRONTEND_URL = os.getenv(f"{prefix}EXAM_FRONTEND_URL", self.EXAM_FRONTEND_URL)
        self.API_BASE_URL = os.getenv(f"{prefix}API_BASE_URL", self.API_BASE_URL)
        # CORS_ORIGINS should be a comma-separated string in .env, then split into a list
        cors_origins_str = os.getenv(f"{prefix}CORS_ORIGINS", "")
        self.CORS_ORIGINS = [origin.strip() for origin in cors_origins_str.split(',') if origin.strip()] if cors_origins_str else []

        # Dynamically assign mail settings from environment variables
        # Ensure we're using the correct default for type casting (e.g., bool from string)
        self.MAIL_USERNAME = os.getenv(f"{prefix}MAIL_USERNAME", self.MAIL_USERNAME)
        self.MAIL_PASSWORD = os.getenv(f"{prefix}MAIL_PASSWORD", self.MAIL_PASSWORD)
        self.MAIL_FROM = os.getenv(f"{prefix}MAIL_FROM", self.MAIL_FROM)
        self.MAIL_PORT = int(os.getenv(f"{prefix}MAIL_PORT")) if os.getenv(f"{prefix}MAIL_PORT") else None
        self.MAIL_SERVER = os.getenv(f"{prefix}MAIL_SERVER", self.MAIL_SERVER)
        self.MAIL_STARTTLS = (os.getenv(f"{prefix}MAIL_STARTTLS", "False").lower() == 'true') if os.getenv(f"{prefix}MAIL_STARTTLS") else None
        self.MAIL_SSL_TLS = (os.getenv(f"{prefix}MAIL_SSL_TLS", "True").lower() == 'true') if os.getenv(f"{prefix}MAIL_SSL_TLS") else None

settings = Settings()
