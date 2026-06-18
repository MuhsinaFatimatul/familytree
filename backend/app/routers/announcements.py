from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_admin
from app.models.announcement import Announcement
from app.schemas.announcement import AnnouncementCreate, AnnouncementUpdate

router = APIRouter(prefix="/api/announcements", tags=["announcements"])


@router.get("")
def list_announcements(db: Session = Depends(get_db)):
    items = db.query(Announcement).order_by(Announcement.pinned.desc(), Announcement.id.desc()).all()
    return [
        {
            "id": a.id, "title": a.title, "body": a.body, "author": a.author,
            "pinned": a.pinned, "created_at": str(a.created_at) if a.created_at else "",
        }
        for a in items
    ]


@router.post("", status_code=201)
def create_announcement(data: AnnouncementCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    a = Announcement(title=data.title, body=data.body, author=data.author, pinned=data.pinned)
    db.add(a)
    db.commit()
    db.refresh(a)
    return {
        "id": a.id, "title": a.title, "body": a.body, "author": a.author,
        "pinned": a.pinned, "created_at": str(a.created_at) if a.created_at else "",
    }


@router.patch("/{ann_id}")
def update_announcement(ann_id: int, data: AnnouncementUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    a = db.query(Announcement).get(ann_id)
    if not a:
        raise HTTPException(404)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(a, k, v)
    db.commit()
    db.refresh(a)
    return {
        "id": a.id, "title": a.title, "body": a.body, "author": a.author,
        "pinned": a.pinned, "created_at": str(a.created_at) if a.created_at else "",
    }


@router.delete("/{ann_id}", status_code=204)
def delete_announcement(ann_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    a = db.query(Announcement).get(ann_id)
    if not a:
        raise HTTPException(404)
    db.delete(a)
    db.commit()
