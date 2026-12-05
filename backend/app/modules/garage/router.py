import uuid

from fastapi import APIRouter, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser, DbSession
from app.core.db import utcnow
from app.core.errors import AppError
from app.modules.garage.catalog import SPEC_FIELDS, SPEC_FIELDS_BY_KEY, validate_value
from app.modules.garage.models import OdometerReading, Vehicle, VehicleSpec
from app.modules.garage.schemas import (
    OdometerIn,
    OdometerList,
    OdometerOut,
    SpecCompareRow,
    SpecKind,
    SpecsCompareOut,
    SpecsOut,
    SpecsPut,
    SpecValue,
    VehicleCreate,
    VehicleList,
    VehicleOut,
    VehicleUpdate,
)
from app.modules.users.models import User

router = APIRouter(prefix="/vehicles", tags=["garage"])
catalog_router = APIRouter(prefix="/catalog", tags=["catalog"])


# ---------- helpers ----------

def _get_owned(db: Session, user: User, vehicle_id: uuid.UUID) -> Vehicle:
    vehicle = db.get(Vehicle, vehicle_id)
    # Same 404 for "missing" and "belongs to someone else" (no enumeration).
    if vehicle is None or vehicle.owner_id != user.id:
        raise AppError(404, "vehicle_not_found", "Veículo não encontrado")
    return vehicle


def _latest_odometer(db: Session, vehicle_id: uuid.UUID) -> int | None:
    return db.scalar(
        select(func.max(OdometerReading.odometer_km)).where(OdometerReading.vehicle_id == vehicle_id)
    )


def _to_out(db: Session, vehicle: Vehicle) -> VehicleOut:
    out = VehicleOut.model_validate(vehicle)
    out.current_odometer_km = _latest_odometer(db, vehicle.id)
    return out


def _effective_specs(db: Session, vehicle_id: uuid.UUID, kind: SpecKind) -> dict[str, SpecValue]:
    rows = db.scalars(
        select(VehicleSpec)
        .where(VehicleSpec.vehicle_id == vehicle_id, VehicleSpec.kind == kind)
        .order_by(VehicleSpec.valid_from, VehicleSpec.created_at)
    ).all()
    result: dict[str, SpecValue] = {}
    for row in rows:  # later rows win
        if row.value is None:
            result.pop(row.field, None)
        else:
            result[row.field] = SpecValue(
                value=row.value, unit=row.unit, source=row.source, valid_from=row.valid_from
            )
    return result


# ---------- vehicles ----------

@router.get("", response_model=VehicleList)
def list_vehicles(
    user: CurrentUser, db: DbSession, archived: bool = Query(default=False)
) -> VehicleList:
    stmt = select(Vehicle).where(Vehicle.owner_id == user.id)
    stmt = stmt.where(Vehicle.archived_at.is_not(None) if archived else Vehicle.archived_at.is_(None))
    vehicles = db.scalars(stmt.order_by(Vehicle.created_at)).all()
    return VehicleList(items=[_to_out(db, v) for v in vehicles])


@router.post("", response_model=VehicleOut, status_code=201)
def create_vehicle(body: VehicleCreate, user: CurrentUser, db: DbSession) -> VehicleOut:
    if body.id is not None:
        existing = db.get(Vehicle, body.id)
        if existing is not None:
            if existing.owner_id == user.id:
                return _to_out(db, existing)  # idempotent retry from an offline client
            raise AppError(409, "id_conflict", "Identificador já utilizado")

    data = body.model_dump(exclude={"id", "initial_odometer_km"})
    vehicle = Vehicle(id=body.id or uuid.uuid4(), owner_id=user.id, **data)
    db.add(vehicle)
    db.flush()  # vehicle row must exist before rows that reference it (no ORM relationship ordering)
    if body.initial_odometer_km is not None:
        db.add(OdometerReading(vehicle_id=vehicle.id, odometer_km=body.initial_odometer_km,
                               note="Quilometragem inicial no cadastro"))
    db.commit()
    return _to_out(db, vehicle)


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession) -> VehicleOut:
    return _to_out(db, _get_owned(db, user, vehicle_id))


