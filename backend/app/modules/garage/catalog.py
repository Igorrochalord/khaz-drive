"""Catalog of technical-spec fields (docs/database/modelo-er.md → vehicle_specs).

Values are stored in metric units; the UI converts according to the user's preferences.
"""

from dataclasses import asdict, dataclass, field
from typing import Literal

FieldType = Literal["number", "integer", "text", "enum"]


@dataclass(frozen=True)
class SpecField:
    key: str
    group: str
    label: str
    type: FieldType
    unit: str | None = None
    options: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        return asdict(self)


SPEC_FIELDS: list[SpecField] = [
    # Motor
    SpecField("engine.description", "Motor", "Descrição do motor", "text"),
    SpecField("engine.displacement_cc", "Motor", "Cilindrada", "integer", "cc"),
    SpecField("engine.cylinders", "Motor", "Cilindros", "integer"),
    SpecField("engine.power_hp", "Motor", "Potência", "number", "cv"),
    SpecField("engine.torque_nm", "Motor", "Torque", "number", "Nm"),
    SpecField("engine.aspiration", "Motor", "Aspiração", "enum",
              options=["aspirado", "turbo", "supercharger", "biturbo"]),
    # Combustível
    SpecField("fuel.type", "Combustível", "Combustível", "enum",
              options=["gasolina", "etanol", "flex", "diesel", "gnv", "hibrido", "eletrico"]),
    SpecField("capacity.tank_l", "Combustível", "Tanque", "number", "L"),
    # Transmissão e tração
    SpecField("transmission.type", "Transmissão", "Câmbio", "enum",
              options=["manual", "automatica", "cvt", "automatizada"]),
    SpecField("transmission.gears", "Transmissão", "Marchas", "integer"),
    SpecField("drivetrain", "Transmissão", "Tração", "enum",
              options=["4x2_dianteira", "4x2_traseira", "awd", "4x4_part_time", "4x4_full_time"]),
    SpecField("transfer_case", "Transmissão", "Caixa de transferência", "text"),
    # Pneus e rodas
    SpecField("tires.size", "Pneus", "Medida dos pneus", "text"),
    SpecField("wheels.size", "Pneus", "Rodas", "text"),
    SpecField("tires.pressure_front_kpa", "Pneus", "Pressão dianteira", "number", "kPa"),
    SpecField("tires.pressure_rear_kpa", "Pneus", "Pressão traseira", "number", "kPa"),
    # Suspensão e freios
    SpecField("suspension.front", "Suspensão", "Suspensão dianteira", "text"),
    SpecField("suspension.rear", "Suspensão", "Suspensão traseira", "text"),
    SpecField("suspension.lift_mm", "Suspensão", "Lift", "number", "mm"),
    SpecField("brakes.front", "Freios", "Freio dianteiro", "text"),
    SpecField("brakes.rear", "Freios", "Freio traseiro", "text"),
    # Capacidades
    SpecField("capacity.oil_l", "Capacidades", "Óleo do motor", "number", "L"),
    SpecField("capacity.coolant_l", "Capacidades", "Arrefecimento", "number", "L"),
    SpecField("weight.curb_kg", "Capacidades", "Peso em ordem de marcha", "number", "kg"),
    # Desempenho
    SpecField("performance.0_100_s", "Desempenho", "0–100 km/h", "number", "s"),
    SpecField("performance.top_speed_kmh", "Desempenho", "Velocidade máxima", "number", "km/h"),
    # Conectividade
    SpecField("obd.port", "Conectividade", "Porta OBD-II", "enum",
              options=["sim", "nao", "desconhecido"]),
    SpecField("obd.protocol", "Conectividade", "Protocolo OBD", "text"),
]

SPEC_FIELDS_BY_KEY: dict[str, SpecField] = {f.key: f for f in SPEC_FIELDS}


def validate_value(spec: SpecField, value: object) -> object:
    """Return the normalized value or raise ValueError with a readable message."""
    if value is None:
        return None
    if spec.type in ("number", "integer"):
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"{spec.key}: esperado número")
        if value < 0:
            raise ValueError(f"{spec.key}: não pode ser negativo")
        if spec.type == "integer":
            if float(value) != int(value):
                raise ValueError(f"{spec.key}: esperado número inteiro")
            return int(value)
        return float(value)
    if not isinstance(value, str):
        raise ValueError(f"{spec.key}: esperado texto")
    value = value.strip()
    if spec.type == "enum" and value not in spec.options:
        raise ValueError(f"{spec.key}: valor deve ser um de {spec.options}")
    if len(value) > 500:
        raise ValueError(f"{spec.key}: texto muito longo")
    return value
