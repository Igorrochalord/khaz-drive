# KHAZ DRIVE — Matriz de Compatibilidade

Registro do que foi **testado de verdade**: veículo × protocolo × adaptador × plataforma.
Atualizar a cada teste de campo. Relacionados: [PRD](../requirements/PRD.md)

## Legenda

✅ Funciona · ⚠️ Funciona com limitações · ❌ Não funciona · ❔ Não testado

## Veículos de referência

| Veículo                 | Motor / combustível | Mercado | OBD-II?            | Protocolo | Modo previsto | Status |
| ----------------------- | ------------------- | ------- | ------------------ | --------- | ------------- | ------ |
| Jeep Cherokee XJ 1998   | ❔ a confirmar (4.0 gasolina ou 2.5 diesel) | ❔ a confirmar | ❔ a verificar | ❔ | Manual + GPS/IMU (OBD se houver) | ❔ |
| Carro moderno (a definir) | ❔                | Brasil  | Sim (OBD-BR2)      | ❔ provável CAN ISO 15765-4 | OBD-II | ❔ |

**Como verificar a Cherokee:** procurar o conector OBD-II de 16 pinos sob o painel, do lado do motorista.
Unidades 1996+ do mercado norte-americano costumam ter OBD-II (protocolo J1850 VPW na Chrysler);
versões de outros mercados e a diesel podem não ter. Sem conector → modo manual.

## Adaptadores

| Adaptador                     | Conexão        | Android | iOS | Desktop | Observação                                     | Status |
| ----------------------------- | -------------- | ------- | --- | ------- | ---------------------------------------------- | ------ |
| ELM327 clone v1.5 (Bluetooth clássico) | BT SPP | ⚠️ | ❌ | ⚠️ | Barato e instável; iOS não aceita SPP       | ❔ |
| ELM327 Wi-Fi                  | Wi-Fi (TCP 35000) | ⚠️  | ⚠️  | ⚠️      | Ocupa o Wi-Fi do celular                        | ❔ |
| Vgate iCar Pro BLE            | BLE            | ✅?     | ✅? | ⚠️      | Boa opção custo × compatibilidade               | ❔ |
| OBDLink CX / MX+              | BLE / BT       | ✅?     | ✅? (CX/MX+) | ✅? | Chip STN, mais estável e rápido              | ❔ |
| Adaptador simulado            | Software       | ✅      | ✅  | ✅      | Para desenvolvimento e testes automatizados     | ❔ |

`?` = esperado pela documentação do fabricante, ainda não testado no KHAZ DRIVE.

**Recomendação para começar:** um adaptador **BLE** com chip genuíno (Vgate iCar Pro BLE ou OBDLink CX),
pois funciona em Android e iOS.

## Protocolos OBD-II

| Protocolo                    | Uso típico                    | Suporte planejado |
| ---------------------------- | ----------------------------- | ----------------- |
| ISO 15765-4 CAN (11/29 bit)  | Veículos 2008+                | Etapa 04          |
| ISO 14230-4 KWP2000          | Europeus/asiáticos 2000–2008  | Etapa 04 (via ELM) |
| ISO 9141-2                   | Europeus/asiáticos antigos    | Etapa 04 (via ELM) |
| SAE J1850 VPW                | GM / Chrysler (inclui Jeep) anos 90–2000 | Etapa 04 (via ELM) |
| SAE J1850 PWM                | Ford anos 90–2000             | Etapa 04 (via ELM) |

O ELM327 negocia o protocolo (`ATSP0`); o app registra qual foi detectado em `vehicle_connections.protocol`.

## Plataformas e interfaces automotivas

| Plataforma              | Telemetria OBD | Dashboard completo | Navegação | Observação                                  |
| ----------------------- | -------------- | ------------------ | --------- | ------------------------------------------- |
| Android (celular/tablet)| ✅ planejado   | ✅                 | ✅        | Plataforma principal de campo               |
| iOS                     | ⚠️ só BLE/Wi-Fi | ✅                | ✅        |                                             |
| Central Android (head unit) | ✅ planejado | ✅               | ✅        | Roda o app Android normal                   |
| Android Auto            | ❌             | ❌                 | ⚠️        | Só templates aprovados (navegação/POI)      |
| Apple CarPlay           | ❌             | ❌                 | ⚠️        | Exige categoria/entitlement da Apple        |
| Web / Desktop           | ❌ (sem BT direto) | ✅ histórico   | ✅ planejamento | Análise, relatórios, planejamento     |

## Registro de testes de campo

| Data | Veículo | Adaptador | Plataforma | Protocolo | PIDs lidos | Resultado | Notas |
| ---- | ------- | --------- | ---------- | --------- | ---------- | --------- | ----- |
|      |         |           |            |           |            |           |       |
