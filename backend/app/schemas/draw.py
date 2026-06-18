from pydantic import BaseModel


class DrawRequest(BaseModel):
    draw_type: str
    pool: str = "all"


class DrawResponse(BaseModel):
    id: int
    draw_type: str
    pool: str
    winner_label: str
    created_at: str
    model_config = {"from_attributes": True}
