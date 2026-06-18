from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db, get_optional_admin
from app.models.user import User
from app.schemas.auth import LoginRequest, AuthResponse
from app.security import COOKIE_NAME, create_access_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login")
def login(req: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == req.username).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    token = create_access_token({"sub": user.username, "role": user.role})
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        domain=settings.COOKIE_DOMAIN or None,
        max_age=settings.JWT_EXPIRES_MIN * 60,
        path="/",
    )
    return {"admin": True}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        domain=settings.COOKIE_DOMAIN or None,
    )
    return {"ok": True}


@router.get("/me", response_model=AuthResponse)
def me(admin=Depends(get_optional_admin)):
    if admin:
        return AuthResponse(authenticated=True, role="admin")
    return AuthResponse(authenticated=False)
