# KHAZ DRIVE — Documento de Requisitos do Produto (PRD)

| Campo          | Valor                                  |
| -------------- | -------------------------------------- |
| Versão do doc  | 0.1 (rascunho)                         |
| Data           | 2026-12-05                             |
| Escopo         | KHAZ DRIVE 1.0 — uso próprio           |
| Relacionados   | [Modelo ER](../database/modelo-er.md) · [API](../api/api-spec.md) · [Compatibilidade](../architecture/compatibilidade.md) |

---

## 1. Problema

As informações de um veículo ficam espalhadas: notas de oficina, planilhas de abastecimento, apps de GPS, scanners OBD genéricos e a memória do dono. Ninguém junta **ficha técnica, mecânica, consumo, telemetria e trilhas** num lugar só — e quase nada atende bem um 4x4 antigo e modificado ao mesmo tempo que um carro moderno.

## 2. Objetivo da versão 1.0

Um sistema funcional, para uso próprio, que:

1. Funcione **com ou sem conexão** com a central eletrônica do carro.
2. Guarde o **histórico completo** de cada veículo (mecânica, combustível, modificações, viagens).
3. Leia **telemetria e falhas via OBD-II** em veículos compatíveis.
4. Meça **desempenho** (aceleração, retomadas) com GPS/IMU.
5. Planeje **rotas** com estimativa de consumo baseada no histórico do próprio veículo.
6. Gere **relatórios** em PDF/Excel/CSV.
7. Seja construído pronto para virar **multiusuário/SaaS** depois (isolamento de dados desde o início).

## 3. Personas

| Persona                    | Veículo de referência             | Necessidade principal                                     |
| -------------------------- | --------------------------------- | --------------------------------------------------------- |
| **Dono de 4x4 antigo**     | Jeep Cherokee 1998, modificada    | Ficha original × atual, manutenção, consumo, trilhas      |
| **Dono de carro moderno**  | Carro com OBD-II                  | Painel ao vivo, falhas, consumo real, custos              |
| *(futuro)* Oficina         | Vários clientes                   | Histórico e laudos por veículo                            |
| *(futuro)* Gestor de frota | Vários veículos                   | Custos, manutenção preventiva, motoristas                 |

## 4. Escopo

### 4.1 Dentro da v1.0

| Módulo                | Prioridade | Etapa |
| --------------------- | ---------- | ----- |
| Garage                | P0         | 02    |
| Vehicle Intelligence  | P0         | 02    |
| Mechanical Care       | P0         | 03    |
| Fuel Manager          | P0         | 03    |
| Reports Center (básico)| P0        | 03    |
| OBD-II / Diagnóstico  | P0         | 04    |
| Live Dashboard        | P0         | 04    |
| Performance Lab       | P1         | 05    |
| Route Planner         | P1         | 06    |
| Vehicle Modifications | P1         | 02    |
| Off-road Explorer (básico: GPX, tracklog, waypoints) | P2 | 07 |
| Settings & Admin      | P0         | 01    |

### 4.2 Fora da v1.0 (não-objetivos)

- Escrita na ECU, reprogramação, "remap" ou limpeza automática de falhas sem confirmação.
- Qualquer comando a freios, direção, motor ou transmissão.
- Integrações proprietárias de fabricantes.
- Assinaturas, cobrança, multi-empresa, gestão de frotas.
- Publicação em lojas (Play Store / App Store / Android Automotive / CarPlay).
- Marketplace ou compartilhamento público de trilhas.

## 5. Requisitos funcionais

Formato: **ID — requisito** · critério de aceite.

### 5.1 Contas e configurações (Settings)

- **RF-001** — Cadastro e login com e-mail e senha. · Token JWT emitido; senha com hash (Argon2/bcrypt).
- **RF-002** — Todo dado pertence a um usuário. · Um usuário nunca acessa dados de outro (teste automatizado).
- **RF-003** — Preferências de unidades (km/mi, L/gal, km/l ou L/100 km, °C/°F, bar/psi) e idioma (pt-BR padrão).
- **RF-004** — Exportação de todos os dados do usuário em JSON/CSV.

### 5.2 Garage e Vehicle Intelligence

