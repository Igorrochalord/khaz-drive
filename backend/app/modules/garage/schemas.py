import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

ConnectionMode = Literal["obd", "manual"]
SpecKind = Literal["factory", "current"]
SpecSource = Literal["fabrica", "manual", "medido", "estimado"]

_MAX_YEAR = datetime.now(UTC).year + 2


class VehicleBase(BaseModel):
    nickname: str | None = Field(default=None, max_length=80)
    make: str = Field(min_length=1, max_length=80)
    model: str = Field(min_length=1, max_length=80)
    year: int = Field(ge=1886, le=_MAX_YEAR)
    trim: str | None = Field(default=None, max_length=120)
    vin: str | None = Field(default=None, max_length=32)
    plate: str | None = Field(default=None, max_length=16)
    connection_mode: ConnectionMode = "manual"
    notes: str | None = Field(default=None, max_length=5000)


class VehicleCreate(VehicleBase):
    # Optional client-generated id (offline-first, idempotent create).
    id: uuid.UUID | None = None
    initial_odometer_km: int | None = Field(default=None, ge=0, le=5_000_000)


class VehicleUpdate(BaseModel):
    nickname: str | None = Field(default=None, max_length=80)
    make: str | None = Field(default=None, min_length=1, max_length=80)
    model: str | None = Field(default=None, min_length=1, max_length=80)
    year: int | None = Field(default=None, ge=1886, le=_MAX_YEAR)
    trim: str | None = Field(default=None, max_length=120)
    vin: str | None = Field(default=None, max_length=32)
    plate: str | None = Field(default=None, max_length=16)
    connection_mode: ConnectionMode | None = None
    notes: str | None = Field(default=None, max_length=5000)


class VehicleOut(VehicleBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime
    current_odometer_km: int | None = None


class VehicleList(BaseModel):
    items: list[VehicleOut]


class SpecItemIn(BaseModel):
    field: str
    value: Any = None
    source: SpecSource = "manual"


class SpecsPut(BaseModel):
    kind: SpecKind
    items: list[SpecItemIn] = Field(min_length=1, max_length=200)


class SpecValue(BaseModel):
    value: Any
    unit: str | None
    source: SpecSource
    valid_from: datetime


class SpecsOut(BaseModel):
    kind: SpecKind
    fields: dict[str, SpecValue]


class SpecCompareRow(BaseModel):
    field: str
    factory: SpecValue | None
    current: SpecValue | None
    changed: bool


class SpecsCompareOut(BaseModel):
    rows: list[SpecCompareRow]


class OdometerIn(BaseModel):
    odometer_km: int = Field(ge=0, le=5_000_000)
    read_at: datetime | None = None
    note: str | None = Field(default=None, max_length=1000)


class OdometerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    read_at: datetime
    odometer_km: int
    source: str
    note: str | None


class OdometerList(BaseModel):
    items: list[OdometerOut]
