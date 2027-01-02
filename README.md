# dsh-freight-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的纯本地运费对账与追回审计插件，支持承运商费率卡版本化、按重量与燃油比例逐票计算应计金额、以分为单位汇总多收/少收差额，并导出 `.xlsx` 底稿与争议复核 CSV。

![dsh-freight-audit 工具卡片](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## 简介

`dsh-freight-audit` 提供 8 个离线运费审计工具，覆盖承运商费率卡版本管理与重叠拦截、账单 CSV 逐票应计核算（`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`）、多收/少收/净额追回汇总、非零差异争议 CSV 导出、逐票 `.xlsx` 审计底稿导出，以及公开 zone 公布价查询、费率卡体检与 12 类附加费校验。全部计算在本地完成，不联网、不调用模型，也不修改原始账单文件。当前处于公开合成样例 `alpha` 阶段。

## 快速上手

1. 在 DSH profile 中安装插件：

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### 装完后第一句试试

> 我有一车承运商账单，帮我按费率卡逐票核对，把多收少收的差额和要追回的金额算出来。

*(自带样例路径：`samples/quickstart/input/bills.csv`，零准备直接可测)*


2. 运行随包合成样例自检（预期末尾输出 `quickstart ok`）：

```bash
node samples/quickstart/run.mjs --check
```

3. 在会话中先用 `freight_ratecard` 注册承运商费率卡，再用 `freight_audit` 核对账单 CSV，随后调用 `freight_recovery_summary`、`freight_dispute` 与 `freight_export` 生成追回汇总、争议单与审计底稿。

**首跑对话示例**：*「用随包费率卡与运费账单样例依次运行 `freight_ratecard`、`freight_audit` 和 `freight_recovery_summary`，列出多收金额与争议票据。」*

![dsh-freight-audit 快速上手输出](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **费率卡版本化与冲突拦截**：`freight_ratecard` 支持写入与列出版本化费率卡，自动拦截同一承运商的生效期重叠（`E_FREIGHT_RATE_OVERLAP`）与重复 `carrier+version`（`E_FREIGHT_RATE_DUPLICATE`，覆盖需显式传 `replace: true`）。
- **逐票整数分核算与追回汇总**：`freight_audit` 按基础价、每公斤单价与燃油百分比逐票计算应计金额与整数分差额并写入本地 `bills` 表；`freight_recovery_summary` 只读汇总多收、少收与净追回金额。
- **争议 CSV 与 `.xlsx` 底稿导出**：`freight_dispute` 筛选差额非零票据导出争议复核 CSV（自动中和表格公式注入）；`freight_export` 导出含 `billed` / `expected` / `variance` 的 `.xlsx` 审计底稿。
- **独立只读核查侧轨**：`freight_zone_lookup` 查询公开 zone 公布价，`freight_ratecard_validate` 体检费率卡字段与生效窗口，`freight_accessorial_check` 校验 12 种附加费类型、整数金额、重复项与总额上限。

## 工作原理

![dsh-freight-audit 工作流程图](docs/assets/dsh-freight-audit-flow-v5-light.svg)

账单 CSV 与费率卡 JSON 进入本地对账引擎后，每票按 `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` 计算应计金额（单位：分）并记录 `billed - expected` 差额；结果持久化至 `$DSH_HOME/storages/dsh-freight-audit`（`rates` 与 `bills` 表），两个 R1 导出工具在 `realpath` 安全目录守卫下将争议 CSV 与 `.xlsx` 底稿写入 `exports/` 子目录。

## 命令、工具与界面

插件向 DSH 注册 8 个工具（R0 为只读，R1 为本地写入），无独立 Web UI 或斜杠命令：

| 工具名 | 风险级别 | 作用 |
| --- | --- | --- |
| `freight_ratecard` | R1（`set`）/ R0（`list`） | 注册与列出承运商版本化费率卡，拦截重叠与重复版本 |
| `freight_audit` | R1（本地写入） | 按费率卡逐票审核账单 CSV，写入应计金额与分差额 |
| `freight_zone_lookup` | R0（只读） | 查询公开 zone/费率 CSV 公布价（不参与审计计算） |
| `freight_recovery_summary` | R0（只读） | 汇总承运商指定版本的多收、少收与净追回金额 |
| `freight_dispute` | R1（本地写入） | 导出差额非零票据的争议复核 CSV（含公式注入防护） |
| `freight_export` | R1（本地写入） | 导出逐票 `billed/expected/variance` 的 `.xlsx` 底稿 |
| `freight_ratecard_validate` | R0（只读） | 体检费率卡金额、燃油比例、生效窗口与版本重叠 |
| `freight_accessorial_check` | R0（只读） | 校验 12 种附加费类型、整数金额、重复项与总额上限 |

完整字段定义、CSV 表头规范与错误码清单见 [docs/configuration.md](docs/configuration.md)。

## 配置

本插件不暴露 Schemastery `Config` 配置项，本地存储路径可通过环境变量覆盖：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | 本地存储根目录（含 `rates`、`bills` 表及 `exports/`） |

费率卡 JSON 字段、CSV 表头要求与 12 种附加费枚举见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯本地零网络**：源码中无 HTTP / DNS / WebSocket 调用，不直连 TMS 或承运商门户，不向承运商自动提交争议，也不修改原始账单文件。
- **路径穿越与 CSV 公式注入防护**：导出文件名须匹配 `[A-Za-z0-9._-]{1,120}` 并经 `realpath` 锚定在 `exports/` 目录内（越界报 `E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`）；争议 CSV 对以 `=`、`+`、`-`、`@` 开头的文本字段自动加 `'` 中和。
- **范围与阶段边界**：处于公开合成样例 `alpha` 阶段，不替代正式索赔或法律程序；`freight_audit` 应计仅按重量与燃油比例计算，zone 公布价与附加费为独立只读工具，不会自动并入应计金额；建议单批账单 CSV ≤ 5 MB。

## 兼容性

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**5,592**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-freight-audit)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

运行期依赖为 `fflate`、`xlsx` 与 `zod`。

## 扩展与进阶

- **物流应付闭环**：先用 `freight_ratecard_validate` 与 `freight_accessorial_check` 预检合同费率与附加费明细，再通过 `freight_audit` 产出的 `.xlsx` 底稿与 `dsh-excel-reconcile`、`dsh-ap-three-way` 联动核对财务应付台账。
- **多承运商隔离存储**：通过 `DSH_FREIGHT_HOME` 为不同业务线或审计期间指定独立存储目录。

## FAQ

**原始承运商账单 CSV 会被修改吗？**
不会。账单内容由会话读取并传入工具，所有状态与导出文件均写入 `DSH_FREIGHT_HOME` 及其 `exports/` 子目录。

**为什么 `freight_zone_lookup` 的公布价和附加费没有自动算进 `freight_audit` 差额里？**
`freight_audit` 仅按费率卡的 `base_cents`、`per_kg_cents` 与 `fuel_pct` 执行确定性计算；zone 公布价查询和附加费校验是独立的 R0 只读工具，便于人工分项核对。

**遇到 `E_FREIGHT_RATE_OVERLAP` 或 `E_FREIGHT_RATE_DUPLICATE` 如何处理？**
检查同一承运商旧版本是否省略了 `effective_to`（默认视为 `9999-12-31` 无限期）；如需更新已有 `carrier+version`，调用 `freight_ratecard` 时显式传入 `replace: true`。

## 生态与互操作

`dsh-freight-audit` 是 PerryLink DSH 供应链与财务核对体系中的运费审计组件，可与 `dsh-excel-reconcile`、`dsh-ap-three-way`、`dsh-demurrage-ledger`、`dsh-deliverables` 协同工作。完整插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证发布。本插件为社区作品，与 DeepSeek 官方无关。

<!-- automd:footer -->
<!-- /automd:footer -->
