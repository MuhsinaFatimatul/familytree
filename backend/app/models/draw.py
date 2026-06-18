from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class Draw(Base, TimestampMixin):
    __tablename__ = "draws"

    id: Mapped[int] = mapped_column(primary_key=True)
    draw_type: Mapped[str] = mapped_column(String(20))
    pool: Mapped[str] = mapped_column(String(50))
    winner_label: Mapped[str] = mapped_column(String(300))
