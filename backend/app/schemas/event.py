from pydantic import BaseModel


class AgeBandCreate(BaseModel):
    label: str
    min_age: int
    share: float


class BillItemCreate(BaseModel):
    category: str
    amount: int


class SponsorCreate(BaseModel):
    name: str
    amount: int


class EventCreate(BaseModel):
    name: str
    date_display: str = ""
    date_from: str | None = None
    date_to: str | None = None
    location: str = ""
    cost: int = 0
    share_type: str = "age"
    age_bands: list[AgeBandCreate] = []
    bill_items: list[BillItemCreate] = []
    sponsors: list[SponsorCreate] = []


class EventUpdate(BaseModel):
    name: str | None = None
    date_display: str | None = None
    date_from: str | None = None
    date_to: str | None = None
    location: str | None = None
    cost: int | None = None
    share_type: str | None = None
    age_bands: list[AgeBandCreate] | None = None
    bill_items: list[BillItemCreate] | None = None
    sponsors: list[SponsorCreate] | None = None


class AgeBandResponse(BaseModel):
    id: int
    label: str
    min_age: int
    share: float
    model_config = {"from_attributes": True}


class BillItemResponse(BaseModel):
    id: int
    category: str
    amount: int
    model_config = {"from_attributes": True}


class SponsorResponse(BaseModel):
    id: int
    name: str
    amount: int
    model_config = {"from_attributes": True}


class AttendanceResponse(BaseModel):
    member_id: int
    present: bool
    model_config = {"from_attributes": True}


class EventResponse(BaseModel):
    id: int
    name: str
    date_display: str
    date_from: str | None
    date_to: str | None
    location: str
    cost: int
    share_type: str
    age_bands: list[AgeBandResponse] = []
    bill_items: list[BillItemResponse] = []
    sponsors: list[SponsorResponse] = []
    attendance: list[AttendanceResponse] = []
    media_count: int = 0
    photo_count: int = 0
    video_count: int = 0
    model_config = {"from_attributes": True}


class AttendanceUpdate(BaseModel):
    updates: dict[int, bool]


class BillingRow(BaseModel):
    tier: str
    count: int
    each: int
    total: int
    note: str
    bar_color: str


class BillingResponse(BaseModel):
    total_cost: int
    net_cost: int
    per_share: int
    per_share_label: str
    mode_note: str
    total_shares: float
    rows: list[BillingRow]
