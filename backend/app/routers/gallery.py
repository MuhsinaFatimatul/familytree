from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db, get_current_admin
from app.models.gallery import Album, Photo, PhotoTag
from app.schemas.gallery import AlbumCreate
from app.storage import upload_file, get_url

router = APIRouter(prefix="/api/albums", tags=["gallery"])


def _album_response(a: Album, include_photos: bool = False):
    resp = {
        "id": a.id, "name": a.name, "type": a.type, "date_display": a.date_display,
        "photo_count": len(a.photos),
    }
    if include_photos:
        resp["photos"] = [
            {
                "id": p.id, "album_id": p.album_id, "object_key": p.object_key,
                "caption": p.caption, "kind": p.kind,
                "url": get_url(p.object_key) if p.object_key else "",
                "tag_member_ids": [t.member_id for t in p.tags],
            }
            for p in a.photos
        ]
    return resp


@router.get("")
def list_albums(db: Session = Depends(get_db)):
    albums = db.query(Album).order_by(Album.id).all()
    return [_album_response(a) for a in albums]


@router.post("", status_code=201)
def create_album(data: AlbumCreate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    a = Album(name=data.name, type=data.type, date_display=data.date_display)
    db.add(a)
    db.commit()
    db.refresh(a)
    return _album_response(a)


@router.get("/{album_id}")
def get_album(album_id: int, db: Session = Depends(get_db)):
    a = db.query(Album).get(album_id)
    if not a:
        raise HTTPException(404)
    return _album_response(a, include_photos=True)


@router.post("/{album_id}/photos", status_code=201)
def upload_photo(album_id: int, file: UploadFile = File(...), caption: str = "", db: Session = Depends(get_db)):
    a = db.query(Album).get(album_id)
    if not a:
        raise HTTPException(404)
    data = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(413, f"File exceeds {settings.MAX_UPLOAD_MB} MB limit")
    ct = file.content_type or ""
    kind = "video" if "video" in ct else "photo"
    key = upload_file(data, file.filename or "photo.jpg", ct)
    p = Photo(album_id=album_id, object_key=key, caption=caption, kind=kind)
    db.add(p)
    db.commit()
    db.refresh(p)
    return {
        "id": p.id, "album_id": p.album_id, "object_key": key,
        "caption": p.caption, "kind": p.kind, "url": get_url(key),
        "tag_member_ids": [],
    }


@router.delete("/{album_id}", status_code=204)
def delete_album(album_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    a = db.query(Album).get(album_id)
    if not a:
        raise HTTPException(404)
    db.delete(a)
    db.commit()
