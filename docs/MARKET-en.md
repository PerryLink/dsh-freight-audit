# Freight Bill Audit (`dsh-freight-audit`)

## At a Glance

An offline DeepSeek Harness plugin for logistics AP and freight settlement teams. It versions carrier ratecards with overlap protection, audits shipment CSVs in integer cents by weight and fuel surcharge, summarizes overcharges and net recovery, and exports formula-safe dispute CSVs plus `.xlsx` audit workpapers.

## What It Solves

- **Versioned ratecards with conflict guards**: `freight_ratecard` blocks overlapping effective windows (`E_FREIGHT_RATE_OVERLAP`) and duplicate `carrier+version` entries (`E_FREIGHT_RATE_DUPLICATE`).
- **Integer-cent bill audit and recovery rollups**: `freight_audit` calculates `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` per shipment and tracks `billed - expected` variances; `freight_recovery_summary` rolls up overcharges, undercharges, and net recovery.
- **Workpapers and read-only audit sidecars**: `freight_dispute` exports formula-safe dispute CSVs, `freight_export` generates `.xlsx` workpapers, and `freight_zone_lookup`, `freight_ratecard_validate`, and `freight_accessorial_check` (12 accessorial types) provide read-only checks.

## Key Highlights

- **Offline and non-destructive**: 8 local tools (R0 read-only / R1 local write) with zero network or model calls; original input CSVs are never modified.
- **Path and CSV injection safety**: Exports stay strictly inside `$DSH_HOME/storages/dsh-freight-audit/exports/` (overridable via `DSH_FREIGHT_HOME`) with `realpath` confinement, and dispute CSVs neutralize leading `=`, `+`, `-`, and `@`.
- **Bundled quickstart**: Ships with `samples/quickstart/input/bills.csv` and `node samples/quickstart/run.mjs --check`.

## Scope & Boundaries

- Validated on public synthetic fixtures (`alpha`); does not replace formal carrier claims or legal proceedings and never submits disputes automatically.
- `freight_audit` computes weight + fuel charges only; zone list rates and accessorial checks run independently; recommended batch size ≤ 5 MB CSV.
