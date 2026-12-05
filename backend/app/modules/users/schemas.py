import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UnitPrefs(BaseModel):
    distance: Literal["km", "mi"] = "km"
    volume: Literal["l", "gal"] = "l"
    consumption: Literal["km_l", "l_100km", "mpg"] = "km_l"
    temperature: Literal["c", "f"] = "c"
    pressure: Literal["psi", "bar", "kpa"] = "psi"


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=120)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class RefreshIn(BaseModel):
    refresh_token: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    name: str
    locale: str
    unit_prefs: UnitPrefs
    created_at: datetime


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    locale: Literal["pt-BR", "en-US", "es-ES"] | None = None
    unit_prefs: UnitPrefs | None = None
