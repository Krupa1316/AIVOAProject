from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    database_url: str = "postgresql://complaints_user:complaints_pass@localhost:5432/complaints_db"
    groq_api_key: str = ""
    # gemma2-9b-it (the model named in the assignment) has been decommissioned by Groq;
    # llama-3.3-70b-versatile is the assignment's explicitly-allowed fallback. Override via
    # GROQ_EXTRACTION_MODEL if Groq's catalog changes again.
    groq_extraction_model: str = "llama-3.3-70b-versatile"


settings = Settings()
