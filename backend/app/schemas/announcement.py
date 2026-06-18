from pydantic import BaseModel


class AnnouncementCreate(BaseModel):
    title: str
    body: str
    author: str = "Admin"
    pinned: bool = False


class AnnouncementUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    author: str | None = None
    pinned: bool | None = None


class AnnouncementResponse(BaseModel):
    id: int
    title: str
    body: str
    author: str
    pinned: bool
    created_at: str
    model_config = {"from_attributes": True}
