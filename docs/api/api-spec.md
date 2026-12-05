# KHAZ DRIVE — Especificação da API

Backend **FastAPI**; o contrato OpenAPI gerado automaticamente (`/docs`, `/openapi.json`) é a fonte
da verdade depois de implementado. Este documento define o desenho inicial.
Relacionados: [PRD](../requirements/PRD.md) · [Modelo ER](../database/modelo-er.md)

## Convenções

| Item            | Regra                                                                       |
| --------------- | --------------------------------------------------------------------------- |
| Base URL        | `/api/v1`                                                                   |
| Formato         | JSON, `snake_case`, datas ISO-8601 UTC                                      |
| Autenticação    | `Authorization: Bearer <access_token>` (JWT, 15 min) + refresh token (30 dias) |
| IDs             | UUID; o cliente pode enviar o `id` no `POST` (offline-first, idempotente)   |
| Paginação       | `?limit=50&cursor=<opaque>` → `{ "items": [...], "next_cursor": "..." }`     |
| Filtros         | `?from=2026-01-01&to=2026-12-31`, `?category=...`                           |
| Unidades        | Sempre métricas na API; conversão no cliente                                |
| Erros           | `{ "error": { "code": "vehicle_not_found", "message": "...", "details": {} } }` |
| Versionamento   | Mudanças incompatíveis → `/api/v2`                                          |

Status: `200` ok · `201` criado · `204` sem corpo · `400` inválido · `401` não autenticado ·
`403` sem permissão · `404` não encontrado (também para recurso de outro usuário) · `409` conflito ·
`422` validação · `429` limite.

Todas as rotas `/vehicles/{vehicle_id}/...` verificam que o veículo pertence ao usuário autenticado.

## Auth e usuário

| Método | Rota                    | Descrição                          |
| ------ | ----------------------- | ---------------------------------- |
| POST   | `/auth/register`        | Criar conta                        |
| POST   | `/auth/login`           | Login → access + refresh token     |
| POST   | `/auth/refresh`         | Renovar access token               |
| POST   | `/auth/logout`          | Revogar refresh token              |
| GET    | `/me`                   | Perfil e preferências              |
| PATCH  | `/me`                   | Atualizar nome, idioma, unidades   |
| POST   | `/me/export`            | Gerar exportação completa (async)  |

## Garage e ficha técnica

| Método | Rota                                         | Descrição                                  |
| ------ | -------------------------------------------- | ------------------------------------------ |
| GET    | `/vehicles`                                  | Listar veículos (`?archived=false`)         |
| POST   | `/vehicles`                                  | Cadastrar veículo                          |
| GET    | `/vehicles/{id}`                             | Detalhe + resumo (km atual, alertas)       |
| PATCH  | `/vehicles/{id}`                             | Editar                                     |
| POST   | `/vehicles/{id}/archive`                     | Arquivar                                   |
| GET    | `/vehicles/{id}/specs?kind=factory\|current` | Ficha técnica                              |
| PUT    | `/vehicles/{id}/specs`                       | Gravar campos da ficha (lote)              |
| GET    | `/vehicles/{id}/specs/compare`               | Fábrica × atual, campo a campo             |
| GET    | `/vehicles/{id}/odometer`                    | Leituras de hodômetro                      |
| POST   | `/vehicles/{id}/odometer`                    | Nova leitura                               |
| GET    | `/vehicles/{id}/modifications`               | Modificações                               |
| POST   | `/vehicles/{id}/modifications`               | Registrar modificação                      |
| PATCH  | `/vehicles/{id}/modifications/{mod_id}`      | Editar / marcar remoção                    |
| POST   | `/vehicles/{id}/attachments`                 | Upload (multipart) de foto/documento       |
| GET    | `/vehicles/{id}/attachments`                 | Listar anexos                              |
| DELETE | `/vehicles/{id}/attachments/{att_id}`        | Remover anexo                              |
| GET    | `/catalog/spec-fields`                       | Catálogo de campos de ficha e unidades     |

Exemplo `POST /vehicles`:

```json
{
  "id": "7f1c1e0a-3b7e-4d0c-9a51-2b0f6c9d1a10",
  "nickname": "Cherokee",
  "make": "Jeep",
  "model": "Cherokee",
  "year": 1998,
  "trim": "Sport",
  "connection_mode": "manual"
}
```

