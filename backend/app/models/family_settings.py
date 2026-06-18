from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class FamilySettings(Base, TimestampMixin):
    __tablename__ = "family_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    family_name: Mapped[str] = mapped_column(String(200), default="The Metro Family")
    code_prefix: Mapped[str] = mapped_column(String(20), default="METRO")
