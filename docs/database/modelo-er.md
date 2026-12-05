# KHAZ DRIVE — Modelo de Dados (ER)

Banco principal: **PostgreSQL 16 + PostGIS**. Telemetria: **TimescaleDB** (extensão no mesmo cluster).
Relacionados: [PRD](../requirements/PRD.md) · [API](../api/api-spec.md)

## Convenções

- Chaves primárias `id UUID` (geradas no cliente quando o registro nasce offline — RNF-002).
- Todas as tabelas de domínio têm `created_at`, `updated_at` (`timestamptz`, UTC).
- Isolamento: toda tabela ligada a veículo é acessada via `vehicles.owner_id`; tabelas de topo têm `owner_id` direto.
- Exclusão lógica com `archived_at` / `deleted_at` onde indicado.
- Valores numéricos em unidades SI/métricas no banco (km, L, °C, kPa, km/h); conversão só na interface.
- Enum de origem de dado, usado em várias tabelas:
  `data_source = fabrica | manual | medido | estimado | obd | gps | imu | tpms | sensor`

## Diagrama

```mermaid
erDiagram
    users ||--o{ vehicles : possui
    users ||--o{ workshops : cadastra
    users ||--o{ expeditions : organiza

    vehicles ||--o{ vehicle_specs : "ficha (fabrica/atual)"
    vehicles ||--o{ vehicle_modifications : recebe
    vehicles ||--o{ odometer_readings : registra
    vehicles ||--o{ attachments : anexa
    vehicles ||--o{ vehicle_connections : usa
    vehicles ||--o{ telemetry_sessions : grava
    vehicles ||--o{ diagnostic_codes : apresenta
    vehicles ||--o{ maintenance_records : recebe
    vehicles ||--o{ maintenance_plans : segue
    vehicles ||--o{ fuel_records : abastece
    vehicles ||--o{ tire_records : inspeciona
    vehicles ||--o{ performance_tests : testa
    vehicles ||--o{ trips : percorre
    vehicles ||--o{ expenses : gera
    vehicles ||--o{ reports : gera

    telemetry_sessions ||--o{ telemetry_points : contem
    vehicle_connections ||--o{ telemetry_sessions : origina
    maintenance_records ||--o{ maintenance_items : contem
    maintenance_records }o--o| workshops : "feito em"
    maintenance_records }o--o| maintenance_records : "corrige (versão)"
    maintenance_plans ||--o{ maintenance_records : "cumprido por"
    trips ||--o{ waypoints : marca
    trips }o--o| routes : "planejada por"
    trips }o--o| expeditions : "parte de"
    expeditions ||--o{ waypoints : marca
    expeditions ||--o{ expense_links : "rateia"
    expenses ||--o{ expense_links : ""

    users {
        uuid id PK
        text email UK
        text password_hash
        text name
        text locale
        jsonb unit_prefs
        timestamptz created_at
    }

    vehicles {
        uuid id PK
        uuid owner_id FK
        text nickname
        text make
        text model
        int  year
        text trim
        text vin_enc "criptografado"
        text plate_enc "criptografado"
        text connection_mode "obd | manual"
        bool is_active
        timestamptz archived_at
    }

    vehicle_specs {
        uuid id PK
        uuid vehicle_id FK
        text kind "factory | current"
        text field "ex.: engine.displacement_cc"
        jsonb value
        text unit
        data_source source
        timestamptz valid_from
    }

    vehicle_modifications {
        uuid id PK
        uuid vehicle_id FK
        text category
        text description
        text manufacturer
        date installed_on
        int  odometer_km
        numeric cost
        jsonb spec_changes "campos alterados na ficha atual"
        timestamptz removed_at
    }

    odometer_readings {
        uuid id PK
        uuid vehicle_id FK
        timestamptz read_at
        int  odometer_km
        data_source source
        text note
    }

    attachments {
        uuid id PK
        uuid vehicle_id FK
        text entity_type
        uuid entity_id
        text kind "foto | documento | nota_fiscal | manual"
        text storage_key
        text mime_type
    }

    vehicle_connections {
        uuid id PK
        uuid vehicle_id FK
        text adapter_type "elm327_ble | elm327_wifi | simulated"
        text adapter_name
        text protocol "ex.: ISO 15765-4 CAN 11/500"
        jsonb supported_pids
        timestamptz last_seen_at
    }

    telemetry_sessions {
        uuid id PK
        uuid vehicle_id FK
        uuid connection_id FK
        timestamptz started_at
        timestamptz ended_at
        numeric sample_hz
        text context "drive | performance | offroad"
    }

    telemetry_points {
        timestamptz time "hypertable"
        uuid session_id FK
        text metric "rpm | speed_kmh | coolant_c | ..."
        double value
        data_source source
    }

    diagnostic_codes {
        uuid id PK
        uuid vehicle_id FK
        text code "ex.: P0301"
        text kind "stored | pending | permanent"
        text description
        timestamptz first_seen_at
        timestamptz last_seen_at
        timestamptz cleared_at
        text status "active | cleared | resolved"
    }

    workshops {
        uuid id PK
        uuid owner_id FK
        text name
        text phone
        text address
    }

    maintenance_plans {
        uuid id PK
        uuid vehicle_id FK
        text category
        text title
        int  interval_km
        int  interval_days
        int  last_done_km
        date last_done_on
    }

    maintenance_records {
        uuid id PK
        uuid vehicle_id FK
        uuid plan_id FK
        uuid workshop_id FK
        uuid supersedes_id FK "versão anterior"
        date performed_on
        int  odometer_km
        text category
        text description
        numeric labor_cost
        numeric total_cost
    }

    maintenance_items {
        uuid id PK
        uuid record_id FK
        text name
        text brand
        text part_number
        numeric quantity
        numeric unit_price
    }

    fuel_records {
        uuid id PK
        uuid vehicle_id FK
        timestamptz filled_at
        int  odometer_km
        numeric liters
        numeric price_per_liter
        numeric total
        text fuel_type "gasolina | etanol | diesel | gnv"
        bool full_tank
        text station
        geography location
    }

    tire_records {
        uuid id PK
        uuid vehicle_id FK
        date checked_on
        int  odometer_km
        text event "inspecao | rodizio | alinhamento | balanceamento | troca"
        text position "DE | DD | TE | TD | ESTEPE | null"
        numeric pressure_kpa
        numeric tread_mm
        text terrain "asfalto | terra | areia | lama | pedra"
    }

    performance_tests {
        uuid id PK
        uuid vehicle_id FK
        uuid session_id FK
        text test_type "0-60 | 0-100 | 40-80 | 60-100"
        numeric duration_s
        numeric distance_m
        numeric max_g_long
        numeric accuracy_s "precisão estimada"
        text gps_source
        timestamptz performed_at
    }

    routes {
        uuid id PK
        uuid vehicle_id FK
        text criterion "distance | time | cost"
        geography geometry "LineString"
        numeric distance_km
        numeric est_duration_min
        numeric est_liters
        numeric est_cost
        jsonb estimate_basis
    }

    trips {
        uuid id PK
        uuid vehicle_id FK
        uuid route_id FK
        uuid expedition_id FK
        uuid session_id FK
        timestamptz started_at
        timestamptz ended_at
        geography track "LineString Z (tracklog)"
        numeric distance_km
        numeric elevation_gain_m
    }

    waypoints {
        uuid id PK
        uuid trip_id FK
        uuid expedition_id FK
        text name
        text category "acampamento | travessia | abastecimento | resgate | perigo | mirante"
        geography point "Point Z"
        text note
    }

    expeditions {
        uuid id PK
        uuid owner_id FK
        text name
        date starts_on
        date ends_on
        jsonb participants
        text notes
    }

    expenses {
        uuid id PK
        uuid vehicle_id FK
        date spent_on
        text category "combustivel | manutencao | pedagio | seguro | ipva | modificacao | outro"
        numeric amount
        text source_type "fuel_record | maintenance_record | modification | manual"
        uuid source_id
    }

    expense_links {
        uuid expense_id FK
        uuid expedition_id FK
    }

    reports {
        uuid id PK
        uuid vehicle_id FK
        text report_type
        date period_start
        date period_end
        text format "pdf | xlsx | csv"
        text storage_key
    }
```

