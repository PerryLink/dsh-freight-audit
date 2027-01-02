# Screenshot Storyboard — `dsh-freight-audit`

## Existing Visual Assets (Preserved)

| Asset Path | Role | Status |
| --- | --- | --- |
| `docs/assets/dsh-freight-audit-tool-card-2026-12-13.png` | Primary README tool-card showcase | Preserved |
| `docs/assets/dsh-freight-audit-flow-v5-light.svg` | Ratecard, bill audit, and export workflow diagram | Preserved |
| `docs/assets/quickstart.png` | Quickstart run screenshot verified by `screenshots.json` | Preserved |
| `docs/social-preview.png` | Repository social preview banner | Preserved |

## Reproducible Capture Plan (1440×900, Sanitized)

1. **Shot 1 — Ratecard & Bill Audit**: Run `freight_ratecard` and `freight_audit` on `samples/quickstart/input/bills.csv` with prompt `我有一车承运商账单，帮我按费率卡逐票核对，把多收少收的差额和要追回的金额算出来。`.
2. **Shot 2 — Recovery Summary**: Capture `freight_recovery_summary` showing overcharges, undercharges, and net recovery in cents.
3. **Shot 3 — Dispute & Workpaper Export**: Capture `freight_dispute` CSV and `freight_export` `.xlsx` confirmation under `DSH_FREIGHT_HOME/exports/`.
4. **Sanitization**: Use bundled synthetic fixtures only; mask real carrier contract rates, tracking numbers, and local absolute paths.
