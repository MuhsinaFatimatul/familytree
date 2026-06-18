import os
import uuid
from pathlib import Path

import boto3
from botocore.exceptions import ClientError

from app.config import settings

LOCAL_MEDIA_DIR = Path(__file__).parent.parent / "local_media"
_bucket_verified = False


def _get_s3():
    if not settings.S3_ENDPOINT or not settings.S3_ACCESS_KEY:
        return None
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
        region_name="auto",
    )


def _ensure_bucket(s3):
    global _bucket_verified
    if _bucket_verified:
        return
    try:
        s3.head_bucket(Bucket=settings.S3_BUCKET)
    except ClientError:
        s3.create_bucket(Bucket=settings.S3_BUCKET)
    _bucket_verified = True


def upload_file(data: bytes, filename: str, content_type: str = "application/octet-stream") -> str:
    ext = os.path.splitext(filename)[1]
    key = f"{uuid.uuid4().hex}{ext}"
    s3 = _get_s3()
    if s3:
        _ensure_bucket(s3)
        s3.put_object(
            Bucket=settings.S3_BUCKET, Key=key, Body=data, ContentType=content_type,
        )
    else:
        LOCAL_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
        (LOCAL_MEDIA_DIR / key).write_bytes(data)
    return key


def delete_file(key: str):
    s3 = _get_s3()
    if s3:
        try:
            s3.delete_object(Bucket=settings.S3_BUCKET, Key=key)
        except ClientError:
            pass
    else:
        p = LOCAL_MEDIA_DIR / key
        if p.exists():
            p.unlink()


def get_url(key: str) -> str:
    if not key:
        return ""
    if settings.S3_PUBLIC_BASE:
        return f"{settings.S3_PUBLIC_BASE}/{key}"
    return f"/api/media/file/{key}"


def get_file_bytes(key: str) -> bytes | None:
    s3 = _get_s3()
    if s3:
        try:
            resp = s3.get_object(Bucket=settings.S3_BUCKET, Key=key)
            return resp["Body"].read()
        except ClientError:
            return None
    p = LOCAL_MEDIA_DIR / key
    return p.read_bytes() if p.exists() else None


def get_local_file(key: str) -> Path | None:
    p = LOCAL_MEDIA_DIR / key
    return p if p.exists() else None
