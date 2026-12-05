# KHAZ DRIVE

**Plataforma inteligente de gestão automotiva** — diagnóstico, telemetria, desempenho, manutenção, combustível, navegação e expedições off-road em um único sistema.

Conecte-se à central eletrônica do veículo via **OBD-II** (Bluetooth/Wi-Fi) ou, se o carro for antigo e não tiver nenhuma conexão, **selecione/cadastre o modelo** e alimente as informações manualmente ou por sensores externos.

> **Status:** 🚧 Etapa 01 — Fundação (Sprint 01) · Uso próprio · Repositório privado

---

## Como rodar

### Com Docker (recomendado)

```bash
cp .env.example .env
# preencha JWT_SECRET no .env:
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
docker compose up --build
```

| Serviço  | Endereço                               |
| -------- | -------------------------------------- |
| Web      | http://localhost:3000                  |
| API      | http://localhost:8000/api/v1           |
| API docs | http://localhost:8000/api/docs         |
| Banco    | `localhost:5432` (PostgreSQL + PostGIS) |

As migrations rodam automaticamente quando a API sobe.

Testes do backend contra o PostgreSQL do Docker (use um banco descartável — as tabelas são recriadas):

```bash
docker compose exec db psql -U khaz -d khaz_drive -c "CREATE DATABASE khaz_test"   # só na primeira vez
docker compose exec -e TEST_DATABASE_URL=postgresql+psycopg://khaz:khaz@db:5432/khaz_test api python -m pytest -q
```

> **WSL:** ative a integração em *Docker Desktop → Settings → Resources → WSL Integration* para usar `docker` dentro da distro.

### Sem Docker (desenvolvimento)

```bash
# Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest              # testes (SQLite em memória)
DATABASE_URL=postgresql+psycopg://khaz:khaz@localhost:5432/khaz_drive \
JWT_SECRET=troque-isto .venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload

# Web
cd apps/web
npm install
npm run dev                             # NEXT_PUBLIC_API_URL padrão: http://localhost:8000/api/v1
```

---

## Sumário