- **RF-010** — Cadastrar veículo manualmente: marca, modelo, ano, versão, apelido, placa (opcional), VIN (opcional).
- **RF-011** — Ficha técnica com motor, transmissão, tração, combustível, pneus, suspensão, freios, capacidades e desempenho declarado.
- **RF-012** — A ficha separa **especificação de fábrica** e **configuração atual**; cada valor guarda sua **origem**: `fabrica`, `manual`, `medido`, `estimado`.
- **RF-013** — Várias fotos e documentos por veículo (CRLV, notas, manuais).
- **RF-014** — Um usuário pode ter vários veículos; um veículo é marcado como "ativo" na interface.
- **RF-015** — Hodômetro: registros de quilometragem com data; nunca pode diminuir sem justificativa (troca de painel, etc.).

### 5.3 Vehicle Modifications

- **RF-020** — Registrar modificação: categoria (suspensão, pneus/rodas, motor, transmissão, proteção, recuperação, iluminação, carga, outro), descrição, fabricante, data, km, custo, anexos.
- **RF-021** — Uma modificação pode atualizar a configuração atual (ex.: pneu 31" altera a medida atual de pneu e o fator de correção do velocímetro).

### 5.4 Mechanical Care

- **RF-030** — Registrar manutenção: data, km, categoria, oficina, itens/peças (nome, marca, quantidade, valor), mão de obra, anexos.
- **RF-031** — Registros de manutenção são **imutáveis**; correções geram nova versão vinculada à original.
- **RF-032** — Planos de manutenção por intervalo de **km e/ou tempo** (ex.: óleo a cada 5.000 km ou 6 meses).
- **RF-033** — Alertas: "vence em X km/dias", "vencido".
- **RF-034** — Pneus: posição (DE, DD, TE, TD, estepe), pressão, profundidade do sulco, rodízio, alinhamento e balanceamento com data e km.

### 5.5 Fuel Manager

- **RF-040** — Registrar abastecimento: data, km, litros, preço/L, total, combustível, posto (opcional), tanque cheio (sim/não).
- **RF-041** — Consumo médio calculado **entre dois abastecimentos de tanque cheio**, somando os parciais do intervalo.
  `consumo (km/l) = distância entre tanques cheios ÷ litros abastecidos no intervalo`
- **RF-042** — Custo por km, gasto mensal, autonomia estimada.
- **RF-043** — Comparação gasolina × etanol (regra dos 70% + consumo real medido por combustível quando houver dados).

### 5.6 OBD-II / Diagnóstico

- **RF-050** — Descobrir e parear adaptador ELM327-compatível via Bluetooth LE ou Wi-Fi.
- **RF-051** — Detectar protocolo automaticamente e listar PIDs suportados (modo 01, PIDs 00/20/40…).
- **RF-052** — Ler PIDs: velocidade, RPM, temperatura do motor, IAT, MAP, MAF, carga, posição do acelerador, tensão do módulo, nível de combustível (se suportado).
- **RF-053** — Ler DTCs armazenados (modo 03) e pendentes (modo 07), com descrição genérica SAE.
- **RF-054** — Limpar DTCs (modo 04) **somente** após confirmação explícita, com o motor desligado e registro no histórico.
- **RF-055** — Histórico de falhas por veículo (primeira e última ocorrência, status).
- **RF-056** — Abstração `VehicleConnection → Adapter → Protocol → PID Decoder → Telemetry`; adaptador simulado para testes.

### 5.7 Live Dashboard e telemetria

- **RF-060** — Painel configurável (widgets) com atualização em tempo real.
- **RF-061** — Cada indicador mostra disponibilidade: `tempo_real`, `atrasado`, `estimado`, `nao_suportado`.
- **RF-062** — Sessão de telemetria gravada com timestamp por ponto e origem (OBD, GPS, IMU).
- **RF-063** — Frequência de amostragem configurável (padrão 1 Hz gravação; até 5 Hz exibição).
- **RF-064** — Consumo instantâneo estimado via MAF quando não houver PID de consumo.
- **RF-065** — Retenção: pontos brutos por 90 dias; agregados por minuto mantidos indefinidamente.

### 5.8 Performance Lab

- **RF-070** — Testes 0–60, 0–100, 40–80, 60–100 km/h com início automático ao sair da imobilidade.
- **RF-071** — Usa GPS ≥ 5 Hz quando disponível + IMU; registra precisão estimada no resultado.
- **RF-072** — Aviso obrigatório de uso em local fechado e seguro antes de cada teste.
- **RF-073** — Histórico e comparação entre testes (ex.: antes/depois de uma modificação).

### 5.9 Route Planner

- **RF-080** — Rota entre origem, destino e paradas, com critério: menor distância, menor tempo, menor custo estimado.
- **RF-081** — Estimativa de litros e custo usando consumo médio real do veículo (fallback: ficha técnica) e perfil altimétrico.
- **RF-082** — Mostra a autonomia restante e marca onde reabastecer.
- **RF-083** — Toda estimativa é exibida como **estimativa**, com a base do cálculo.

### 5.10 Off-road Explorer (básico na v1.0)

- **RF-090** — Gravar tracklog (GPS) com altitude.
- **RF-091** — Importar e exportar GPX.
- **RF-092** — Waypoints com categoria (acampamento, travessia, abastecimento, resgate, perigo, mirante).
- **RF-093** — Inclinação lateral e longitudinal via IMU, com calibração no plano.
- **RF-094** — Registrar pressão de pneus usada por terreno.

### 5.11 Reports Center

- **RF-100** — Relatórios: geral do veículo, consumo, mecânico, diagnóstico, desempenho, viagem, financeiro, modificações.
- **RF-101** — Exportar em PDF, XLSX e CSV, com filtro por período.

## 6. Requisitos não funcionais

| ID      | Requisito                                                                                          |
| ------- | -------------------------------------------------------------------------------------------------- |
| RNF-001 | **Offline-first** nos apps: cadastros, abastecimento, manutenção e telemetria funcionam sem internet e sincronizam depois. |
| RNF-002 | Sincronização idempotente: cada registro tem UUID gerado no cliente; reenvio não duplica.            |
| RNF-003 | Isolamento por usuário em todas as consultas (filtro obrigatório por `owner_id`).                    |
| RNF-004 | HTTPS obrigatório; dados sensíveis (VIN, placa, documentos) criptografados em repouso.               |
| RNF-005 | API p95 < 300 ms nas operações CRUD.                                                               |
| RNF-006 | Dashboard ao vivo com latência < 500 ms entre leitura OBD e exibição.                                |
| RNF-007 | Cobertura de testes do backend ≥ 70% nos módulos de domínio.                                         |
| RNF-008 | Interface de condução: alvos de toque ≥ 48 dp, alto contraste, tema escuro padrão.                   |
| RNF-009 | Logs de auditoria para limpeza de DTC, exclusões e exportações.                                      |
| RNF-010 | Backup diário automático do banco.                                                                 |

## 7. Regras de negócio

1. Todo registro está vinculado a um veículo, e todo veículo a um usuário.
2. Dados automáticos registram origem e timestamp; dados estimados são sempre identificados.
3. Histórico de manutenção não é sobrescrito.
4. Exclusão de veículo é lógica (arquivamento); exclusão definitiva só por exportação + confirmação.
5. Quilometragem de qualquer registro deve ser coerente com o hodômetro (aviso se menor que o último registro).
6. O sistema orienta; não substitui inspeção profissional nem os instrumentos do veículo.

## 8. Métricas de sucesso (uso próprio)

- Cherokee 98 e um carro moderno cadastrados com ficha completa.
- 3 meses de abastecimentos e manutenções registrados sem perda de dados.
- Consumo calculado com diferença < 5% de um controle manual em planilha.
- Leitura OBD-II estável por 30 min contínuos no carro moderno.
- Pelo menos uma trilha gravada, exportada em GPX e aberta em outro app.

## 9. Riscos

| Risco                                                        | Mitigação                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| Cherokee 98 sem OBD-II (depende de motor/mercado)            | Modo manual completo; validar OBD no carro moderno               |
| Adaptadores ELM327 clones instáveis                          | Lista de adaptadores testados; tolerância a respostas inválidas  |
| iOS não suporta Bluetooth clássico (SPP)                     | Exigir adaptador BLE ou Wi-Fi para iOS                           |
| Escopo grande para um desenvolvedor                          | Etapas com entregas fechadas; P2 pode sair da v1.0               |
| Precisão de GPS do celular para Performance Lab              | Exibir precisão; suporte a GPS externo de 10 Hz no futuro        |
| Volume de telemetria                                          | TimescaleDB + retenção + agregados contínuos                     |

## 10. Questões em aberto

- [ ] Qual motor e mercado de origem da Cherokee 98 (4.0 gasolina ou 2.5 diesel; importada dos EUA?) → define se há OBD-II.
- [ ] Qual o carro moderno de teste e qual adaptador será comprado.
- [ ] Hospedagem do backend na fase de uso próprio (servidor local, VPS ou nuvem).
- [ ] Ordem dos apps: começar pelo web (Next.js) ou direto no Flutter?
- [ ] Fonte de dados de fichas técnicas (cadastro manual vs. base pública/paga).
