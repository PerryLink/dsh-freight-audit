# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的純本地運費對帳與追回審計外掛，支援承運商費率卡版本化、按重量與燃油比例逐票計算應計金額、以分為單位彙總多收/少收差額，並匯出 `.xlsx` 底稿與爭議複核 CSV。

![dsh-freight-audit 工具卡片](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## 簡介

`dsh-freight-audit` 提供 8 個離線運費審計工具，涵蓋承運商費率卡版本管理與重疊攔截、帳單 CSV 逐票應計核算（`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`）、多收/少收/淨額追回彙總、非零差異爭議 CSV 匯出、逐票 `.xlsx` 審計底稿匯出，以及公開 zone 公布價查詢、費率卡體檢與 12 類附加費校驗。全部計算在本地完成，不聯網、不呼叫模型，也不修改原始帳單檔案。

## 快速上手

1. 在 DSH profile 中安裝外掛：

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### 裝完後第一句試試

> 我有一車承運商帳單，幫我按費率卡逐票核對，把多收少收的差額和要追回的金額算出來。

*(自帶樣例路徑：`samples/quickstart/input/bills.csv`，零準備直接可測)*

2. 執行隨包合成樣例自檢（預期末尾輸出 `quickstart ok`）：

```bash
node samples/quickstart/run.mjs --check
```

3. 在工作階段中先用 `freight_ratecard` 註冊費率卡，再用 `freight_audit` 核對帳單 CSV，隨後呼叫 `freight_recovery_summary`、`freight_dispute` 與 `freight_export`。

![dsh-freight-audit 快速上手輸出](docs/assets/quickstart.png)

## 核心能力

- **費率卡版本化與衝突攔截**：`freight_ratecard` 攔截同一承運商的生效期重疊（`E_FREIGHT_RATE_OVERLAP`）與重複 `carrier+version`（`E_FREIGHT_RATE_DUPLICATE`，覆蓋需顯式傳 `replace: true`）。
- **逐票整數分核算與追回彙總**：`freight_audit` 逐票計算應計金額與整數分差額並寫入本地 `bills` 表；`freight_recovery_summary` 唯讀彙總多收、少收與淨追回金額。
- **爭議 CSV 與 `.xlsx` 底稿匯出**：`freight_dispute` 匯出公式注入中和後的爭議 CSV；`freight_export` 匯出逐票 `billed/expected/variance` `.xlsx` 底稿。
- **獨立唯讀核查側軌**：`freight_zone_lookup`、`freight_ratecard_validate` 與 `freight_accessorial_check`（12 類附加費校驗）。

## 工作原理

![dsh-freight-audit 工作流程圖](docs/assets/dsh-freight-audit-flow-v5-light.svg)

帳單 CSV 與費率卡 JSON 進入本地對帳引擎，每票計算整數分應計金額與 `billed - expected` 差額並持久化至 `$DSH_HOME/storages/dsh-freight-audit`（`rates` 與 `bills` 表）；兩個 R1 匯出工具在 `realpath` 安全目錄守衛下將爭議 CSV 與 `.xlsx` 底稿寫入 `exports/`。

## 命令、工具與介面

外掛向 DSH 註冊 8 個工具（R0 唯讀，R1 本地寫入），無獨立 Web UI 或斜線命令：

| 工具名 | 風險級別 | 作用 |
| --- | --- | --- |
| `freight_ratecard` | R1（`set`）/ R0（`list`） | 註冊與列出版本化費率卡，攔截重疊與重複版本 |
| `freight_audit` | R1（本地寫入） | 按費率卡逐票審核帳單 CSV，寫入應計金額與分差額 |
| `freight_zone_lookup` | R0（唯讀） | 查詢公開 zone/費率 CSV 公布價 |
| `freight_recovery_summary` | R0（唯讀） | 彙總多收、少收與淨追回金額 |
| `freight_dispute` | R1（本地寫入） | 匯出差額非零票據的爭議複核 CSV |
| `freight_export` | R1（本地寫入） | 匯出逐票 `billed/expected/variance` `.xlsx` 底稿 |
| `freight_ratecard_validate` | R0（唯讀） | 體檢費率卡金額、燃油比例、生效視窗與重疊 |
| `freight_accessorial_check` | R0（唯讀） | 校驗 12 種附加費類型、整數金額、重複項與總額上限 |

完整欄位定義與錯誤碼清單見 [docs/configuration.md](docs/configuration.md)。

## 配置

本外掛不暴露 Schemastery `Config` 配置項，本地儲存路徑可透過環境變數覆蓋：

| 環境變數 | 預設值 | 說明 |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | 本地儲存根目錄（含 `rates`、`bills` 表及 `exports/`） |

詳見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **純本地零網路**：原始碼無 HTTP / DNS / WebSocket 呼叫，不直連 TMS 或承運商門戶，不自動提交爭議，不修改原始帳單檔案。
- **路徑穿越與 CSV 公式注入防護**：匯出檔名須符合 `[A-Za-z0-9._-]{1,120}` 並經 `realpath` 錨定在 `exports/` 內；爭議 CSV 對 `=`、`+`、`-`、`@` 開頭欄位自動加 `'` 中和。
- **範圍與階段邊界**：處於公開合成樣例 `alpha` 階段，不替代正式索賠或法律程序；`freight_audit` 僅按重量與燃油比例計算，建議單批 CSV ≤ 5 MB。

## 相容性

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · License: Apache-2.0
<!-- /automd:compat -->

執行期依賴為 `fflate`、`xlsx` 與 `zod`。

## 擴展與進階

- **物流應付閉環**：先用 `freight_ratecard_validate` 與 `freight_accessorial_check` 預檢，再將 `.xlsx` 底稿交給 `dsh-excel-reconcile`、`dsh-ap-three-way` 聯動核對。
- **多承運商隔離儲存**：透過 `DSH_FREIGHT_HOME` 指定獨立儲存目錄。

## FAQ

**原始承運商帳單 CSV 會被修改嗎？**
不會。所有狀態與匯出檔案均寫入 `DSH_FREIGHT_HOME` 及其 `exports/` 子目錄。

**為什麼 `freight_zone_lookup` 的公布價和附加費沒有自動算進 `freight_audit`？**
`freight_audit` 僅按 `base_cents`、`per_kg_cents` 與 `fuel_pct` 執行確定性計算；zone 查詢與附加費校驗為獨立 R0 唯讀工具。

**遇到 `E_FREIGHT_RATE_OVERLAP` 或 `E_FREIGHT_RATE_DUPLICATE` 如何處理？**
檢查舊版本是否省略了 `effective_to`（預設視為 `9999-12-31`）；如需更新已有版本請顯式傳入 `replace: true`。

## 生態與互操作

`dsh-freight-audit` 是 PerryLink DSH 供應鏈與財務核對體系中的運費審計元件，可與 `dsh-excel-reconcile`、`dsh-ap-three-way`、`dsh-demurrage-ledger`、`dsh-deliverables` 協同運作。完整清單見 [docs/family.md](docs/family.md)。

## 開發與授權

```bash
pnpm install
pnpm run check
```

基於 [Apache-2.0](LICENSE) 授權條款發布。
