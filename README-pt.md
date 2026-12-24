# dsh-freight-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | Português | [हिन्दी](README-hi.md)

Plugin offline de versionamento de tabelas de frete, auditoria de faturas de transportadoras, resumo de recuperação e exportação de divergências/contestações para DeepSeek Harness (DSH). Calcula valores esperados em centavos inteiros localmente com zero chamadas de rede ou a modelos.

![dsh-freight-audit tool card](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Visão geral

`dsh-freight-audit` registra 8 ferramentas offline cobrindo tabelas de frete versionadas com proteção contra sobreposição, auditoria remessa a remessa de faturas CSV (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), rastreamento de variações em centavos inteiros, resumos de cobrança a maior/menor/recuperação líquida, exportações CSV de contestação protegidas contra injeção de fórmulas, planilhas `.xlsx`, além de consultas somente leitura de tarifas por zona, validação de tabelas e checagem de 12 tipos de taxas acessórias. Atualmente em `alpha` com dados sintéticos públicos.

## Início rápido

1. Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

2. Execute a verificação sintética de início rápido incluída (espera `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Cadastre uma tabela com `freight_ratecard`, audite faturas com `freight_audit` e gere resumos e exportações com `freight_recovery_summary`, `freight_dispute` e `freight_export`.

![dsh-freight-audit quickstart output](docs/assets/quickstart.png)

## Recursos principais

- **Tabelas versionadas com proteção contra sobreposição**: `freight_ratecard` armazena e lista tabelas de transportadoras, rejeitando vigências sobrepostas (`E_FREIGHT_RATE_OVERLAP`) e entradas duplicadas `carrier+version` (`E_FREIGHT_RATE_DUPLICATE`, salvo `replace: true`).
- **Auditoria em centavos inteiros e resumo de recuperação**: `freight_audit` calcula valores esperados e variações em centavos na tabela local `bills`; `freight_recovery_summary` resume cobranças a maior, a menor e recuperação líquida em modo somente leitura.
- **CSV de contestação e planilha `.xlsx`**: `freight_dispute` exporta remessas com variação diferente de zero para CSV neutralizado contra injeção de fórmulas; `freight_export` grava planilha `.xlsx` por remessa (`billed/expected/variance`).
- **Ferramentas auxiliares somente leitura**: `freight_zone_lookup` consulta tabelas públicas por zona, `freight_ratecard_validate` valida campos e janelas de vigência, e `freight_accessorial_check` valida 12 tipos de taxas acessórias, valores inteiros, duplicidades e tetos.

## Como funciona

![dsh-freight-audit workflow diagram](docs/assets/dsh-freight-audit-flow-v5-light.svg)

CSVs de faturas e JSONs de tabelas entram no motor local, que calcula `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` por remessa e grava variações em centavos inteiros (`billed - expected`) em `$DSH_HOME/storages/dsh-freight-audit` (tabelas `rates` e `bills`). Ambas as ferramentas R1 gravam CSVs de contestação e `.xlsx` em `exports/` sob confinamento estrito via `realpath`.

## Comandos, ferramentas e interface

Este plugin registra 8 ferramentas DSH (R0 somente leitura, R1 escrita local) e não adiciona Web UI personalizada nem comandos barra:

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Cadastra ou lista tabelas versionadas com checagem de sobreposição/duplicidade |
| `freight_audit` | R1 (escrita local) | Audita CSV de fatura contra tabela e persiste valores esperados e variações em centavos |
| `freight_zone_lookup` | R0 (somente leitura) | Consulta tarifas públicas por zona em CSV (independente do cálculo da auditoria) |
| `freight_recovery_summary` | R0 (somente leitura) | Resume cobranças a maior, a menor e recuperação líquida por transportadora/versão |
| `freight_dispute` | R1 (escrita local) | Exporta remessas com variação não nula para CSV seguro contra fórmulas |
| `freight_export` | R1 (escrita local) | Exporta planilha `.xlsx` por remessa (`billed/expected/variance`) |
| `freight_ratecard_validate` | R0 (somente leitura) | Valida valores de tabela, percentual de combustível, vigências e sobreposições |
| `freight_accessorial_check` | R0 (somente leitura) | Valida 12 tipos de taxas acessórias, centavos inteiros, duplicidades e tetos |

Veja [docs/configuration.md](docs/configuration.md) para esquemas completos de campos, cabeçalhos CSV e códigos de erro.

## Configuração

Nenhuma chave Schemastery `Config` é exposta; substitua a raiz de armazenamento local via variável de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Raiz de armazenamento local (`rates`, `bills` e `exports/`) |

Veja [docs/configuration.md](docs/configuration.md) para esquemas de tabela, cabeçalhos CSV e tipos de taxas acessórias.

## Limites de segurança, permissões e limitações conhecidas

- **Somente offline**: Contém zero chamadas HTTP, DNS ou WebSocket; nunca se conecta a portais TMS/transportadoras, nunca envia contestações automaticamente e nunca altera os CSVs originais.
- **Proteções contra traversal de caminho e fórmulas CSV**: Nomes de exportação devem seguir `[A-Za-z0-9._-]{1,120}` e permanecer dentro de `exports/` após `realpath` (`E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`); células iniciadas por `=`, `+`, `-` ou `@` recebem prefixo `'` nos CSVs de contestação.
- **Escopo e limites alpha**: Validado apenas em dados públicos/sintéticos e não substitui reclamações formais ou processos jurídicos; `freight_audit` calcula apenas peso + combustível (tarifas de zona e acessórias são ferramentas R0 separadas); lote recomendado ≤ 5 MB CSV.

## Compatibilidade

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **5,592** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-freight-audit); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

Dependências de runtime: `fflate`, `xlsx`, `zod`.

## Extensões e uso avançado

- **Pipeline AP de logística**: Pré-valide contratos com `freight_ratecard_validate` e `freight_accessorial_check`, depois envie as planilhas de `freight_export` para `dsh-excel-reconcile` ou `dsh-ap-three-way`.
- **Isolamento por cliente**: Defina `DSH_FREIGHT_HOME` por unidade de negócio ou período de auditoria para manter tabelas e exportações isoladas.

## Perguntas frequentes

**O plugin modifica meu CSV original de faturas da transportadora?**
Não. As faturas entram pela sessão e todo estado persistido e exportações ficam em `DSH_FREIGHT_HOME` e sua pasta `exports/`.

**Por que tarifas de zona ou taxas acessórias não entram automaticamente em `freight_audit`?**
`freight_audit` calcula valores determinísticos de peso + combustível a partir da tabela; `freight_zone_lookup` e `freight_accessorial_check` são intencionalmente checagens R0 separadas.

**Como resolvo `E_FREIGHT_RATE_OVERLAP` ou `E_FREIGHT_RATE_DUPLICATE`?**
Verifique se uma tabela anterior omitiu `effective_to` (tratada como aberta até `9999-12-31`), ou passe `replace: true` ao atualizar intencionalmente um `carrier+version` existente.

## Ecossistema e interoperabilidade

`dsh-freight-audit` é o componente de auditoria de faturas de frete da suíte de cadeia de suprimentos e finanças DSH da PerryLink, integrando-se com `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` e `dsh-deliverables`. Explore o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Distribuído sob a licença [Apache-2.0](LICENSE). Plugin comunitário, não afiliado à DeepSeek.

<!-- automd:footer -->
