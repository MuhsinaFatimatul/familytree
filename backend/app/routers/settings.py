from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_admin
from app.models.family_settings import FamilySettings
from app.schemas.settings import SettingsUpdate
from app.services.codes import regenerate_all_codes

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("")
def get_settings(db: Session = Depends(get_db)):
    s = db.query(FamilySettings).first()
    if not s:
        s = FamilySettings(family_name="The Metro Family", code_prefix="METRO")
        db.add(s)
        db.commit()
        db.refresh(s)
    return {"id": s.id, "family_name": s.family_name, "code_prefix": s.code_prefix}


@router.patch("")
def update_settings(data: SettingsUpdate, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    s = db.query(FamilySettings).first()
    if not s:
        raise HTTPException(404)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return {"id": s.id, "family_name": s.family_name, "code_prefix": s.code_prefix}


@router.post("/regenerate-codes")
def regen_codes(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    regenerate_all_codes(db)
    db.commit()
    return {"ok": True}
