from datetime import date
from typing import Optional

from sqlalchemy import Boolean, Date, Float, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class Event(Base, TimestampMixin):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(300))
    date_display: Mapped[str] = mapped_column(String(200))
    date_from: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    date_to: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    location: Mapped[str] = mapped_column(String(300))
    cost: Mapped[int] = mapped_column(Integer, default=0)
    share_type: Mapped[str] = mapped_column(String(20), default="age")

    age_bands: Mapped[list["AgeBand"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    bill_items: Mapped[list["BillItem"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    sponsors: Mapped[list["Sponsor"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    attendance: Mapped[list["Attendance"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    media: Mapped[list["Media"]] = relationship(back_populates="event", cascade="all, delete-orphan")


class AgeBand(Base):
    __tablename__ = "age_bands"

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    label: Mapped[str] = mapped_column(String(100))
    min_age: Mapped[int] = mapped_column(Integer)
    share: Mapped[float] = mapped_column(Float)

    event: Mapped["Event"] = relationship(back_populates="age_bands")


class BillItem(Base):
    __tablename__ = "bill_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    category: Mapped[str] = mapped_column(String(100))
    amount: Mapped[int] = mapped_column(Integer)

    event: Mapped["Event"] = relationship(back_populates="bill_items")


class Sponsor(Base):
    __tablename__ = "sponsors"

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(200))
    amount: Mapped[int] = mapped_column(Integer)

    event: Mapped["Event"] = relationship(back_populates="sponsors")


class Attendance(Base):
    __tablename__ = "attendance"
    __table_args__ = (UniqueConstraint("event_id", "member_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    member_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="CASCADE"))
    present: Mapped[bool] = mapped_column(Boolean, default=False)

    event: Mapped["Event"] = relationship(back_populates="attendance")


class Media(Base, TimestampMixin):
    __tablename__ = "media"

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    object_key: Mapped[str] = mapped_column(String(500))
    kind: Mapped[str] = mapped_column(String(10), default="photo")

    event: Mapped["Event"] = relationship(back_populates="media")
