from pydantic import BaseModel


class MemberBase(BaseModel):
    name: str
    generation: int
    gender: str
    born: int | None = None
    died: int | None = None
    deceased: bool = False
    spouse_id: int | None = None
    married_in: bool = False
    x: float | None = None
    y: float | None = None


class MemberCreate(MemberBase):
    parent_ids: list[int] = []


class MemberUpdate(BaseModel):
    name: str | None = None
    generation: int | None = None
    gender: str | None = None
    born: int | None = None
    died: int | None = None
    deceased: bool | None = None
    spouse_id: int | None = None
    married_in: bool | None = None
    x: float | None = None
    y: float | None = None
    parent_ids: list[int] | None = None


class MemberResponse(BaseModel):
    id: int
    name: str
    generation: int
    gender: str
    born: int | None
    died: int | None
    deceased: bool
    spouse_id: int | None
    married_in: bool
    code: str
    photo_key: str | None
    photo_url: str | None = None
    x: float | None
    y: float | None
    parent_ids: list[int] = []
    children_ids: list[int] = []

    model_config = {"from_attributes": True}