## Mechanical Care

| Método | Rota                                              | Descrição                                       |
| ------ | ------------------------------------------------- | ----------------------------------------------- |
| GET    | `/vehicles/{id}/maintenance`                      | Histórico (versão atual de cada registro)       |
| POST   | `/vehicles/{id}/maintenance`                      | Registrar manutenção com itens                  |
| GET    | `/vehicles/{id}/maintenance/{rec_id}`             | Detalhe + versões anteriores                    |
| POST   | `/vehicles/{id}/maintenance/{rec_id}/revisions`   | Corrigir (cria nova versão, não sobrescreve)    |
| GET    | `/vehicles/{id}/maintenance-plans`                | Planos e situação (em dia / vence / vencido)     |
| POST   | `/vehicles/{id}/maintenance-plans`                | Criar plano (km e/ou dias)                       |
| PATCH  | `/vehicles/{id}/maintenance-plans/{plan_id}`      | Editar plano                                    |
| GET    | `/vehicles/{id}/tires`                            | Registros de pneus                              |
| POST   | `/vehicles/{id}/tires`                            | Inspeção, rodízio, alinhamento, balanceamento   |
| GET    | `/vehicles/{id}/alerts`                           | Alertas ativos (manutenção, DTC, pneus)         |
| GET    | `/workshops` · POST `/workshops`                  | Oficinas                                        |

## Fuel Manager

| Método | Rota                                    | Descrição                                           |
| ------ | --------------------------------------- | --------------------------------------------------- |
| GET    | `/vehicles/{id}/fuel`                   | Abastecimentos                                      |
| POST   | `/vehicles/{id}/fuel`                   | Registrar abastecimento                             |
| PATCH  | `/vehicles/{id}/fuel/{fuel_id}`         | Editar                                              |
| DELETE | `/vehicles/{id}/fuel/{fuel_id}`         | Excluir                                             |
| GET    | `/vehicles/{id}/fuel/stats`             | Consumo médio, custo/km, gasto mensal, autonomia    |
| GET    | `/vehicles/{id}/fuel/compare?price_gasolina=&price_etanol=` | Gasolina × etanol             |

Resposta `GET /fuel/stats`:

```json
{
  "period": { "from": "2026-09-01", "to": "2026-12-05" },
  "avg_km_per_l": 7.8,
  "by_fuel": { "gasolina": 7.8 },
  "cost_per_km": 0.79,
  "total_spent": 1840.50,
  "est_range_km": 460,
  "basis": "3 intervalos entre tanques cheios"
}
```

## Expenses

| Método | Rota                                | Descrição                                 |
| ------ | ----------------------------------- | ----------------------------------------- |
| GET    | `/vehicles/{id}/expenses`           | Despesas (inclui automáticas)             |
| POST   | `/vehicles/{id}/expenses`           | Despesa manual (pedágio, IPVA, seguro…)   |
| GET    | `/vehicles/{id}/expenses/summary`   | Totais por categoria e mês                |

## OBD-II, diagnóstico e telemetria

A leitura OBD acontece **no dispositivo** (celular/central) conectado ao adaptador. O backend recebe
sessões, pontos e falhas já decodificados.

| Método | Rota                                              | Descrição                                     |
| ------ | ------------------------------------------------- | --------------------------------------------- |
| GET    | `/vehicles/{id}/connections`                      | Adaptadores vinculados                        |
| POST   | `/vehicles/{id}/connections`                      | Registrar adaptador, protocolo e PIDs suportados |
| POST   | `/vehicles/{id}/telemetry/sessions`               | Abrir sessão                                  |
| PATCH  | `/vehicles/{id}/telemetry/sessions/{sid}`         | Encerrar sessão                               |
| POST   | `/vehicles/{id}/telemetry/sessions/{sid}/points`  | Envio em lote (até 5.000 pontos)              |
| GET    | `/vehicles/{id}/telemetry/sessions`               | Listar sessões                                |
| GET    | `/vehicles/{id}/telemetry/sessions/{sid}/series?metrics=rpm,speed_kmh&bucket=1s` | Séries para gráfico |
| GET    | `/vehicles/{id}/dtcs`                             | Falhas (`?status=active`)                     |
| POST   | `/vehicles/{id}/dtcs/sync`                        | Enviar leitura de DTCs (modo 03/07)           |
| POST   | `/vehicles/{id}/dtcs/clear-log`                   | Registrar limpeza feita no dispositivo (auditoria) |
| GET    | `/catalog/dtc/{code}`                             | Descrição genérica SAE                        |
| GET    | `/catalog/pids`                                   | PIDs suportados pelo sistema e fórmulas       |