## Notas de implementação

### Ficha técnica (`vehicle_specs`)
Modelo chave-valor tipado em vez de dezenas de colunas: permite ficha de fábrica e atual lado a lado,
com origem por campo (RF-012). Campos padronizados num catálogo no código, por exemplo:
`engine.displacement_cc`, `engine.power_hp`, `engine.torque_nm`, `transmission.type`, `drivetrain`,
`fuel.type`, `tires.size`, `tires.pressure_front_kpa`, `capacity.tank_l`, `capacity.oil_l`,
`performance.0_100_s`, `performance.top_speed_kmh`.
Uma modificação (`vehicle_modifications.spec_changes`) gera nova linha `kind=current` com `valid_from`.

### Telemetria (`telemetry_points`)
- `SELECT create_hypertable('telemetry_points', 'time');`
- Formato longo (uma linha por métrica) para suportar PIDs variáveis por veículo.
- Agregado contínuo `telemetry_1m` (min/max/avg por métrica por minuto).
- Retenção: `add_retention_policy('telemetry_points', INTERVAL '90 days')` (RF-065).
- Compressão após 7 dias.

### Manutenção imutável
Atualizar um registro = inserir novo com `supersedes_id` apontando para o anterior; consultas usam a
view `maintenance_records_current` (registros sem sucessor).

### Despesas
`expenses` é a visão financeira única: criada automaticamente a partir de abastecimentos, manutenções
e modificações (`source_type/source_id`) e também manualmente (pedágio, IPVA, seguro).

### Índices principais
- `vehicles (owner_id)`
- `fuel_records (vehicle_id, odometer_km)`
- `maintenance_records (vehicle_id, performed_on DESC)`
- `diagnostic_codes (vehicle_id, code)`
- `telemetry_points (session_id, metric, time DESC)`
- GiST em `trips.track`, `waypoints.point`, `routes.geometry`
