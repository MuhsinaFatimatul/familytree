from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+psycopg://fr:fr@localhost:5432/familyroots"
    JWT_SECRET: str = "dev-secret-change-me"
    JWT_EXPIRES_MIN: int = 10080
    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str = "metro"
    CORS_ORIGINS: str = "http://localhost:5173"
    COOKIE_DOMAIN: str = ""
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    S3_ENDPOINT: str = ""
    S3_BUCKET: str = "family-roots-media"
    S3_ACCESS_KEY: str = ""
    S3_SECRET_KEY: str = ""
    S3_PUBLIC_BASE: str = ""
    MAX_UPLOAD_MB: int = 5

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