Lote de pontos:

```json
{
  "points": [
    { "time": "2026-12-05T18:02:11.200Z", "metric": "rpm", "value": 2150, "source": "obd" },
    { "time": "2026-12-05T18:02:11.200Z", "metric": "speed_kmh", "value": 62, "source": "obd" },
    { "time": "2026-12-05T18:02:11.400Z", "metric": "roll_deg", "value": 4.1, "source": "imu" }
  ]
}
```

### WebSocket — painel remoto (opcional)

`WS /api/v1/ws/vehicles/{id}/live?token=<access_token>`
Usado quando o painel é exibido em outro dispositivo (ex.: web acompanhando o celular no carro).
Mensagem: `{ "time": "...", "metrics": { "rpm": 2150, "speed_kmh": 62 }, "availability": { "fuel_level": "nao_suportado" } }`

## Performance Lab

| Método | Rota                                     | Descrição                     |
| ------ | ---------------------------------------- | ----------------------------- |
| GET    | `/vehicles/{id}/performance`             | Testes (`?test_type=0-100`)   |
| POST   | `/vehicles/{id}/performance`             | Registrar resultado           |
| GET    | `/vehicles/{id}/performance/compare?ids=a,b` | Comparar testes           |

## Navegação e off-road

| Método | Rota                                       | Descrição                                       |
| ------ | ------------------------------------------ | ----------------------------------------------- |
| POST   | `/vehicles/{id}/routes/plan`               | Planejar rota (origem, destino, paradas, critério) |
| GET    | `/vehicles/{id}/routes`                    | Rotas salvas                                    |
| GET    | `/vehicles/{id}/trips`                     | Viagens / trilhas                               |
| POST   | `/vehicles/{id}/trips`                     | Criar viagem (tracklog GeoJSON)                 |
| GET    | `/vehicles/{id}/trips/{trip_id}`           | Detalhe + perfil altimétrico                    |
| POST   | `/vehicles/{id}/trips/import-gpx`          | Importar GPX (multipart)                        |
| GET    | `/vehicles/{id}/trips/{trip_id}/gpx`       | Exportar GPX                                    |
| GET/POST | `/trips/{trip_id}/waypoints`             | Waypoints da viagem                             |
| GET/POST | `/expeditions`                           | Expedições                                      |
| GET    | `/expeditions/{exp_id}`                    | Detalhe: veículos, trilhas, despesas            |

Exemplo `POST /routes/plan`:

```json
{
  "origin": [-46.6333, -23.5505],
  "destination": [-45.4231, -23.8136],
  "stops": [],
  "criterion": "cost",
  "fuel_price_per_liter": 6.29
}
```

Resposta inclui `distance_km`, `est_duration_min`, `est_liters`, `est_cost`, `refuel_suggestions`,
`geometry` (GeoJSON) e `estimate_basis` (de onde veio o consumo usado — RF-083).

## Relatórios

| Método | Rota                                    | Descrição                                           |
| ------ | --------------------------------------- | --------------------------------------------------- |
| POST   | `/vehicles/{id}/reports`                | Gerar (`report_type`, período, `format`) — async    |
| GET    | `/vehicles/{id}/reports`                | Listar                                              |
| GET    | `/vehicles/{id}/reports/{rep_id}`       | Status + URL de download                            |

## Sincronização offline

| Método | Rota             | Descrição                                                         |
| ------ | ---------------- | ----------------------------------------------------------------- |
| POST   | `/sync/push`     | Lote de operações do cliente `{entity, op, id, data, client_ts}`   |
| GET    | `/sync/pull?since=<cursor>` | Alterações do servidor desde o cursor                  |

Regras: `id` gerado no cliente; operações repetidas são ignoradas (idempotência); conflito de edição
→ última escrita vence, exceto manutenção (sempre cria nova versão).

## Sistema

| Método | Rota       | Descrição                  |
| ------ | ---------- | -------------------------- |
| GET    | `/health`  | Status da API e do banco   |
| GET    | `/version` | Versão da aplicação        |
