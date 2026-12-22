# dsh-freight-audit 配置、工具参数与错误码参考

## 插件配置项与环境变量

本插件不暴露 Schemastery `Config` 配置项（`cordis.patch.yml` 仅声明插件加载行）。本地存储根目录可通过环境变量覆盖：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | 本地存储根目录，包含 `rates`、`bills` 表以及 `exports/` 导出目录 |

## 8 个注册工具

| 工具名 | 风险级别 | 说明 |
| --- | --- | --- |
| `freight_ratecard` | R1（`set` 写入）/ R0（`list` 只读） | 写入或列出承运商版本化费率卡；默认拒绝重复 `carrier+version`（需 `replace: true`）与生效期重叠 |
| `freight_audit` | R1（本地写入） | 解析承运商账单 CSV，按 `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` 逐票计算应计与差额（分）并写入 `bills` 表 |
| `freight_zone_lookup` | R0（只读） | 从公开 zone/费率 CSV 查询公布价（按元输入，换算为分），不参与审计计算 |
| `freight_recovery_summary` | R0（只读） | 汇总指定承运商与费率卡版本的多收、少收与净追回金额 |
| `freight_dispute` | R1（本地写入） | 仅筛选差额非零票据导出争议复核 CSV（含公式注入中和与 safe-path 校验） |
| `freight_export` | R1（本地写入） | 导出逐票 `billed` / `expected` / `variance` 的 `.xlsx` 审计底稿 |
| `freight_ratecard_validate` | R0（只读） | 费率卡体检：校验金额字段、燃油比例、生效窗口与版本重叠 |
| `freight_accessorial_check` | R0（只读） | 附加费校验：校验类型、整数金额、重复项、约定清单与总额上限 |

## 费率卡与输入文件格式

### 费率卡 JSON 字段（`freight_ratecard`）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `carrier` | string | 是 | 承运商标识（如 `SYN-LTL`） |
| `version` | string | 是 | 费率卡版本号（如 `v2026`） |
| `base_cents` | 非负整数（分） | 是 | 每票基础价 |
| `per_kg_cents` | 非负整数（分/公斤） | 是 | 每公斤单价 |
| `fuel_pct` | 0–100 数值 | 是 | 燃油附加费百分比 |
| `effective_from` | `YYYY-MM-DD` | 是 | 生效起始日期 |
| `effective_to` | `YYYY-MM-DD` | 否 | 生效结束日期；省略视为 `9999-12-31` |

### CSV 输入表头

- **账单 CSV**：UTF-8，表头 `shipment_id,weight_kg,billed`（`billed` 最多两位小数，`weight_kg` 为正数；建议单批 ≤ 5 MB）。
- **Zone CSV**：表头 `zone,list_rate`（`zone` 为整数，`list_rate` 按元计）。

### 支持的 12 种附加费类型（`freight_accessorial_check`）

`fuel`、`detention`、`liftgate`、`residential`、`inside_delivery`、`appointment`、`oversize`、`hazmat`、`waiting_time`、`reweigh`、`redelivery`、`storage`。

## 错误码清单

统一报错格式为 `<一句人话>（E_XXX）｜下一步：<动作>`：

| 错误码 | 含义 |
| --- | --- |
| `E_FREIGHT_CSV_INVALID` | CSV 表头缺列、格式非法或数值不合法 |
| `E_FREIGHT_RATE_MISSING` | 未找到匹配的承运商/版本费率卡 |
| `E_FREIGHT_RATE_OVERLAP` | 同一承运商存在生效期重叠的费率卡版本 |
| `E_FREIGHT_RATE_DUPLICATE` | 同一 `carrier+version` 已存在且未传 `replace: true` |
| `E_FREIGHT_RATE_INVALID` | 费率卡体检发现非法金额、燃油比例或日期窗口 |
| `E_FREIGHT_ACCESSORIAL_*` | 附加费类型未知、金额非整数、重复或超上限 |
| `E_FREIGHT_EXPORT_FAILED` | 导出 `.xlsx` 或争议 CSV 失败 |
| `E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED` | 文件名不满足 `[A-Za-z0-9._-]{1,120}` 或 `realpath` 越出导出目录 |
