from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db, get_current_admin
from app.models.member import Member, member_parents
from app.models.event import Attendance
from app.schemas.member import MemberCreate, MemberUpdate, MemberResponse
from app.services.codes import assign_code
from app.storage import upload_file, delete_file, get_url

router = APIRouter(prefix="/api/members", tags=["members"])


def _to_response(m: Member, db: Session) -> dict:
    from sqlalchemy import select
    parent_ids = [
        r[0] for r in db.execute(
            select(member_parents.c.parent_id).where(member_parents.c.child_id == m.id)
        ).fetchall()
    ]
    children_ids = [
        r[0] for r in db.execute(
            select(member_parents.c.child_id).where(member_parents.c.parent_id == m.id)
        ).fetchall()
    ]
    return {
        "id": m.id, "name": m.name, "generation": m.generation, "gender": m.gender,
        "born": m.born, "died": m.died, "deceased": m.deceased, "spouse_id": m.spouse_id,
        "married_in": m.married_in, "code": m.code, "photo_key": m.photo_key,
        "photo_url": get_url(m.photo_key) if m.photo_key else None,
        "x": m.x, "y": m.y, "parent_ids": parent_ids, "children_ids": children_ids,
    }


@router.get("")
def list_members(db: Session = Depends(get_db)):
    members = db.query(Member).order_by(Member.generation, Member.id).all()
    return [_to_response(m, db) for m in members]


@router.post("", status_code=201)
def create_member(data: MemberCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    m = Member(
        name=data.name, generation=data.generation, gender=data.gender,
        born=data.born, died=data.died, deceased=data.deceased,
        spouse_id=data.spouse_id, married_in=data.married_in,
        x=data.x, y=data.y,
    )
    db.add(m)
    db.flush()
    assign_code(db, m)
    if data.spouse_id:
        spouse = db.query(Member).get(data.spouse_id)
        if spouse:
            spouse.spouse_id = m.id
    for pid in data.parent_ids:
        db.execute(member_parents.insert().values(child_id=m.id, parent_id=pid))
    db.commit()
    db.refresh(m)
    return _to_response(m, db)


@router.get("/{member_id}")
def get_member(member_id: int, db: Session = Depends(get_db)):
    m = db.query(Member).get(member_id)
    if not m:
        raise HTTPException(404, "Member not found")
    resp = _to_response(m, db)
    att = db.query(Attendance).filter(Attendance.member_id == m.id).all()
    resp["attendance"] = [{"event_id": a.event_id, "present": a.present} for a in att]
    return resp


@router.patch("/{member_id}")
def update_member(member_id: int, data: MemberUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    m = db.query(Member).get(member_id)
    if not m:
        raise HTTPException(404, "Member not found")
    updates = data.model_dump(exclude_unset=True)
    parent_ids = updates.pop("parent_ids", None)
    new_spouse_id = updates.pop("spouse_id", None)
    for k, v in updates.items():
        setattr(m, k, v)
    if "spouse_id" in data.model_fields_set:
        old_spouse_id = m.spouse_id
        if old_spouse_id and old_spouse_id != new_spouse_id:
            old_spouse = db.query(Member).get(old_spouse_id)
            if old_spouse and old_spouse.spouse_id == m.id:
                old_spouse.spouse_id = None
        m.spouse_id = new_spouse_id
        if new_spouse_id:
            new_spouse = db.query(Member).get(new_spouse_id)
            if new_spouse:
                new_spouse.spouse_id = m.id
    if parent_ids is not None:
        db.execute(member_parents.delete().where(member_parents.c.child_id == m.id))
        for pid in parent_ids:
            db.execute(member_parents.insert().values(child_id=m.id, parent_id=pid))
    db.commit()
    db.refresh(m)
    return _to_response(m, db)


@router.delete("/{member_id}", status_code=204)
def delete_member(member_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    m = db.query(Member).get(member_id)
    if not m:
        raise HTTPException(404, "Member not found")
    if m.photo_key:
        delete_file(m.photo_key)
    db.execute(member_parents.delete().where(
        (member_parents.c.child_id == m.id) | (member_parents.c.parent_id == m.id)
    ))
    db.delete(m)
    db.commit()


@router.post("/{member_id}/photo")
def upload_photo(member_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), _=Depends(get_current_admin)):
    m = db.query(Member).get(member_id)
    if not m:
        raise HTTPException(404, "Member not found")
    data = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(413, f"File exceeds {settings.MAX_UPLOAD_MB} MB limit")
    if m.photo_key:
        delete_file(m.photo_key)
    key = upload_file(data, file.filename or "photo.jpg", file.content_type or "image/jpeg")
    m.photo_key = key
    db.commit()
    return {"photo_key": key, "photo_url": get_url(key)}


@router.delete("/{member_id}/photo", status_code=204)
def remove_photo(member_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    m = db.query(Member).get(member_id)
    if not m:
        raise HTTPException(404, "Member not found")
    if m.photo_key:
        delete_file(m.photo_key)
        m.photo_key = None
        db.commit()