- [Como rodar](#como-rodar)
- [Visão geral](#visão-geral)
- [Módulos](#módulos)
- [Arquitetura e stack](#arquitetura-e-stack)
- [Conectividade e compatibilidade](#conectividade-e-compatibilidade)
- [Segurança e confiabilidade](#segurança-e-confiabilidade)
- [Estrutura do repositório](#estrutura-do-repositório)
- [🚀 Evolução do projeto](#-evolução-do-projeto)
- [Modelo comercial futuro](#modelo-comercial-futuro)
- [Padrões de desenvolvimento](#padrões-de-desenvolvimento)
- [Identidade visual](#identidade-visual)

---

## Visão geral

| Definição       | Decisão                                                      |
| --------------- | ------------------------------------------------------------ |
| Nome            | KHAZ DRIVE                                                   |
| Categoria       | Automotive Management Platform                               |
| Plataformas     | Web, Android, iOS, Desktop e centrais multimídia compatíveis |
| Foco            | Automotivo completo + Off-road                               |
| Conectividade   | Ambos: conectado (OBD-II, sensores) e manual                 |
| Público inicial | Proprietários de veículos                                    |
| Público futuro  | Entusiastas, off-roaders, oficinas e frotas                  |
| Modelo inicial  | Uso próprio                                                  |
| Modelo futuro   | SaaS comercial                                               |

### Objetivos

- Centralizar todas as informações do veículo e criar um histórico permanente.
- Conectar-se aos módulos eletrônicos compatíveis (somente leitura).
- Monitorar desempenho, aceleração e consumo.
- Gerenciar manutenção preventiva e corretiva (inclusive pneus, alinhamento e balanceamento).
- Calcular custos reais de utilização.
- Planejar viagens e rotas considerando o consumo do veículo cadastrado.
- Oferecer navegação e gerenciamento de trilhas 4x4.
- Gerar relatórios técnicos e financeiros (PDF, Excel, CSV).

---

## Módulos

| #  | Módulo                   | Responsabilidade                                                                   |
| -- | ------------------------ | ---------------------------------------------------------------------------------- |
| 01 | **Garage**               | Cadastro de veículos (manual, por marca/modelo/ano ou VIN), fotos, documentos      |
| 02 | **Vehicle Intelligence** | Ficha técnica: original de fábrica × configuração atual × dados medidos/estimados  |
| 03 | **OBD-II / Diagnóstico** | Adaptadores, protocolos, PIDs, leitura e histórico de DTCs                         |
| 04 | **Live Dashboard**       | Painel em tempo real: velocidade, RPM, temperaturas, consumo, tensão, inclinação   |
| 05 | **Performance Lab**      | 0–60, 0–100, retomadas, força G, comparativos (GPS + IMU)                          |
| 06 | **Fuel Manager**         | Abastecimentos, km/l, custo por km, gasolina × etanol, autonomia                   |
| 07 | **Mechanical Care**      | Prontuário mecânico: óleo, freios, suspensão, pneus, alinhamento, balanceamento    |
| 08 | **Route Planner**        | Rotas por menor distância, tempo, custo ou consumo estimado                        |
| 09 | **Off-road Explorer**    | Mapas topográficos, offline, GPX, tracklog, waypoints, expedições                  |
| 10 | **Vehicle Modifications**| Lift, pneus, guincho, snorkel, proteções, preparação de motor                      |
| 11 | **Reports Center**       | Relatórios gerais, consumo, mecânica, diagnóstico, viagens, financeiro             |
| 12 | **Settings & Admin**     | Usuários, permissões, unidades, idiomas, adaptadores, backup, exportação           |

> Balanceamento, alinhamento e desgaste de pneus **não** são diagnosticados pelo OBD-II — dependem de inspeções, TPMS, equipamentos externos ou dados informados pelo usuário.

---

## Arquitetura e stack

Começamos com um **monólito modular** em FastAPI, com fronteiras bem definidas entre módulos para permitir separação futura em serviços.

```
 Web (Next.js)   Mobile (Flutter)   Desktop (Flutter)   Multimídia (Android Automotive / Auto / CarPlay)
        └──────────────────┬───────────────────┬───────────────────┘
                 API Gateway + Autenticação
             FastAPI • OAuth2 • JWT • REST • WebSocket
                           │
  Vehicle │ Telemetry │ Maintenance │ Fuel │ Navigation │ Off-road │ Reports │ Notification
                           │
          PostgreSQL + PostGIS • TimescaleDB • Redis • Object Storage
```

| Componente     | Tecnologia                 | Responsabilidade             |
| -------------- | -------------------------- | ---------------------------- |
| Backend        | Python + FastAPI           | Regras de negócio e APIs     |
| Web            | React + Next.js            | Painel e administração       |
| Mobile         | Flutter                    | Android e iOS                |
| Desktop        | Flutter Desktop            | Windows, Linux e macOS       |
| Banco          | PostgreSQL + PostGIS       | Cadastros, histórico, geodados |
| Telemetria     | TimescaleDB                | Séries temporais             |
| Cache / filas  | Redis                      | Cache e processamento        |
| Mapas          | OpenStreetMap + MapLibre   | Visualização e mapas offline |
| Rotas          | GraphHopper / OSRM         | Cálculo de rotas             |
| Relatórios     | Python + Pandas            | Análises e exportação        |
| Infraestrutura | Docker + Linux             | Ambientes e implantação      |
| Testes         | Pytest                     | Testes do backend            |

Camada de conexão com o veículo:

```
VehicleConnection → Adapter → Protocol → PID Decoder → Telemetry
```

---

## Conectividade e compatibilidade

| Cenário                          | Estratégia                                          |
| -------------------------------- | --------------------------------------------------- |
| Veículo antigo sem OBD-II        | Cadastro manual + GPS + sensores externos           |
| Veículo com OBD-II               | Telemetria genérica via adaptador Bluetooth/Wi-Fi   |
| Veículo com módulos proprietários| Integração específica quando tecnicamente possível  |
| Veículo modificado               | Perfil original + configuração atual                |

Fontes de dados: OBD-II, GPS, IMU (inclinação/aceleração), TPMS, sensores externos, cadastro manual e APIs de fabricantes.

**Centrais multimídia:** telemetria completa no app mobile/Android; Android Auto e Apple CarPlay recebem uma interface simplificada (navegação, informações essenciais e alertas), respeitando as categorias e aprovações de cada plataforma.

---

## Segurança e confiabilidade

- **Somente leitura da ECU** no MVP — nenhum comando de alteração de motor ou transmissão.
- Nenhuma intervenção em freios ou direção; alertas não substituem os instrumentos originais.
- Detecção de leituras inválidas e monitoramento de perda de conexão.
- Toda leitura com timestamp e origem (medido, estimado ou manual).
- Histórico de manutenção nunca sobrescrito.
- **Offline-first:** dados armazenados localmente e sincronizados depois.
- Criptografia de dados sensíveis, autenticação, controle de acesso e backups.
- Isolamento de dados por usuário desde a primeira versão.
- Testes de desempenho apenas em ambiente fechado e seguro, nunca em vias públicas.

---

## Estrutura do repositório

```
khaz-drive/
├── apps/
│   ├── web/            # React / Next.js
│   ├── mobile/         # Flutter Android / iOS
│   ├── desktop/        # Flutter Desktop
│   └── automotive/     # Interfaces automotivas
├── backend/
│   ├── app/
│   │   ├── core/ api/ models/ schemas/ services/ repositories/
│   │   └── modules/    # garage, vehicles, diagnostics, telemetry, performance,
│   │                   # fuel, maintenance, navigation, offroad, reports, users
│   ├── migrations/
│   └── tests/
├── integrations/       # obd, gps, sensors, maps, manufacturers
├── infrastructure/     # docker, database, monitoring, deployment
├── docs/               # architecture, requirements, api, database, user-guides
├── scripts/
├── .github/workflows/
├── docker-compose.yml
└── README.md
```

---

## 🚀 Evolução do projeto

### Roadmap de desenvolvimento

Estimativa para um desenvolvedor principal: **~24 semanas (≈ 6 meses)** até a versão 1.0.

| Etapa | Semanas | Escopo                                                                   | Entrega                                | Status          |
| ----- | ------- | ------------------------------------------------------------------------ | -------------------------------------- | --------------- |
| 01 — Fundação            | 1–2   | Repositório, Docker, FastAPI, banco, autenticação, frontend, design system | Aplicação executável e autenticada    | ⏳ Em andamento |
| 02 — Garagem e cadastro  | 3–4   | Veículos, ficha técnica, fotos, documentos, modificações, histórico       | Garagem digital funcional             | ⬜ Pendente     |
| 03 — Mecânica e combustível | 5–7 | Manutenção, abastecimento, custos, pneus, alertas, relatórios básicos     | Gestão completa sem OBD               | ⬜ Pendente     |
| 04 — OBD-II e telemetria | 8–11  | Adaptadores, comunicação, decodificação, dashboard, diagnósticos          | Primeiro veículo conectado            | ⬜ Pendente     |
| 05 — Performance Lab     | 12–13 | Testes de aceleração, dados GPS, comparativos, gráficos                   | Laboratório de desempenho             | ⬜ Pendente     |
| 06 — Navegação           | 14–16 | Mapas, rotas, consumo por rota, postos, POIs, offline                     | Planejador de viagens                 | ⬜ Pendente     |
| 07 — Off-road            | 17–20 | Mapas topográficos, trilhas, GPX, waypoints, inclinação, expedições       | Módulo off-road funcional             | ⬜ Pendente     |
| 08 — Consolidação        | 21–24 | Multiplataforma, testes em veículos, segurança, relatórios, documentação  | **Versão 1.0 para uso próprio**       | ⬜ Pendente     |

Legenda: ✅ Concluído · ⏳ Em andamento · ⬜ Pendente

### Versões do produto

| Versão | Fase      | Escopo                                                                                   |
| ------ | --------- | ---------------------------------------------------------------------------------------- |
| **1.0** | Uso próprio | Garagem, manutenção, combustível, OBD-II, telemetria, relatórios e navegação inicial   |
| **2.0** | Expansão    | Off-road avançado, mapas offline, expedições, sensores externos, compatibilidade ampliada |
| **3.0** | Comercial   | SaaS, múltiplos usuários, oficinas, frotas, assinaturas, integrações e marketplace de trilhas |

### Sprint 01 — Fundação

- [x] Criar repositório privado `khaz-drive`
- [x] Configurar estrutura de diretórios (`backend/`, `apps/web/`, `docs/`)
- [x] Criar ambiente Docker (`docker-compose.yml`: PostGIS + API + Web) — validado no WSL
- [x] Configurar FastAPI (erros padronizados, CORS, `/health`, `/version`)
- [x] Configurar PostgreSQL e PostGIS
- [x] Criar migrations (Alembic `0001_initial`)
- [x] Implementar autenticação (cadastro, login, refresh JWT, Argon2, `/me` com preferências de unidades)
- [x] Criar frontend React/Next.js (Next.js 16, App Router, TypeScript)
- [x] Definir identidade visual (tema *Dark Cockpit* com a paleta do projeto)
- [x] Criar tela principal Dashboard
- [x] Implementar cadastro de veículos (garagem, ficha fábrica × atual, hodômetro, arquivamento)
- [x] Criar documentação inicial

**Pendências da Sprint 01:** revisão visual das telas; CI (GitHub Actions); criptografia de VIN/placa (RNF-004); tokens em cookie httpOnly; revogação de refresh token (logout).

### Critérios de conclusão da v1.0

| Teste             | Resultado esperado                         |
| ----------------- | ------------------------------------------ |
| Cadastro manual   | Cadastrar veículo sem OBD                  |
| Múltiplos veículos| Gerenciar veículos independentes           |
| Manutenção        | Registrar serviços e custos                |
| Abastecimento     | Calcular consumo corretamente              |
| OBD-II            | Ler dados de veículo compatível            |
| Falhas            | Registrar códigos e histórico              |
| Telemetria        | Exibir dados com timestamp                 |
| Performance       | Registrar testes com precisão documentada  |
| Navegação         | Planejar e registrar trajetos              |
| Offline           | Continuar operando sem internet            |
| Sincronização     | Recuperar dados após reconexão             |
| Relatórios        | Exportar PDF e planilhas                   |

### Histórico de evolução

| Data       | Marco                                                        |
| ---------- | ------------------------------------------------------------ |
| 2026-12-05 | Repositório criado e especificação inicial documentada no README |
| 2026-12-05 | PRD, modelo ER, especificação da API e matriz de compatibilidade (rascunho v0.1) |
| 2026-12-05 | Sprint 01: backend FastAPI (auth + garagem + ficha técnica + hodômetro, 17 testes), web Next.js e Docker Compose |
| 2026-12-05 | Stack validado no Docker com PostgreSQL + PostGIS real; testes passam em SQLite e PostgreSQL |

### Documentação técnica

| Documento                                                        | Status        |
| ---------------------------------------------------------------- | ------------- |
| [PRD — requisitos do produto](docs/requirements/PRD.md)          | ✅ v0.1       |
| [Modelo de dados (ER)](docs/database/modelo-er.md)               | ✅ v0.1       |
| [Especificação da API](docs/api/api-spec.md)                     | ✅ v0.1       |
| [Matriz de compatibilidade](docs/architecture/compatibilidade.md)| ✅ v0.1       |

### Próximos passos

1. Responder as questões em aberto do PRD (motor/mercado da Cherokee 98, carro moderno de teste, adaptador, hospedagem).
2. Fechar pendências da Sprint 01 (revisão visual, CI).
3. Etapa 02/03: modificações, fotos e documentos; depois manutenção, abastecimento e alertas.
4. Testes de campo: **Jeep Cherokee 1998** (4x4 antigo) + um carro moderno com OBD-II.

---

## Modelo comercial futuro

- **Basic** (gratuito) — cadastro de veículos, ficha técnica, manutenção e abastecimentos.
- **Pro** (assinatura) — OBD-II, telemetria, diagnósticos, relatórios completos, múltiplos veículos.
- **Off-road** (especializado) — navegação 4x4, mapas offline, tracklog, altimetria, expedições.
- **Fleet** (empresarial) — gestão de frotas, custos operacionais, manutenção preventiva, motoristas.

---

## Padrões de desenvolvimento

- Git Flow simplificado e Pull Requests
- [Conventional Commits](https://www.conventionalcommits.org/)
- Versionamento semântico (SemVer)
- Testes automatizados (Pytest) e CI/CD (GitHub Actions)
- Documentação de APIs (OpenAPI)
- Ambientes separados: desenvolvimento, homologação e produção

---

## Identidade visual

Interface premium inspirada em painéis automotivos, telemetria e equipamentos de expedição — indicadores grandes e navegação simplificada durante a condução.

| Elemento          | Cor       |
| ----------------- | --------- |
| Fundo principal   | `#101216` |
| Superfícies       | `#191D23` |
| Destaque          | `#E58A32` |
| Texto principal   | `#F2F3F5` |
| Texto secundário  | `#9299A4` |
| Status positivo   | `#39B980` |
| Alertas           | `#E9B44C` |
| Falhas            | `#DF5555` |
