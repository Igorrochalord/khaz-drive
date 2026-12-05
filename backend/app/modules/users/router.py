import uuid

import jwt
from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.core.errors import AppError
from app.core.security import create_token, decode_token, hash_password, verify_password
from app.modules.users.models import User
from app.modules.users.schemas import (
    LoginIn,
    RefreshIn,
    RegisterIn,
    TokenPair,
    UnitPrefs,
    UserOut,
    UserUpdate,
)

auth_router = APIRouter(prefix="/auth", tags=["auth"])
me_router = APIRouter(prefix="/me", tags=["users"])


def _tokens(user: User) -> TokenPair:
    sub = str(user.id)
    return TokenPair(access_token=create_token(sub, "access"), refresh_token=create_token(sub, "refresh"))


@auth_router.post("/register", response_model=TokenPair, status_code=201)
def register(body: RegisterIn, db: DbSession) -> TokenPair:
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise AppError(409, "email_taken", "Este e-mail já está cadastrado")
    user = User(
        email=email,
        password_hash=hash_password(body.password),
        name=body.name.strip(),
        unit_prefs=UnitPrefs().model_dump(),
    )
    db.add(user)
    db.commit()
    return _tokens(user)


@auth_router.post("/login", response_model=TokenPair)
def login(body: LoginIn, db: DbSession) -> TokenPair:
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        raise AppError(401, "invalid_credentials", "E-mail ou senha incorretos")
    return _tokens(user)


@auth_router.post("/refresh", response_model=TokenPair)
def refresh(body: RefreshIn, db: DbSession) -> TokenPair:
    try:
        user_id = uuid.UUID(decode_token(body.refresh_token, "refresh"))
    except (jwt.InvalidTokenError, ValueError):
        raise AppError(401, "invalid_token", "Sessão expirada, faça login novamente") from None
    user = db.get(User, user_id)
    if user is None:
        raise AppError(401, "invalid_token", "Sessão expirada, faça login novamente")
    return _tokens(user)


@me_router.get("", response_model=UserOut)
def get_me(user: CurrentUser) -> User:
    return user


@me_router.patch("", response_model=UserOut)
def update_me(body: UserUpdate, user: CurrentUser, db: DbSession) -> User:
    if body.name is not None:
        user.name = body.name.strip()
    if body.locale is not None:
        user.locale = body.locale
    if body.unit_prefs is not None:
        user.unit_prefs = body.unit_prefs.model_dump()
    db.commit()
    return user