@router.patch("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: uuid.UUID, body: VehicleUpdate, user: CurrentUser, db: DbSession
) -> VehicleOut:
    vehicle = _get_owned(db, user, vehicle_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        if key in {"make", "model", "year", "connection_mode"} and value is None:
            raise AppError(422, "validation_error", f"{key} não pode ser vazio")
        setattr(vehicle, key, value)
    db.commit()
    return _to_out(db, vehicle)


@router.post("/{vehicle_id}/archive", response_model=VehicleOut)
def archive_vehicle(vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession) -> VehicleOut:
    vehicle = _get_owned(db, user, vehicle_id)
    if vehicle.archived_at is None:
        vehicle.archived_at = utcnow()
        db.commit()
    return _to_out(db, vehicle)


@router.post("/{vehicle_id}/unarchive", response_model=VehicleOut)
def unarchive_vehicle(vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession) -> VehicleOut:
    vehicle = _get_owned(db, user, vehicle_id)
    vehicle.archived_at = None
    db.commit()
    return _to_out(db, vehicle)


# ---------- specs ----------

@router.get("/{vehicle_id}/specs", response_model=SpecsOut)
def get_specs(
    vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession, kind: SpecKind = "current"
) -> SpecsOut:
    _get_owned(db, user, vehicle_id)
    return SpecsOut(kind=kind, fields=_effective_specs(db, vehicle_id, kind))


@router.put("/{vehicle_id}/specs", response_model=SpecsOut)
def put_specs(vehicle_id: uuid.UUID, body: SpecsPut, user: CurrentUser, db: DbSession) -> SpecsOut:
    _get_owned(db, user, vehicle_id)
    current = _effective_specs(db, vehicle_id, body.kind)
    errors: list[str] = []
    rows: list[VehicleSpec] = []
    now = utcnow()
    for item in body.items:
        spec = SPEC_FIELDS_BY_KEY.get(item.field)
        if spec is None:
            errors.append(f"{item.field}: campo desconhecido")
            continue
        try:
            value = validate_value(spec, item.value)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        previous = current.get(item.field)
        if previous is not None and previous.value == value and previous.source == item.source:
            continue  # unchanged: keep history clean
        if previous is None and value is None:
            continue
        rows.append(VehicleSpec(vehicle_id=vehicle_id, kind=body.kind, field=item.field,
                                value=value, unit=spec.unit, source=item.source, valid_from=now))
    if errors:
        raise AppError(422, "invalid_spec", "Ficha técnica inválida", {"errors": errors})
    db.add_all(rows)
    db.commit()
    return SpecsOut(kind=body.kind, fields=_effective_specs(db, vehicle_id, body.kind))


@router.get("/{vehicle_id}/specs/compare", response_model=SpecsCompareOut)
def compare_specs(vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession) -> SpecsCompareOut:
    _get_owned(db, user, vehicle_id)
    factory = _effective_specs(db, vehicle_id, "factory")
    current = _effective_specs(db, vehicle_id, "current")
    rows = []
    for spec in SPEC_FIELDS:
        f, c = factory.get(spec.key), current.get(spec.key)
        if f is None and c is None:
            continue
        changed = f is not None and c is not None and f.value != c.value
        rows.append(SpecCompareRow(field=spec.key, factory=f, current=c, changed=changed))
    return SpecsCompareOut(rows=rows)


# ---------- odometer ----------

@router.get("/{vehicle_id}/odometer", response_model=OdometerList)
def list_odometer(vehicle_id: uuid.UUID, user: CurrentUser, db: DbSession) -> OdometerList:
    _get_owned(db, user, vehicle_id)
    rows = db.scalars(
        select(OdometerReading)
        .where(OdometerReading.vehicle_id == vehicle_id)
        .order_by(OdometerReading.read_at.desc(), OdometerReading.created_at.desc())
    ).all()
    return OdometerList(items=[OdometerOut.model_validate(r) for r in rows])


@router.post("/{vehicle_id}/odometer", response_model=OdometerOut, status_code=201)
def add_odometer(
    vehicle_id: uuid.UUID, body: OdometerIn, user: CurrentUser, db: DbSession
) -> OdometerReading:
    _get_owned(db, user, vehicle_id)
    latest = _latest_odometer(db, vehicle_id)
    note = (body.note or "").strip() or None
    if latest is not None and body.odometer_km < latest and note is None:
        # RF-015: odometer can only go down with a justification (e.g. instrument cluster swap).
        raise AppError(
            422,
            "odometer_decrease_requires_note",
            f"Quilometragem menor que a última registrada ({latest} km). Informe uma justificativa.",
            {"latest_km": latest},
        )
    reading = OdometerReading(vehicle_id=vehicle_id, odometer_km=body.odometer_km,
                              read_at=body.read_at or utcnow(), note=note)
    db.add(reading)
    db.commit()
    return reading


# ---------- catalog ----------

@catalog_router.get("/spec-fields")
def spec_fields() -> dict:
    return {"items": [f.as_dict() for f in SPEC_FIELDS]}
