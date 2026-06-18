import mimetypes

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db, get_current_admin
from app.models.event import Event, Media
from app.storage import upload_file, get_url, get_local_file, get_file_bytes

router = APIRouter(prefix="/api", tags=["media"])


@router.post("/events/{event_id}/media")
def upload_media(event_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), _=Depends(get_current_admin)):
    e = db.query(Event).get(event_id)
    if not e:
        raise HTTPException(404)
    data = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(413, f"File exceeds {settings.MAX_UPLOAD_MB} MB limit")
    ct = file.content_type or ""
    kind = "video" if "video" in ct else "photo"
    key = upload_file(data, file.filename or "media", ct)
    m = Media(event_id=event_id, object_key=key, kind=kind)
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"id": m.id, "object_key": key, "kind": kind, "url": get_url(key)}


@router.get("/media/file/{key}")
def serve_file(key: str):
    p = get_local_file(key)
    if p:
        return FileResponse(str(p))
    data = get_file_bytes(key)
    if not data:
        raise HTTPException(404)
    ct = mimetypes.guess_type(key)[0] or "application/octet-stream"
    return Response(content=data, media_type=ct)
