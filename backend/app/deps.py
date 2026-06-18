from fastapi import Cookie, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db as _get_db
from app.security import COOKIE_NAME, verify_token


def get_db():
    yield from _get_db()


def get_current_admin(fr_token: str | None = Cookie(None, alias=COOKIE_NAME)):
    if not fr_token:
        raise HTTPException(401, "Not authenticated")
    payload = verify_token(fr_token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(401, "Not authenticated")
    return payload


def get_optional_admin(fr_token: str | None = Cookie(None, alias=COOKIE_NAME)):
    if not fr_token:
        return None
    payload = verify_token(fr_token)
    if not payload or payload.get("role") != "admin":
        return None
    return payload
