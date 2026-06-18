from pydantic import BaseModel


class SettingsResponse(BaseModel):
    id: int
    family_name: str
    code_prefix: str
    model_config = {"from_attributes": True}


class SettingsUpdate(BaseModel):
    family_name: str | None = None
    code_prefix: str | None = None
