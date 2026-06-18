from typing import Optional

from sqlalchemy import Boolean, Column, Float, ForeignKey, Integer, String, Table
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

member_parents = Table(
    "member_parents",
    Base.metadata,
    Column("child_id", Integer, ForeignKey("members.id"), primary_key=True),
    Column("parent_id", Integer, ForeignKey("members.id"), primary_key=True),
)


class Member(Base, TimestampMixin):
    __tablename__ = "members"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    generation: Mapped[int] = mapped_column(Integer)
    gender: Mapped[str] = mapped_column(String(1))
    born: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    died: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    deceased: Mapped[bool] = mapped_column(Boolean, default=False)
    spouse_id: Mapped[Optional[int]] = mapped_column(ForeignKey("members.id"), nullable=True)
    married_in: Mapped[bool] = mapped_column(Boolean, default=False)
    code: Mapped[str] = mapped_column(String(30), default="")
    photo_key: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    x: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    y: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    spouse: Mapped[Optional["Member"]] = relationship(
        "Member", remote_side="Member.id", foreign_keys=[spouse_id]
    )
    parents: Mapped[list["Member"]] = relationship(
        "Member", secondary=member_parents,
        primaryjoin="Member.id == member_parents.c.child_id",
        secondaryjoin="Member.id == member_parents.c.parent_id",
        backref="children_rel",
    )
