"""
Authentication & RBAC utilities.

Responsibilities:
    - hash / verify passwords with bcrypt (via passlib)
    - encode / decode JWT access tokens
    - FastAPI dependencies: get_current_user, require_admin
    - seed the two default users (admin@gmail.com, user@gmail.com) on startup
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

import models
from database import SessionLocal, get_db


# ---------------------------------------------------------------------------
# Configuration (overridable via .env)
# ---------------------------------------------------------------------------
JWT_SECRET_KEY: str = os.getenv(
    "JWT_SECRET_KEY",
    "change-me-in-production-this-is-not-a-real-secret-please",
)
JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRES_MINUTES: int = int(os.getenv("JWT_EXPIRES_MINUTES", "720"))  # 12h default


# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# JWT
# ---------------------------------------------------------------------------
def create_access_token(*, subject: str, role: str, user_id: int) -> str:
    """Encode an access token with subject (email), role and user_id claims."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": subject,
        "role": role,
        "uid": user_id,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=JWT_EXPIRES_MINUTES)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


# ---------------------------------------------------------------------------
# FastAPI dependencies
# ---------------------------------------------------------------------------
# `tokenUrl` lets Swagger UI's "Authorize" button drive a login form.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login-form", auto_error=True)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    payload = decode_access_token(token)
    user_id = payload.get("uid")
    if user_id is None:
        raise HTTPException(status_code=401, detail="Token missing subject")

    user = db.query(models.User).filter(models.User.user_id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User no longer active")
    return user


def require_admin(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required for this action.",
        )
    return user


# ---------------------------------------------------------------------------
# Bootstrap default users
# ---------------------------------------------------------------------------
DEFAULT_USERS = [
    {
        "email": "admin@gmail.com",
        "full_name": "FMS Administrator",
        "password": "85Singh85@",
        "role": "admin",
    },
    {
        "email": "user@gmail.com",
        "full_name": "Default Viewer",
        "password": "85Singh85@",
        "role": "user",
    },
]


def seed_default_users() -> None:
    """Insert admin@gmail.com and user@gmail.com if they don't exist."""
    db = SessionLocal()
    try:
        for entry in DEFAULT_USERS:
            existing = db.query(models.User).filter(models.User.email == entry["email"]).first()
            if existing:
                continue
            db.add(models.User(
                email=entry["email"],
                full_name=entry["full_name"],
                hashed_password=hash_password(entry["password"]),
                role=entry["role"],
                is_active=1,
            ))
        db.commit()
    finally:
        db.close()
