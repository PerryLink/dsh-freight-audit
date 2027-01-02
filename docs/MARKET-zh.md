# 运费账单审计（dsh-freight-audit）

## 一句话定位

面向物流结算与应付审计岗的纯本地运费对账插件：支持承运商费率卡版本化与生效期重叠拦截、按重量与燃油比例以整数分逐票核算应计金额与多收/少收差额，并导出公式安全争议 CSV 与 `.xlsx` 审计底稿。

## 解决什么问题

- **费率卡版本化防冲突**：`freight_ratecard` 管理承运商版本化费率卡，自动拦截同一承运商生效期重叠（`E_FREIGHT_RATE_OVERLAP`）与重复版本（`E_FREIGHT_RATE_DUPLICATE`）。
- **整数分逐票对账与追回汇总**：`freight_audit` 按 `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` 逐票算应计金额与分差额；`freight_recovery_summary` 一键汇总多收、少收与净追回金额。
- **可交付底稿与附加费侧轨**：`freight_dispute` 导出自动中和公式注入的争议 CSV，`freight_export` 导出逐票 `.xlsx` 审计底稿；另提供 `freight_zone_lookup`、`freight_ratecard_validate` 与 `freight_accessorial_check`（12 类附加费校验）。

## 核心亮点

- **纯本地零外联**：8 个离线工具（R0 只读 / R1 本地写入），不连 TMS 或承运商门户、不改原始账单 CSV。
- **路径与公式注入双护栏**：所有导出经 `realpath` 锁定在 `$DSH_HOME/storages/dsh-freight-audit/exports/`（可通过 `DSH_FREIGHT_HOME` 覆写），争议 CSV 自动中和 `=`/`+`/`-`/`@` 前缀。
- **自带离线样例**：随包提供 `samples/quickstart/input/bills.csv` 与 `node samples/quickstart/run.mjs --check`，一键验证。

## 适用边界

- 当前处于公开合成样例 `alpha` 阶段，不替代正式承运商索赔或法律程序，也不会自动向承运商提交争议。
- `freight_audit` 仅按基础价、每公斤单价与燃油比例计算，zone 公布价与附加费为独立只读工具，不会自动并入应计金额；建议单批 CSV ≤ 5 MB。
