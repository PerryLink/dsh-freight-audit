# dsh-freight-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline freight ratecard versioning, carrier bill auditing, recovery summarization, and variance/dispute export plugin for DeepSeek Harness (DSH). Computes expected charges in integer cents locally with zero network or model calls.

![dsh-freight-audit tool card](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Overview

`dsh-freight-audit` registers 8 offline tools covering versioned carrier ratecards with overlap protection, shipment-by-shipment CSV bill auditing (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), integer-cent variance tracking, overcharge/undercharge/net recovery rollups, formula-safe dispute CSV exports, `.xlsx` audit workpapers, plus read-only zone list-rate lookups, ratecard validation, and 12-type accessorial checks. Currently in `alpha` with public synthetic fixtures.

## Quick Start

1. Install the plugin in your DSH profile:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Try this first after install

> 我有一车承运商账单，帮我按费率卡逐票核对，把多收少收的差额和要追回的金额算出来。

*(Bundled sample: `samples/quickstart/input/bills.csv`)*


2. Run the bundled synthetic quickstart check (expects `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Register a ratecard with `freight_ratecard`, audit carrier bills with `freight_audit`, then generate rollups and exports using `freight_recovery_summary`, `freight_dispute`, and `freight_export`.

**First-run chat prompt:** *"Load the bundled ratecard with `freight_ratecard`, audit the sample freight bills with `freight_audit`, and summarize overcharges with `freight_recovery_summary`."*

![dsh-freight-audit quickstart output](docs/assets/quickstart.png)

## Core Capabilities

- **Versioned Ratecards with Overlap Guards**: `freight_ratecard` stores and lists carrier ratecards, rejecting overlapping effective dates (`E_FREIGHT_RATE_OVERLAP`) and duplicate `carrier+version` entries (`E_FREIGHT_RATE_DUPLICATE` unless `replace: true`).
- **Integer-Cent Bill Audit & Recovery Rollup**: `freight_audit` computes expected charges and variances in cents into the local `bills` table; `freight_recovery_summary` summarizes overcharges, undercharges, and net recovery read-only.
- **Dispute CSV & `.xlsx` Workpaper Export**: `freight_dispute` exports non-zero variance shipments to a formula-injection-neutralized CSV; `freight_export` writes a shipment-level `billed/expected/variance` `.xlsx` workbook.
- **Read-Only Audit Sidecars**: `freight_zone_lookup` queries public zone list rates, `freight_ratecard_validate` checks ratecard fields and date windows, and `freight_accessorial_check` validates 12 accessorial types, integer amounts, duplicates, and caps.

## How It Works

![dsh-freight-audit workflow diagram](docs/assets/dsh-freight-audit-flow-v5-light.svg)

Bill CSVs and ratecard JSONs enter the local engine, which calculates `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` per shipment and records integer-cent variances (`billed - expected`) into `$DSH_HOME/storages/dsh-freight-audit` (`rates` and `bills` tables). Both R1 export tools write dispute CSVs and `.xlsx` workpapers into `exports/` behind strict `realpath` confinement.

## Commands, Tools & UI

This plugin registers 8 DSH tools (R0 read-only, R1 local write) and no custom Web UI or slash commands:

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Register or list versioned carrier ratecards with overlap/duplicate checks |
| `freight_audit` | R1 (local write) | Audit bill CSV against a ratecard and persist expected charges and cent variances |
| `freight_zone_lookup` | R0 (read-only) | Look up public zone list rates from CSV (independent of audit calculation) |
| `freight_recovery_summary` | R0 (read-only) | Summarize overcharges, undercharges, and net recovery for a carrier/version |
| `freight_dispute` | R1 (local write) | Export non-zero variance shipments to a formula-safe dispute CSV |
| `freight_export` | R1 (local write) | Export shipment-level `billed/expected/variance` `.xlsx` workpaper |
| `freight_ratecard_validate` | R0 (read-only) | Validate ratecard amounts, fuel percentage, effective dates, and overlaps |
| `freight_accessorial_check` | R0 (read-only) | Validate 12 accessorial types, integer cents, duplicates, and total caps |

See [docs/configuration.md](docs/configuration.md) for full field schemas, CSV headers, and error codes.

## Configuration

No Schemastery `Config` keys are exposed; override the local storage root via environment variable:

| Environment Variable | Default | Description |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Local storage root (`rates`, `bills`, and `exports/`) |

See [docs/configuration.md](docs/configuration.md) for ratecard schemas, CSV headers, and accessorial types.

## Security Boundaries, Permissions & Known Limitations

- **Offline Only**: Contains zero HTTP, DNS, or WebSocket calls; never connects to TMS/carrier portals, never submits disputes automatically, and never mutates original input CSVs.
- **Path Traversal & CSV Formula Guards**: Export filenames must match `[A-Za-z0-9._-]{1,120}` and stay inside `exports/` after `realpath` resolution (`E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`); text cells starting with `=`, `+`, `-`, or `@` are prefixed with `'` in dispute CSVs.
- **Scope & Alpha Boundaries**: Validated on public/synthetic data only and does not replace formal carrier claims or legal proceedings; `freight_audit` calculates weight + fuel only (zone rates and accessorials are separate read-only tools); recommended batch size ≤ 5 MB CSV.

## Compatibility

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode) · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **5,592** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-freight-audit); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

Runtime dependencies: `fflate`, `xlsx`, `zod`.

## Extensions & Advanced Usage

- **Logistics AP Pipeline**: Pre-check contracts with `freight_ratecard_validate` and `freight_accessorial_check`, then feed `freight_export` workpapers into `dsh-excel-reconcile` or `dsh-ap-three-way`.
- **Per-Client Isolation**: Set `DSH_FREIGHT_HOME` per business unit or audit period to keep ratecards and exports isolated.

## FAQ

**Does the plugin modify my original carrier bill CSV?**
No. Bills are passed in from the session and all persisted state and exports are written under `DSH_FREIGHT_HOME` and its `exports/` folder.

**Why aren't zone list rates or accessorials automatically added into `freight_audit`?**
`freight_audit` computes deterministic weight + fuel charges from the ratecard; `freight_zone_lookup` and `freight_accessorial_check` are intentionally separate R0 read-only checks.

**How do I resolve `E_FREIGHT_RATE_OVERLAP` or `E_FREIGHT_RATE_DUPLICATE`?**
Check whether an earlier ratecard omitted `effective_to` (treated as open-ended `9999-12-31`), or pass `replace: true` when intentionally updating an existing `carrier+version`.

## Ecosystem & Interoperability

`dsh-freight-audit` is the freight billing audit component of the PerryLink DSH supply-chain and finance suite, pairing with `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger`, and `dsh-deliverables`. Browse the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

Released under the [Apache-2.0](LICENSE) license. Community plugin, not affiliated with DeepSeek.

<!-- automd:footer -->
