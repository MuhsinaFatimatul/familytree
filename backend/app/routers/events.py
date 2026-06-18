from datetime import date as date_type

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_admin
from app.models.event import Event, AgeBand, BillItem, Sponsor, Attendance, Media
from app.models.member import Member
from app.schemas.event import EventCreate, EventUpdate, AttendanceUpdate, BillingResponse
from app.services.billing import compute_billing

router = APIRouter(prefix="/api/events", tags=["events"])


def _event_response(e: Event):
    return {
        "id": e.id, "name": e.name, "date_display": e.date_display,
        "date_from": str(e.date_from) if e.date_from else None,
        "date_to": str(e.date_to) if e.date_to else None,
        "location": e.location, "cost": e.cost, "share_type": e.share_type,
        "age_bands": [{"id": b.id, "label": b.label, "min_age": b.min_age, "share": b.share} for b in e.age_bands],
        "bill_items": [{"id": b.id, "category": b.category, "amount": b.amount} for b in e.bill_items],
        "sponsors": [{"id": s.id, "name": s.name, "amount": s.amount} for s in e.sponsors],
        "attendance": [{"member_id": a.member_id, "present": a.present} for a in e.attendance],
        "media_count": len(e.media),
        "photo_count": sum(1 for m in e.media if m.kind == "photo"),
        "video_count": sum(1 for m in e.media if m.kind == "video"),
    }


@router.get("")
def list_events(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.id).all()
    return [_event_response(e) for e in events]


@router.post("", status_code=201)
def create_event(data: EventCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    e = Event(
        name=data.name, date_display=data.date_display, location=data.location,
        cost=data.cost, share_type=data.share_type,
    )
    if data.date_from:
        try:
            e.date_from = date_type.fromisoformat(data.date_from)
        except ValueError:
            pass
    if data.date_to:
        try:
            e.date_to = date_type.fromisoformat(data.date_to)
        except ValueError:
            pass
    db.add(e)
    db.flush()
    for b in data.age_bands:
        db.add(AgeBand(event_id=e.id, label=b.label, min_age=b.min_age, share=b.share))
    for b in data.bill_items:
        db.add(BillItem(event_id=e.id, category=b.category, amount=b.amount))
    for s in data.sponsors:
        db.add(Sponsor(event_id=e.id, name=s.name, amount=s.amount))
    db.commit()
    db.refresh(e)
    return _event_response(e)


@router.get("/{event_id}")
def get_event(event_id: int, db: Session = Depends(get_db)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    return _event_response(e)


@router.patch("/{event_id}")
def update_event(event_id: int, data: EventUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    updates = data.model_dump(exclude_unset=True)
    age_bands = updates.pop("age_bands", None)
    bill_items = updates.pop("bill_items", None)
    sponsors = updates.pop("sponsors", None)
    for k, v in updates.items():
        if k in ("date_from", "date_to") and v:
            try:
                v = date_type.fromisoformat(v)
            except ValueError:
                continue
        setattr(e, k, v)
    if age_bands is not None:
        db.query(AgeBand).filter(AgeBand.event_id == e.id).delete()
        for b in age_bands:
            db.add(AgeBand(event_id=e.id, label=b.label, min_age=b.min_age, share=b.share))
    if bill_items is not None:
        db.query(BillItem).filter(BillItem.event_id == e.id).delete()
        for b in bill_items:
            db.add(BillItem(event_id=e.id, category=b.category, amount=b.amount))
    if sponsors is not None:
        db.query(Sponsor).filter(Sponsor.event_id == e.id).delete()
        for s in sponsors:
            db.add(Sponsor(event_id=e.id, name=s.name, amount=s.amount))
    db.commit()
    db.refresh(e)
    return _event_response(e)


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    db.delete(e)
    db.commit()


@router.put("/{event_id}/attendance")
def update_attendance(event_id: int, data: AttendanceUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    for mid, present in data.updates.items():
        att = db.query(Attendance).filter(Attendance.event_id == event_id, Attendance.member_id == mid).first()
        if att:
            att.present = present
        else:
            db.add(Attendance(event_id=event_id, member_id=mid, present=present))
    db.commit()
    return {"ok": True}


@router.get("/{event_id}/billing")
def get_billing(event_id: int, db: Session = Depends(get_db)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    present_ids = [a.member_id for a in e.attendance if a.present]
    present = db.query(Member).filter(Member.id.in_(present_ids)).all() if present_ids else []
    all_members = db.query(Member).all()
    return compute_billing(e, present, all_members)
