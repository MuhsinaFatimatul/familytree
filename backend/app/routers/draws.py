from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models.draw import Draw
from app.schemas.draw import DrawRequest
from app.services.draw import run_draw

router = APIRouter(prefix="/api/draws", tags=["draws"])


@router.get("")
def list_draws(db: Session = Depends(get_db)):
    draws = db.query(Draw).order_by(Draw.id.desc()).all()
    return [
        {
            "id": d.id, "draw_type": d.draw_type, "pool": d.pool,
            "winner_label": d.winner_label,
            "created_at": str(d.created_at) if d.created_at else "",
        }
        for d in draws
    ]


@router.post("", status_code=201)
def create_draw(req: DrawRequest, db: Session = Depends(get_db)):
    try:
        draw = run_draw(db, req.draw_type, req.pool)
    except ValueError as e:
        raise HTTPException(400, str(e))
    return {
        "id": draw.id, "draw_type": draw.draw_type, "pool": draw.pool,
        "winner_label": draw.winner_label,
        "created_at": str(draw.created_at) if draw.created_at else "",
    }
