"""
Authentication routes.

    POST /auth/login        JSON {email, password} -> {access_token, ...}
    POST /auth/login-form   OAuth2 password-grant form (used by Swagger "Authorize")
    GET  /auth/me           Returns the current authenticated user
    POST /auth/logout       Stateless — frontend simply discards the token (returns 204)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

import models
import schemas
from auth import (
    JWT_EXPIRES_MINUTES,
    create_access_token,
    get_current_user,
    verify_password,
)
from database import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])


def _authenticate(db: Session, email: str, password: str) -> models.User:
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not user.is_active or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


@router.post("/login", response_model=schemas.TokenResponse)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    """Standard JSON login used by the React frontend."""
    user = _authenticate(db, payload.email, payload.password)
    token = create_access_token(subject=user.email, role=user.role, user_id=user.user_id)
    return schemas.TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=JWT_EXPIRES_MINUTES * 60,
        user=schemas.UserResponse.model_validate(user),
    )


@router.post("/login-form", response_model=schemas.TokenResponse, include_in_schema=False)
def login_form(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    OAuth2 password grant — used by Swagger UI's Authorize dialog so reviewers
    can call protected endpoints from /docs without manually crafting headers.
    The `username` field is the email.
    """
    user = _authenticate(db, form.username, form.password)
    token = create_access_token(subject=user.email, role=user.role, user_id=user.user_id)
    return schemas.TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=JWT_EXPIRES_MINUTES * 60,
        user=schemas.UserResponse.model_validate(user),
    )


@router.get("/me", response_model=schemas.UserResponse)
def me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(_: models.User = Depends(get_current_user)):
    """
    Stateless logout — the frontend simply drops the JWT.
    Endpoint exists for symmetry and audit hooks.
    """
    return None
