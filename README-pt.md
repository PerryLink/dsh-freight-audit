# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin offline para DeepSeek Harness (DSH) dedicado ao versionamento de tabelas de frete, auditoria de faturas de transportadoras, resumo de recuperação e exportação de planilhas `.xlsx` e CSV de contestação em centavos inteiros.

![Cartão de ferramenta dsh-freight-audit](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Visão geral

`dsh-freight-audit` registra 8 ferramentas offline cobrindo tabelas de frete versionadas com bloqueio de sobreposição, auditoria remessa a remessa de faturas CSV (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), consolidação de cobranças a maior/menor e recuperação líquida, CSV de contestação protegido contra injeção de fórmulas, papéis de trabalho `.xlsx`, consulta de tarifas por zona, validação de tabelas e conferência de 12 taxas acessórias.

## Início rápido

1. Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Primeiro prompt após instalar

> Tenho um lote de faturas de transportadora; audite linha por linha contra a tabela de frete e calcule cobranças a maior, a menor e o valor a recuperar.

*(Amostra incluída: `samples/quickstart/input/bills.csv`)*

2. Execute a verificação sintética incluída (espera `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Registre a tabela com `freight_ratecard`, audite as faturas com `freight_audit` e gere resumos e exportações via `freight_recovery_summary`, `freight_dispute` e `freight_export`.

![Saída rápida dsh-freight-audit](docs/assets/quickstart.png)

## Capacidades principais

- **Tabelas versionadas com proteção de conflito**: `freight_ratecard` bloqueia vigências sobrepostas (`E_FREIGHT_RATE_OVERLAP`) e versões duplicadas (`E_FREIGHT_RATE_DUPLICATE`, salvo `replace: true`).
- **Auditoria em centavos inteiros e resumo de recuperação**: `freight_audit` grava valores esperados e variações em `bills`; `freight_recovery_summary` consolida cobranças a maior, a menor e recuperação líquida.
- **CSV de contestação e `.xlsx` de auditoria**: `freight_dispute` exporta divergências não nulas neutralizando fórmulas; `freight_export` gera a pasta `.xlsx` com `billed/expected/variance`.
- **Ferramentas auxiliares somente leitura**: `freight_zone_lookup`, `freight_ratecard_validate` e `freight_accessorial_check` (12 taxas acessórias).

## Como funciona

![Fluxograma dsh-freight-audit](docs/assets/dsh-freight-audit-flow-v5-light.svg)

O motor local calcula o valor esperado por envio e grava `billed - expected` em `$DSH_HOME/storages/dsh-freight-audit` (`rates` e `bills`); as duas ferramentas R1 exportam apenas dentro de `exports/` sob confinamento `realpath`.

## Comandos, ferramentas e interface

Registra 8 ferramentas DSH (R0 somente leitura, R1 escrita local):

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Registrar e listar tabelas de frete versionadas |
| `freight_audit` | R1 (escrita local) | Auditar CSV de faturas contra a tabela e salvar divergências |
| `freight_zone_lookup` | R0 (somente leitura) | Consultar tarifas públicas por zona em CSV |
| `freight_recovery_summary` | R0 (somente leitura) | Resumir cobranças a maior, a menor e recuperação líquida |
| `freight_dispute` | R1 (escrita local) | Exportar CSV seguro de contestação para divergências |
| `freight_export` | R1 (escrita local) | Exportar planilha `.xlsx` `billed/expected/variance` |
| `freight_ratecard_validate` | R0 (somente leitura) | Validar valores, combustível, vigência e sobreposições |
| `freight_accessorial_check` | R0 (somente leitura) | Validar 12 taxas acessórias, duplicidades e tetos |

Consulte [docs/configuration.md](docs/configuration.md) para esquemas e códigos de erro.

## Configuração

Não expõe chaves `Config` Schemastery; o diretório local pode ser redefinido via variável de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Raiz de armazenamento local (`rates`, `bills`, `exports/`) |

Mais detalhes em [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Totalmente offline**: zero chamadas HTTP/DNS/WebSocket; nunca acessa TMS ou portais de transportadoras nem altera os CSV originais.
- **Proteção contra path traversal e injeção CSV**: nomes restritos a `[A-Za-z0-9._-]{1,120}` confinados por `realpath` em `exports/`; células iniciadas por `=`, `+`, `-` ou `@` recebem prefixo `'`.
- **Escopo `alpha`**: validado com fixtures sintéticos; não substitui reclamações formais nem ações jurídicas. Lote recomendado ≤ 5 MB por CSV.

## Compatibilidade

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo PTC padrão do `0.4.1-alpha.1`) · License: Apache-2.0
<!-- /automd:compat -->

Dependências em execução: `fflate`, `xlsx`, `zod`.

## Extensões e uso avançado

- **Pipeline logístico de contas a pagar**: valide contratos com `freight_ratecard_validate` e `freight_accessorial_check`, e integre o `.xlsx` com `dsh-excel-reconcile` ou `dsh-ap-three-way`.
- **Isolamento por cliente**: configure `DSH_FREIGHT_HOME` distinto por unidade ou período.

## FAQ

**O plugin altera meu CSV original de faturas?**
Não. Todo estado e exportação ficam sob `DSH_FREIGHT_HOME` e sua pasta `exports/`.

**Por que tarifas de zona e taxas acessórias não entram automaticamente em `freight_audit`?**
`freight_audit` calcula deterministicamente peso + combustível; consultas de zona e taxas acessórias são verificações R0 independentes.

**Como resolver `E_FREIGHT_RATE_OVERLAP` ou `E_FREIGHT_RATE_DUPLICATE`?**
Verifique se uma tabela anterior omitiu `effective_to` (tratada como `9999-12-31`), ou passe `replace: true` ao atualizar uma versão existente.

## Ecossistema e interoperabilidade

Integra a família de plugins DSH da PerryLink junto a `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` e `dsh-deliverables`. Catálogo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Publicado sob licença [Apache-2.0](LICENSE).
