from pydantic import BaseModel


class AlbumCreate(BaseModel):
    name: str
    type: str = "Album"
    date_display: str = ""


class PhotoResponse(BaseModel):
    id: int
    album_id: int
    object_key: str
    caption: str | None
    kind: str
    url: str = ""
    tag_member_ids: list[int] = []
    model_config = {"from_attributes": True}


class AlbumResponse(BaseModel):
    id: int
    name: str
    type: str
    date_display: str
    photo_count: int = 0
    photos: list[PhotoResponse] = []
    model_config = {"from_attributes": True}
